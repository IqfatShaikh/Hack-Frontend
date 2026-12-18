'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  buildDemoConfirmationOutcome,
} from '../features/voice-assistant/voiceActionRegistry.js';
import { generateDemoAssistantReply } from '../features/voice-assistant/voiceDemoResponses.js';
import {
  detectBrowserVoiceSupport,
  VOICE_STATES,
} from '../features/voice-assistant/voiceSessionManager.js';
import {
  createGeminiAudioPlayer,
  startMicrophonePcmStreamer,
} from '../lib/geminiLiveAudio.js';
import {
  createVoiceAssistantSession,
  endVoiceAssistantSession,
  executeVoiceAssistantTool,
  sendVoiceFallbackMessage,
} from '../lib/voiceClient.js';

/**
 * Unified AQUANEX AI Voice Assistant hook managing:
 * - Google Gemini Live API bidirectional WebSocket (16kHz PCM mic -> 24kHz PCM audio + function calling)
 * - Legacy OpenAI Realtime WebRTC compatibility when configured
 * - Role-scoped authenticated backend text fallback when live audio is unavailable
 * - Browser Demo Mode when unauthenticated
 */
export function useVoiceAssistant({ token = '', user = null } = {}) {
  const isDemoMode = !token;
  const userRole = String(user?.role || 'CITIZEN').toUpperCase();

  const [connectionStatus, setConnectionStatus] = useState(
    isDemoMode ? 'demo' : 'disconnected'
  ); // disconnected | connecting | connected | fallback | demo | error
  const [voiceState, setVoiceState] = useState(
    isDemoMode ? VOICE_STATES.IDLE : VOICE_STATES.DISCONNECTED
  );
  const [micPermissionStatus, setMicPermissionStatus] = useState('prompt'); // prompt | granted | denied | unavailable | unsupported
  const [language, setLanguage] = useState('en'); // en | hi | hinglish
  const [conversationId, setConversationId] = useState(null);
  const [isListening, setIsListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const [liveProvider, setLiveProvider] = useState(isDemoMode ? 'DEMO' : 'GEMINI_LIVE');
  const [messages, setMessages] = useState([]);
  const [pendingConfirmation, setPendingConfirmation] = useState(null);
  const [selectedOfficer, setSelectedOfficer] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');

  // Gemini Live refs
  const geminiWsRef = useRef(null);
  const micStreamerRef = useRef(null);
  const audioPlayerRef = useRef(null);
  const conversationIdRef = useRef(null);
  const assistantDraftIdRef = useRef(null);
  const userInputDraftRef = useRef('');
  const isListeningRef = useRef(false);
  const isMutedRef = useRef(false);

  // Legacy WebRTC + browser demo refs
  const pcRef = useRef(null);
  const dcRef = useRef(null);
  const streamRef = useRef(null);
  const audioRef = useRef(null);
  const recognitionRef = useRef(null);
  const demoTimersRef = useRef([]);

  useEffect(() => {
    conversationIdRef.current = conversationId;
  }, [conversationId]);

  useEffect(() => {
    isListeningRef.current = isListening;
  }, [isListening]);

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  const clearDemoTimers = useCallback(() => {
    for (const timerId of demoTimersRef.current) {
      clearTimeout(timerId);
    }
    demoTimersRef.current = [];
  }, []);

  const stopBrowserSpeech = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onresult = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.onend = null;
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors if recognition already halted.
      }
      recognitionRef.current = null;
    }
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore synthesis cancel errors.
      }
    }
  }, []);

  const appendMessage = useCallback((entry) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setMessages((prev) => [
      ...prev,
      {
        id,
        timestamp: new Date().toISOString(),
        ...entry,
      },
    ]);
    return id;
  }, []);

  const appendOrUpdateAssistantDraft = useCallback((chunkText) => {
    const cleanChunk = String(chunkText || '');
    if (!cleanChunk) return;

    setMessages((prev) => {
      const draftId = assistantDraftIdRef.current;
      if (draftId) {
        const idx = prev.findIndex((m) => m.id === draftId);
        if (idx !== -1) {
          const updated = [...prev];
          updated[idx] = {
            ...updated[idx],
            transcript: `${updated[idx].transcript}${cleanChunk}`,
          };
          return updated;
        }
      }
      const newId = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      assistantDraftIdRef.current = newId;
      return [
        ...prev,
        {
          id: newId,
          sender: 'ASSISTANT',
          transcript: cleanChunk,
          timestamp: new Date().toISOString(),
        },
      ];
    });
  }, []);

  const flushUserInputDraft = useCallback(() => {
    const pendingUser = userInputDraftRef.current.trim();
    if (!pendingUser) return;
    userInputDraftRef.current = '';
    appendMessage({ sender: 'USER', transcript: pendingUser, inputMode: 'VOICE' });
  }, [appendMessage]);

  const cleanupMediaAndSockets = useCallback(() => {
    clearDemoTimers();
    stopBrowserSpeech();

    if (micStreamerRef.current) {
      micStreamerRef.current.stop();
      micStreamerRef.current = null;
    }
    if (geminiWsRef.current) {
      try {
        geminiWsRef.current.onclose = null;
        geminiWsRef.current.onerror = null;
        geminiWsRef.current.onmessage = null;
        geminiWsRef.current.close();
      } catch {
        // Ignore close errors
      }
      geminiWsRef.current = null;
    }
    if (audioPlayerRef.current) {
      audioPlayerRef.current.dispose();
      audioPlayerRef.current = null;
    }
    if (dcRef.current) {
      dcRef.current.close();
      dcRef.current = null;
    }
    if (pcRef.current) {
      pcRef.current.close();
      pcRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (audioRef.current) {
      audioRef.current.srcObject = null;
      audioRef.current = null;
    }
    assistantDraftIdRef.current = null;
    userInputDraftRef.current = '';
    setAudioLevel(0);
    setIsListening(false);
    setIsProcessing(false);
    setIsSpeaking(false);
    setIsMuted(false);
  }, [clearDemoTimers, stopBrowserSpeech]);

  useEffect(() => {
    return () => cleanupMediaAndSockets();
  }, [cleanupMediaAndSockets]);

  useEffect(() => {
    setSelectedOfficer(null);
    setPendingConfirmation(null);
  }, [userRole]);

  const sendDataChannelEvent = useCallback((eventPayload) => {
    const dc = dcRef.current;
    if (dc && dc.readyState === 'open') {
      dc.send(JSON.stringify(eventPayload));
    }
  }, []);

  const sendGeminiWsPayload = useCallback((payload) => {
    const ws = geminiWsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
      return true;
    }
    return false;
  }, []);

  const interruptPlayback = useCallback(() => {
    if (audioPlayerRef.current) {
      audioPlayerRef.current.interrupt();
    }
    stopBrowserSpeech();
    setIsSpeaking(false);
    setVoiceState(isListeningRef.current ? VOICE_STATES.LISTENING : VOICE_STATES.IDLE);
  }, [stopBrowserSpeech]);

  const speakDemoText = useCallback(
    (text) => {
      if (isMutedRef.current) {
        setIsSpeaking(false);
        setVoiceState(VOICE_STATES.IDLE);
        return;
      }

      setIsSpeaking(true);
      setVoiceState(VOICE_STATES.SPEAKING);

      const support = detectBrowserVoiceSupport();
      if (support.hasSpeechSynthesis) {
        try {
          window.speechSynthesis.cancel();
          const utterance = new SpeechSynthesisUtterance(text);
          utterance.lang = language === 'hi' ? 'hi-IN' : 'en-IN';
          utterance.rate = 1.03;
          utterance.onend = () => {
            setIsSpeaking(false);
            setVoiceState(VOICE_STATES.IDLE);
          };
          utterance.onerror = () => {
            setIsSpeaking(false);
            setVoiceState(VOICE_STATES.IDLE);
          };
          window.speechSynthesis.speak(utterance);
          return;
        } catch {
          // Fall through to timed speaking indicator below.
        }
      }

      const fallbackTimer = setTimeout(() => {
        setIsSpeaking(false);
        setVoiceState(VOICE_STATES.IDLE);
      }, 1500);
      demoTimersRef.current.push(fallbackTimer);
    },
    [language]
  );

  const runDemoReply = useCallback(
    (outgoingText) => {
      setIsProcessing(true);
      setIsListening(false);
      setVoiceState(VOICE_STATES.PROCESSING);

      const timer = setTimeout(() => {
        const reply = generateDemoAssistantReply(userRole, outgoingText);
        setIsProcessing(false);
        appendMessage({
          sender: 'ASSISTANT',
          transcript: reply.transcript,
          summaryCard: reply.summaryCard || null,
          followUps: reply.followUps || [],
          isDemo: true,
        });

        if (reply.confirmation) {
          setPendingConfirmation(reply.confirmation);
          if (reply.confirmation.officers?.length) {
            setSelectedOfficer(reply.confirmation.officers[0]);
          } else {
            setSelectedOfficer(null);
          }
        }

        speakDemoText(reply.transcript);
      }, 450);

      demoTimersRef.current.push(timer);
    },
    [appendMessage, speakDemoText, userRole]
  );

  const handleGeminiFunctionCalls = useCallback(
    async (functionCalls = []) => {
      const responses = [];
      for (const fc of functionCalls) {
        const name = fc.name;
        const callId = fc.id;
        const args = fc.args || {};

        try {
          const execRes = await executeVoiceAssistantTool(token, {
            conversationId: conversationIdRef.current || undefined,
            toolName: name,
            args,
            confirmed: false,
          });
          appendMessage({
            sender: 'TOOL',
            transcript: `Checked ${name}`,
          });
          responses.push({
            id: callId,
            name,
            response: { output: execRes.data.result },
          });
        } catch (err) {
          if (err.details?.confirmationRequired) {
            setPendingConfirmation({
              callId,
              provider: 'GEMINI_LIVE',
              toolName: name,
              args,
              title: `Confirm ${name}`,
              prompt: err.details.confirmationPrompt,
            });
            responses.push({
              id: callId,
              name,
              response: {
                output: {
                  confirmationRequired: true,
                  prompt: err.details.confirmationPrompt,
                  instruction:
                    'Summarize the details clearly and ask the user to click Confirm or reply yes before submitting.',
                },
              },
            });
          } else {
            appendMessage({
              sender: 'ASSISTANT',
              transcript: `Action blocked: ${err.message}`,
            });
            responses.push({
              id: callId,
              name,
              response: { output: { error: err.message } },
            });
          }
        }
      }

      if (responses.length > 0) {
        sendGeminiWsPayload({
          toolResponse: {
            functionResponses: responses,
          },
        });
      }
    },
    [appendMessage, sendGeminiWsPayload, token]
  );

  const handleRealtimeFunctionCall = useCallback(
    async ({ callId, name, argumentsJson }) => {
      let args = {};
      try {
        args = argumentsJson ? JSON.parse(argumentsJson) : {};
      } catch {
        args = {};
      }

      try {
        const execRes = await executeVoiceAssistantTool(token, {
          conversationId: conversationIdRef.current || undefined,
          toolName: name,
          args,
          confirmed: false,
        });
        appendMessage({
          sender: 'TOOL',
          transcript: `Executed ${name}`,
        });
        sendDataChannelEvent({
          type: 'conversation.item.create',
          item: {
            type: 'function_call_output',
            call_id: callId,
            output: JSON.stringify(execRes.data.result),
          },
        });
        sendDataChannelEvent({ type: 'response.create' });
      } catch (err) {
        if (err.details?.confirmationRequired) {
          setPendingConfirmation({
            callId,
            provider: 'OPENAI_REALTIME',
            toolName: name,
            args,
            title: `Confirm ${name}`,
            prompt: err.details.confirmationPrompt,
          });
          sendDataChannelEvent({
            type: 'conversation.item.create',
            item: {
              type: 'function_call_output',
              call_id: callId,
              output: JSON.stringify({
                confirmationRequired: true,
                prompt: err.details.confirmationPrompt,
                instruction:
                  'Ask the user for explicit confirmation before retrying with confirmed approval.',
              }),
            },
          });
          sendDataChannelEvent({ type: 'response.create' });
          return;
        }

        appendMessage({
          sender: 'ASSISTANT',
          transcript: `Action blocked: ${err.message}`,
        });
        sendDataChannelEvent({
          type: 'conversation.item.create',
          item: {
            type: 'function_call_output',
            call_id: callId,
            output: JSON.stringify({ error: err.message }),
          },
        });
        sendDataChannelEvent({ type: 'response.create' });
      }
    },
    [appendMessage, sendDataChannelEvent, token]
  );

  const startDemoMicrophone = useCallback(async () => {
    setErrorMessage('');
    const support = detectBrowserVoiceSupport();

    if (!support.hasMediaDevices) {
      setMicPermissionStatus('unsupported');
      setConnectionStatus('demo');
      setVoiceState(VOICE_STATES.ERROR);
      setErrorMessage(
        'Microphone capture is unavailable in this browser. Use suggested prompts or the text input below.'
      );
      return;
    }

    let localStream;
    try {
      localStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      setMicPermissionStatus('granted');
    } catch (err) {
      const denied =
        err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError';
      setMicPermissionStatus(denied ? 'denied' : 'unavailable');
      setConnectionStatus('demo');
      setVoiceState(VOICE_STATES.ERROR);
      setErrorMessage(
        denied
          ? 'Microphone permission was denied. Allow mic access in browser settings or continue using text fallback.'
          : 'No active microphone device was detected. You can continue using text chat and suggested prompts.'
      );
      return;
    }

    streamRef.current = localStream;
    setConnectionStatus('demo');
    setIsListening(true);
    setIsMuted(false);
    setVoiceState(VOICE_STATES.LISTENING);

    if (support.hasSpeechRecognition && support.SpeechRecognitionImpl) {
      try {
        const recognition = new support.SpeechRecognitionImpl();
        recognition.lang = language === 'hi' ? 'hi-IN' : 'en-IN';
        recognition.interimResults = false;
        recognition.maxAlternatives = 1;

        recognition.onresult = (event) => {
          const transcript = event.results?.[0]?.[0]?.transcript?.trim();
          stopBrowserSpeech();
          for (const track of localStream.getTracks()) {
            track.stop();
          }
          streamRef.current = null;
          setIsListening(false);
          if (transcript) {
            appendMessage({ sender: 'USER', transcript, inputMode: 'VOICE_DEMO' });
            runDemoReply(transcript);
          } else {
            setVoiceState(VOICE_STATES.IDLE);
          }
        };

        recognition.onerror = (event) => {
          setIsListening(false);
          if (event?.error === 'not-allowed') {
            setMicPermissionStatus('denied');
            setVoiceState(VOICE_STATES.ERROR);
            setErrorMessage(
              'Speech recognition permission denied. Use text fallback below.'
            );
          } else {
            setVoiceState(VOICE_STATES.IDLE);
          }
        };

        recognition.onend = () => {
          setIsListening(false);
          setVoiceState((prev) =>
            prev === VOICE_STATES.LISTENING ? VOICE_STATES.IDLE : prev
          );
        };

        recognitionRef.current = recognition;
        recognition.start();
      } catch {
        // Keep listening state until user stops microphone
      }
    }
  }, [appendMessage, language, runDemoReply, stopBrowserSpeech]);

  const startGeminiLiveSession = useCallback(
    async ({ geminiConfig, withMicrophone }) => {
      let localStream = null;
      if (withMicrophone) {
        if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
          setMicPermissionStatus('unsupported');
          setErrorMessage('Microphone API unavailable in this browser. Live text mode remains active.');
        } else {
          try {
            localStream = await navigator.mediaDevices.getUserMedia({
              audio: {
                echoCancellation: true,
                noiseSuppression: true,
                autoGainControl: true,
                channelCount: 1,
              },
            });
            streamRef.current = localStream;
            setMicPermissionStatus('granted');
          } catch (err) {
            const denied =
              err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError';
            setMicPermissionStatus(denied ? 'denied' : 'unavailable');
            setErrorMessage(
              denied
                ? 'Microphone permission denied. Switched to Gemini Live text + audio playback mode.'
                : 'No microphone found. Using text input with live responses.'
            );
          }
        }
      }

      const player = createGeminiAudioPlayer({
        onPlaybackStateChange: (playing) => {
          setIsSpeaking(playing);
          setVoiceState((prev) => {
            if (prev === VOICE_STATES.ERROR || prev === VOICE_STATES.DISCONNECTED) {
              return prev;
            }
            if (playing) return VOICE_STATES.SPEAKING;
            return isListeningRef.current ? VOICE_STATES.LISTENING : VOICE_STATES.IDLE;
          });
        },
      });
      player.setMuted(isMutedRef.current);
      audioPlayerRef.current = player;

      const wsUrl = `${geminiConfig.wsUrl}?access_token=${encodeURIComponent(
        geminiConfig.ephemeralToken
      )}`;
      const ws = new WebSocket(wsUrl);
      geminiWsRef.current = ws;
      setLiveProvider('GEMINI_LIVE');

      ws.onopen = () => {
        const setupPayload = {
          setup: {
            model: geminiConfig.model,
            generationConfig: {
              responseModalities: ['AUDIO'],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: {
                    voiceName: geminiConfig.voice || 'Puck',
                  },
                },
              },
            },
            inputAudioTranscription: {},
            outputAudioTranscription: {},
            systemInstruction: {
              parts: [{ text: geminiConfig.systemInstruction }],
            },
          },
        };
        if (Array.isArray(geminiConfig.tools) && geminiConfig.tools.length > 0) {
          setupPayload.setup.tools = [{ functionDeclarations: geminiConfig.tools }];
        }
        ws.send(JSON.stringify(setupPayload));
      };

      ws.onmessage = async (event) => {
        let raw = '';
        if (typeof event.data === 'string') {
          raw = event.data;
        } else if (event.data instanceof Blob) {
          raw = await event.data.text();
        } else if (event.data instanceof ArrayBuffer) {
          raw = new TextDecoder().decode(event.data);
        }

        let payload;
        try {
          payload = JSON.parse(raw);
        } catch {
          return;
        }

        if (payload.setupComplete) {
          setConnectionStatus('connected');
          if (localStream) {
            try {
              micStreamerRef.current = await startMicrophonePcmStreamer(localStream, {
                onLevel: (lvl) => setAudioLevel(lvl),
                onPcmChunk: (base64Pcm) => {
                  if (ws.readyState === WebSocket.OPEN && !isMutedRef.current) {
                    ws.send(
                      JSON.stringify({
                        realtimeInput: {
                          mediaChunks: [
                            {
                              mimeType: 'audio/pcm;rate=16000',
                              data: base64Pcm,
                            },
                          ],
                        },
                      })
                    );
                  }
                },
              });
              setIsListening(true);
              setVoiceState(VOICE_STATES.LISTENING);
            } catch (micErr) {
              setErrorMessage(micErr.message || 'Microphone streamer error; text mode active.');
              setVoiceState(VOICE_STATES.IDLE);
            }
          } else {
            setIsListening(false);
            setVoiceState(VOICE_STATES.IDLE);
          }
          return;
        }

        if (payload.toolCall?.functionCalls?.length) {
          flushUserInputDraft();
          assistantDraftIdRef.current = null;
          setIsProcessing(true);
          setVoiceState(VOICE_STATES.PROCESSING);
          await handleGeminiFunctionCalls(payload.toolCall.functionCalls);
          setIsProcessing(false);
          return;
        }

        const sc = payload.serverContent;
        if (!sc) return;

        if (sc.interrupted) {
          player.interrupt();
          assistantDraftIdRef.current = null;
          setIsSpeaking(false);
          setVoiceState(isListeningRef.current ? VOICE_STATES.LISTENING : VOICE_STATES.IDLE);
          return;
        }

        if (sc.inputTranscription?.text) {
          userInputDraftRef.current += sc.inputTranscription.text;
        }

        if (sc.outputTranscription?.text) {
          flushUserInputDraft();
          appendOrUpdateAssistantDraft(sc.outputTranscription.text);
        }

        const parts = sc.modelTurn?.parts || [];
        for (const part of parts) {
          if (part.inlineData?.data && String(part.inlineData.mimeType || '').startsWith('audio/')) {
            flushUserInputDraft();
            const rateMatch = String(part.inlineData.mimeType).match(/rate=(\d+)/);
            const sampleRate = rateMatch ? Number.parseInt(rateMatch[1], 10) : 24000;
            player.enqueuePcm24kBase64(part.inlineData.data, sampleRate);
          }
        }

        if (sc.turnComplete) {
          flushUserInputDraft();
          assistantDraftIdRef.current = null;
          setIsProcessing(false);
        }
      };

      ws.onerror = () => {
        setErrorMessage('Gemini Live connection encountered an error. Switched to text fallback.');
        setConnectionStatus('fallback');
        setVoiceState(VOICE_STATES.IDLE);
      };

      ws.onclose = (ev) => {
        if (geminiWsRef.current === ws) {
          geminiWsRef.current = null;
        }
        if (micStreamerRef.current) {
          micStreamerRef.current.stop();
          micStreamerRef.current = null;
        }
        setIsListening(false);
        setAudioLevel(0);
        if (ev.code !== 1000 && ev.code !== 1005) {
          setErrorMessage(
            ev.reason
              ? `Gemini Live disconnected (${ev.reason}). Text & tool mode active.`
              : 'Gemini Live session ended unexpectedly. Click Retry or continue in text mode.'
          );
          setConnectionStatus('fallback');
          setVoiceState(VOICE_STATES.IDLE);
        }
      };
    },
    [
      appendOrUpdateAssistantDraft,
      flushUserInputDraft,
      handleGeminiFunctionCalls,
    ]
  );

  const connectSession = useCallback(
    async ({ withMicrophone = true } = {}) => {
      if (isDemoMode) {
        if (withMicrophone) {
          await startDemoMicrophone();
        } else {
          setErrorMessage('');
          setConnectionStatus('demo');
          setVoiceState(VOICE_STATES.IDLE);
        }
        return;
      }

      if (!token || !user) {
        setErrorMessage('Please sign in to start the live AQUANEX AI Voice Assistant.');
        setConnectionStatus('error');
        setVoiceState(VOICE_STATES.ERROR);
        return;
      }

      cleanupMediaAndSockets();
      setErrorMessage('');
      setConnectionStatus('connecting');
      setVoiceState(VOICE_STATES.PROCESSING);

      try {
        const sessionRes = await createVoiceAssistantSession(token, { language });
        const { conversation, sessionConfig } = sessionRes.data;
        setConversationId(conversation.id);
        conversationIdRef.current = conversation.id;
        setMessages(
          (conversation.messages || []).map((m) => ({
            id: String(m.id),
            sender: m.sender,
            transcript: m.transcript,
            timestamp: m.createdAt,
          }))
        );

        // 1. Primary path: Google Gemini Live bidirectional WebSocket
        if (
          sessionConfig.mode === 'GEMINI_LIVE_WS' &&
          sessionConfig.gemini?.available &&
          sessionConfig.gemini?.ephemeralToken
        ) {
          await startGeminiLiveSession({
            geminiConfig: sessionConfig.gemini,
            withMicrophone,
          });
          return;
        }

        // 2. Legacy secondary path: OpenAI Realtime WebRTC
        if (
          withMicrophone &&
          sessionConfig.realtime?.available &&
          sessionConfig.realtime?.clientSecret
        ) {
          if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
            setMicPermissionStatus('unsupported');
            setErrorMessage('Microphone API unavailable in this browser. Switched to text fallback.');
            setConnectionStatus('fallback');
            setVoiceState(VOICE_STATES.IDLE);
            return;
          }

          let localStream;
          try {
            localStream = await navigator.mediaDevices.getUserMedia({ audio: true });
            setMicPermissionStatus('granted');
          } catch (err) {
            const denied =
              err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError';
            setMicPermissionStatus(denied ? 'denied' : 'unavailable');
            setErrorMessage('Microphone permission denied or unavailable. Text fallback remains active.');
            setConnectionStatus('fallback');
            setVoiceState(VOICE_STATES.IDLE);
            return;
          }

          streamRef.current = localStream;
          const pc = new RTCPeerConnection();
          pcRef.current = pc;
          setLiveProvider('OPENAI_REALTIME');

          const audioEl = new Audio();
          audioEl.autoplay = true;
          audioRef.current = audioEl;
          pc.ontrack = (event) => {
            audioEl.srcObject = event.streams[0];
          };

          for (const track of localStream.getTracks()) {
            pc.addTrack(track, localStream);
          }

          const dc = pc.createDataChannel('oai-events');
          dcRef.current = dc;

          dc.onopen = () => {
            setConnectionStatus('connected');
            setIsListening(true);
            setVoiceState(VOICE_STATES.LISTENING);
          };

          dc.onmessage = (event) => {
            try {
              const payload = JSON.parse(event.data);
              if (payload.type === 'input_audio_buffer.speech_started') {
                setIsListening(true);
                setIsSpeaking(false);
                setVoiceState(VOICE_STATES.LISTENING);
              } else if (payload.type === 'output_audio_buffer.started') {
                setIsSpeaking(true);
                setVoiceState(VOICE_STATES.SPEAKING);
              } else if (payload.type === 'output_audio_buffer.stopped') {
                setIsSpeaking(false);
                setVoiceState(VOICE_STATES.IDLE);
              } else if (
                payload.type === 'conversation.item.input_audio_transcription.completed' &&
                payload.transcript
              ) {
                appendMessage({ sender: 'USER', transcript: payload.transcript });
              } else if (
                payload.type === 'response.output_audio_transcript.done' &&
                payload.transcript
              ) {
                appendMessage({ sender: 'ASSISTANT', transcript: payload.transcript });
              } else if (payload.type === 'response.function_call_arguments.done') {
                handleRealtimeFunctionCall({
                  callId: payload.call_id,
                  name: payload.name,
                  argumentsJson: payload.arguments,
                });
              }
            } catch {
              // Ignore malformed non-JSON telemetry frames
            }
          };

          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);

          const sdpResponse = await fetch(
            `${sessionConfig.realtime.webrtcUrl}?model=${encodeURIComponent(
              sessionConfig.realtime.model
            )}`,
            {
              method: 'POST',
              headers: {
                Authorization: `Bearer ${sessionConfig.realtime.clientSecret}`,
                'Content-Type': 'application/sdp',
              },
              body: offer.sdp,
            }
          );

          if (!sdpResponse.ok) {
            cleanupMediaAndSockets();
            setErrorMessage('Realtime voice negotiation failed; switched to text fallback.');
            setConnectionStatus('fallback');
            setVoiceState(VOICE_STATES.IDLE);
            return;
          }

          const answerSdp = await sdpResponse.text();
          await pc.setRemoteDescription({ type: 'answer', sdp: answerSdp });
          return;
        }

        // 3. Safe backend text + tool fallback
        setConnectionStatus('fallback');
        setVoiceState(VOICE_STATES.IDLE);
      } catch (err) {
        cleanupMediaAndSockets();
        setErrorMessage(err.message || 'Unable to connect voice assistant.');
        setConnectionStatus('error');
        setVoiceState(VOICE_STATES.ERROR);
      }
    },
    [
      appendMessage,
      cleanupMediaAndSockets,
      handleRealtimeFunctionCall,
      isDemoMode,
      language,
      startDemoMicrophone,
      startGeminiLiveSession,
      token,
      user,
    ]
  );

  const toggleMute = useCallback(() => {
    const nextMuted = !isMutedRef.current;
    if (streamRef.current) {
      for (const track of streamRef.current.getAudioTracks()) {
        track.enabled = !nextMuted;
      }
    }
    if (audioPlayerRef.current) {
      audioPlayerRef.current.setMuted(nextMuted);
    }
    if (nextMuted) {
      stopBrowserSpeech();
      setIsSpeaking(false);
    }
    setIsMuted(nextMuted);
  }, [stopBrowserSpeech]);

  const stopMicrophone = useCallback(() => {
    if (micStreamerRef.current) {
      micStreamerRef.current.stop();
      micStreamerRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    stopBrowserSpeech();
    setAudioLevel(0);
    setIsListening(false);

    if (geminiWsRef.current && geminiWsRef.current.readyState === WebSocket.OPEN) {
      setVoiceState(isSpeaking ? VOICE_STATES.SPEAKING : VOICE_STATES.IDLE);
      return;
    }
    cleanupMediaAndSockets();
    setConnectionStatus((prev) => (prev === 'connected' ? 'fallback' : isDemoMode ? 'demo' : prev));
    setVoiceState(VOICE_STATES.IDLE);
  }, [cleanupMediaAndSockets, isDemoMode, isSpeaking, stopBrowserSpeech]);

  const endConversation = useCallback(async () => {
    cleanupMediaAndSockets();
    if (token && conversationIdRef.current) {
      await endVoiceAssistantSession(token, conversationIdRef.current).catch(() => {});
    }
    setConversationId(null);
    conversationIdRef.current = null;
    setPendingConfirmation(null);
    setSelectedOfficer(null);
    setConnectionStatus('disconnected');
    setVoiceState(VOICE_STATES.DISCONNECTED);
  }, [cleanupMediaAndSockets, token]);

  const retryConnection = useCallback(() => {
    setErrorMessage('');
    if (!isDemoMode && token && user) {
      connectSession({ withMicrophone: true });
    } else {
      setConnectionStatus(isDemoMode ? 'demo' : 'disconnected');
      setVoiceState(VOICE_STATES.IDLE);
    }
  }, [connectSession, isDemoMode, token, user]);

  const clearConversation = useCallback(() => {
    clearDemoTimers();
    interruptPlayback();
    assistantDraftIdRef.current = null;
    userInputDraftRef.current = '';
    setMessages([]);
    setPendingConfirmation(null);
    setSelectedOfficer(null);
    setErrorMessage('');
    setIsProcessing(false);
    setIsSpeaking(false);
    if (!isListeningRef.current) {
      setVoiceState(connectionStatus === 'disconnected' ? VOICE_STATES.DISCONNECTED : VOICE_STATES.IDLE);
    }
  }, [clearDemoTimers, connectionStatus, interruptPlayback]);

  const confirmPendingAction = useCallback(
    async (approved) => {
      if (!pendingConfirmation) {
        return;
      }
      const current = pendingConfirmation;
      const chosenOfficer = selectedOfficer;
      setPendingConfirmation(null);
      setSelectedOfficer(null);

      if (!approved) {
        appendMessage({
          sender: 'ASSISTANT',
          transcript: 'Operation cancelled at your request. No changes were applied.',
        });
        sendGeminiWsPayload({
          clientContent: {
            turns: [
              {
                role: 'user',
                parts: [{ text: `I cancelled ${current.toolName}. Do not submit it.` }],
              },
            ],
            turnComplete: true,
          },
        });
        setVoiceState(isListeningRef.current ? VOICE_STATES.LISTENING : VOICE_STATES.IDLE);
        return;
      }

      if (isDemoMode) {
        const outcomeText = buildDemoConfirmationOutcome(current, chosenOfficer);
        appendMessage({
          sender: 'ASSISTANT',
          transcript: outcomeText,
          summaryCard: current.routeHref
            ? {
                title: 'Demo Confirmation Logged',
                items: [outcomeText],
                routeHref: current.routeHref,
                routeLabel: current.routeLabel || 'Open Related Module',
              }
            : null,
          isDemo: true,
        });
        speakDemoText(outcomeText);
        return;
      }

      try {
        const res = await executeVoiceAssistantTool(token, {
          conversationId: conversationIdRef.current || undefined,
          toolName: current.toolName,
          args: current.args,
          confirmed: true,
        });
        appendMessage({
          sender: 'ASSISTANT',
          transcript: `Confirmed and executed ${current.toolName} successfully.`,
          toolResult: res.data.result,
        });
        sendGeminiWsPayload({
          clientContent: {
            turns: [
              {
                role: 'user',
                parts: [
                  {
                    text: `Confirmed. Backend execution of ${current.toolName} succeeded with result: ${JSON.stringify(
                      res.data.result
                    )}. Please briefly confirm to the user.`,
                  },
                ],
              },
            ],
            turnComplete: true,
          },
        });
      } catch (err) {
        appendMessage({
          sender: 'ASSISTANT',
          transcript: `Could not execute ${current.toolName}: ${err.message}`,
        });
      }
    },
    [
      appendMessage,
      isDemoMode,
      pendingConfirmation,
      selectedOfficer,
      sendGeminiWsPayload,
      speakDemoText,
      token,
    ]
  );

  const sendTextMessage = useCallback(
    async (text) => {
      const trimmed = String(text || '').trim();
      if (!trimmed) {
        return;
      }

      setErrorMessage('');

      if (isDemoMode) {
        if (connectionStatus === 'disconnected') {
          setConnectionStatus('demo');
        }
        appendMessage({ sender: 'USER', transcript: trimmed, inputMode: 'TEXT' });
        runDemoReply(trimmed);
        return;
      }

      // Interrupt any active AI voice playback when the user sends a new message
      interruptPlayback();
      appendMessage({ sender: 'USER', transcript: trimmed });
      setIsProcessing(true);
      setVoiceState(VOICE_STATES.PROCESSING);

      // If active Gemini Live WebSocket is open, send straight to Gemini Live so audio & transcript respond naturally!
      if (geminiWsRef.current && geminiWsRef.current.readyState === WebSocket.OPEN) {
        assistantDraftIdRef.current = null;
        sendGeminiWsPayload({
          clientContent: {
            turns: [{ role: 'user', parts: [{ text: trimmed }] }],
            turnComplete: true,
          },
        });
        setIsProcessing(false);
        return;
      }

      try {
        let activeConvId = conversationIdRef.current;
        if (!activeConvId) {
          const sessionRes = await createVoiceAssistantSession(token, { language });
          activeConvId = sessionRes.data.conversation.id;
          setConversationId(activeConvId);
          conversationIdRef.current = activeConvId;

          const { sessionConfig } = sessionRes.data;
          if (
            sessionConfig.mode === 'GEMINI_LIVE_WS' &&
            sessionConfig.gemini?.available &&
            sessionConfig.gemini?.ephemeralToken
          ) {
            await startGeminiLiveSession({
              geminiConfig: sessionConfig.gemini,
              withMicrophone: false,
            });
            // Wait briefly for WebSocket setupComplete, then dispatch text turn
            await new Promise((resolve) => setTimeout(resolve, 900));
            if (geminiWsRef.current && geminiWsRef.current.readyState === WebSocket.OPEN) {
              sendGeminiWsPayload({
                clientContent: {
                  turns: [{ role: 'user', parts: [{ text: trimmed }] }],
                  turnComplete: true,
                },
              });
              setIsProcessing(false);
              return;
            }
          }
          setConnectionStatus('fallback');
        }

        const res = await sendVoiceFallbackMessage(token, activeConvId, trimmed);
        if (res.data?.assistantMessage) {
          appendMessage({
            sender: 'ASSISTANT',
            transcript: res.data.assistantMessage.transcript,
          });
        }
        setVoiceState(VOICE_STATES.IDLE);
      } catch (err) {
        setErrorMessage(err.message || 'Failed to send message');
        setVoiceState(VOICE_STATES.ERROR);
      } finally {
        setIsProcessing(false);
      }
    },
    [
      appendMessage,
      connectionStatus,
      interruptPlayback,
      isDemoMode,
      language,
      runDemoReply,
      sendGeminiWsPayload,
      startGeminiLiveSession,
      token,
    ]
  );

  return {
    isDemoMode,
    userRole,
    liveProvider,
    connectionStatus,
    voiceState,
    micPermissionStatus,
    language,
    setLanguage,
    conversationId,
    isListening,
    isProcessing,
    isSpeaking,
    isMuted,
    audioLevel,
    messages,
    pendingConfirmation,
    selectedOfficer,
    setSelectedOfficer,
    errorMessage,
    connectSession,
    toggleMute,
    interruptPlayback,
    stopMicrophone,
    endConversation,
    retryConnection,
    clearConversation,
    confirmPendingAction,
    sendTextMessage,
  };
}
