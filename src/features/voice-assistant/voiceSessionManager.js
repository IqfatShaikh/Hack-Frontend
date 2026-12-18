/**
 * Voice Session Manager & Future Integration Architecture Contracts.
 *
 * ARCHITECTURAL SEPARATION:
 * - OpenAI Realtime API: Planned strictly for speech-to-speech interaction, audio streaming,
 *   transcripts, and tool-call signaling via short-lived server-issued WebRTC credentials.
 * - Gemini API: Planned separately on the backend for incident risk scoring, classification,
 *   and advisory summaries (never merged into OpenAI Realtime credentials).
 *
 * This module defines frontend states and browser speech helpers for UI demonstration only.
 */

export const VOICE_STATES = Object.freeze({
  IDLE: 'IDLE',
  LISTENING: 'LISTENING',
  PROCESSING: 'PROCESSING',
  SPEAKING: 'SPEAKING',
  ERROR: 'ERROR',
  DISCONNECTED: 'DISCONNECTED',
});

export const VOICE_INTEGRATION_CONTRACTS = Object.freeze({
  geminiLive: {
    purpose: 'Real-time bidirectional speech-to-speech & multilingual function calling (WebSocket)',
    sessionEndpoint: '/api/v1/voice/sessions',
    toolExecutionEndpoint: '/api/v1/voice/tools/execute',
    credentialModel: 'Short-lived single-use server-minted Gemini ephemeral auth token (never GEMINI_API_KEY in browser)',
    connectedInThisPhase: true,
  },
  openaiRealtime: {
    purpose: 'Natural speech-to-speech voice interaction (WebRTC)',
    sessionEndpoint: '/api/v1/voice/sessions',
    toolExecutionEndpoint: '/api/v1/voice/tools/execute',
    credentialModel: 'Short-lived server-minted ephemeral secret (never stored in browser storage)',
    connectedInThisPhase: false,
  },
  geminiAnalysis: {
    purpose: 'Structured incident risk estimation & advisory classification',
    analysisEndpoint: '/api/v1/ai/incidents/:incidentId/analyze',
    connectedInThisPhase: false,
  },
});

export function detectBrowserVoiceSupport() {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return {
      hasMediaDevices: false,
      hasSpeechRecognition: false,
      hasSpeechSynthesis: false,
    };
  }
  const SpeechRecognitionImpl =
    window.SpeechRecognition || window.webkitSpeechRecognition || null;
  return {
    hasMediaDevices: Boolean(navigator.mediaDevices?.getUserMedia),
    hasSpeechRecognition: Boolean(SpeechRecognitionImpl),
    hasSpeechSynthesis: Boolean(window.speechSynthesis),
    SpeechRecognitionImpl,
  };
}
