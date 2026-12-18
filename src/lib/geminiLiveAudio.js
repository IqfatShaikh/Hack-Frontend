/**
 * Real-time 16kHz PCM microphone capture & 24kHz PCM audio output scheduler
 * for Google Gemini Live API bidirectional WebSocket conversations.
 */

const WORKLET_CODE = `
class AquanexPcmCaptureProcessor extends AudioWorkletProcessor {
  process(inputs) {
    const input = inputs[0];
    if (input && input[0] && input[0].length > 0) {
      this.port.postMessage(input[0].slice(0));
    }
    return true;
  }
}
registerProcessor('aquanex-pcm-capture', AquanexPcmCaptureProcessor);
`;

export function downsampleToPcm16(float32Samples, inputSampleRate, targetSampleRate = 16000) {
  if (!float32Samples || float32Samples.length === 0) {
    return new Int16Array(0);
  }
  const ratio = inputSampleRate / targetSampleRate;
  const outputLength = Math.max(1, Math.floor(float32Samples.length / ratio));
  const pcm16 = new Int16Array(outputLength);

  if (ratio <= 1) {
    for (let i = 0; i < outputLength; i++) {
      const s = Math.max(-1, Math.min(1, float32Samples[i] || 0));
      pcm16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
    }
    return pcm16;
  }

  let offsetResult = 0;
  let offsetBuffer = 0;
  while (offsetResult < outputLength) {
    const nextOffsetBuffer = Math.round((offsetResult + 1) * ratio);
    let accum = 0;
    let count = 0;
    for (let i = offsetBuffer; i < nextOffsetBuffer && i < float32Samples.length; i++) {
      accum += float32Samples[i];
      count += 1;
    }
    const sample = count > 0 ? Math.max(-1, Math.min(1, accum / count)) : 0;
    pcm16[offsetResult] = sample < 0 ? sample * 0x8000 : sample * 0x7fff;
    offsetResult += 1;
    offsetBuffer = nextOffsetBuffer;
  }
  return pcm16;
}

export function int16ToBase64(int16Array) {
  const bytes = new Uint8Array(int16Array.buffer, int16Array.byteOffset, int16Array.byteLength);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

export function base64ToPcmFloat32(base64) {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const int16 = new Int16Array(bytes.buffer, bytes.byteOffset, Math.floor(bytes.byteLength / 2));
  const float32 = new Float32Array(int16.length);
  for (let i = 0; i < int16.length; i++) {
    float32[i] = int16[i] / 32768;
  }
  return float32;
}

export function computeRmsLevel(samples) {
  if (!samples || samples.length === 0) return 0;
  let sum = 0;
  for (let i = 0; i < samples.length; i++) {
    sum += samples[i] * samples[i];
  }
  return Math.min(1, Math.sqrt(sum / samples.length) * 3.2);
}

/**
 * Starts real-time 16kHz PCM audio streaming from an active MediaStream.
 * Uses AudioWorklet where available and falls back cleanly to ScriptProcessorNode.
 */
export async function startMicrophonePcmStreamer(stream, { onPcmChunk, onLevel }) {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) {
    throw new Error('Web Audio API is unsupported in this browser.');
  }

  const audioCtx = new AudioCtx();
  if (audioCtx.state === 'suspended') {
    await audioCtx.resume();
  }

  const source = audioCtx.createMediaStreamSource(stream);
  const silentGain = audioCtx.createGain();
  silentGain.gain.value = 0;
  silentGain.connect(audioCtx.destination);

  let workletNode = null;
  let scriptNode = null;
  let blobUrl = '';
  let closed = false;

  const handleSamples = (float32Samples) => {
    if (closed || !float32Samples?.length) return;
    if (onLevel) {
      onLevel(computeRmsLevel(float32Samples));
    }
    const pcm16 = downsampleToPcm16(float32Samples, audioCtx.sampleRate, 16000);
    if (pcm16.length > 0 && onPcmChunk) {
      onPcmChunk(int16ToBase64(pcm16));
    }
  };

  if (audioCtx.audioWorklet && typeof Blob !== 'undefined') {
    try {
      const blob = new Blob([WORKLET_CODE], { type: 'application/javascript' });
      blobUrl = URL.createObjectURL(blob);
      await audioCtx.audioWorklet.addModule(blobUrl);
      workletNode = new AudioWorkletNode(audioCtx, 'aquanex-pcm-capture');
      workletNode.port.onmessage = (event) => handleSamples(event.data);
      source.connect(workletNode);
      workletNode.connect(silentGain);
    } catch {
      workletNode = null;
    }
  }

  if (!workletNode) {
    scriptNode = audioCtx.createScriptProcessor(4096, 1, 1);
    scriptNode.onaudioprocess = (event) => {
      handleSamples(event.inputBuffer.getChannelData(0));
    };
    source.connect(scriptNode);
    scriptNode.connect(silentGain);
  }

  return {
    stop() {
      closed = true;
      try {
        workletNode?.disconnect();
        scriptNode?.disconnect();
        source.disconnect();
        silentGain.disconnect();
      } catch {
        // Ignore disconnect errors on shutdown
      }
      if (blobUrl) {
        URL.revokeObjectURL(blobUrl);
      }
      if (audioCtx.state !== 'closed') {
        audioCtx.close().catch(() => {});
      }
    },
  };
}

/**
 * Gapless 24kHz PCM audio output scheduler with instant interruption & mute support.
 */
export function createGeminiAudioPlayer({ onPlaybackStateChange } = {}) {
  const AudioCtx = typeof window !== 'undefined'
    ? window.AudioContext || window.webkitAudioContext
    : null;
  let audioCtx = null;
  let gainNode = null;
  let nextPlayTime = 0;
  let muted = false;
  const activeSources = new Set();

  const ensureContext = async () => {
    if (!AudioCtx) return null;
    if (!audioCtx || audioCtx.state === 'closed') {
      try {
        audioCtx = new AudioCtx({ sampleRate: 24000 });
      } catch {
        audioCtx = new AudioCtx();
      }
      gainNode = audioCtx.createGain();
      gainNode.gain.value = muted ? 0 : 1;
      gainNode.connect(audioCtx.destination);
      nextPlayTime = audioCtx.currentTime;
    }
    if (audioCtx.state === 'suspended') {
      await audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  };

  const stopAll = () => {
    for (const src of activeSources) {
      try {
        src.onended = null;
        src.stop();
      } catch {
        // Ignore already-stopped source
      }
    }
    activeSources.clear();
    if (audioCtx && audioCtx.state !== 'closed') {
      nextPlayTime = audioCtx.currentTime;
    }
    onPlaybackStateChange?.(false);
  };

  return {
    async enqueuePcm24kBase64(base64, sampleRate = 24000) {
      const ctx = await ensureContext();
      if (!ctx || !gainNode) return;
      const float32 = base64ToPcmFloat32(base64);
      if (!float32.length) return;

      const buffer = ctx.createBuffer(1, float32.length, sampleRate);
      buffer.copyToChannel(float32, 0);

      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.connect(gainNode);

      const startAt = Math.max(ctx.currentTime + 0.015, nextPlayTime);
      nextPlayTime = startAt + buffer.duration;
      activeSources.add(src);
      onPlaybackStateChange?.(true);

      src.onended = () => {
        activeSources.delete(src);
        if (activeSources.size === 0) {
          onPlaybackStateChange?.(false);
        }
      };

      src.start(startAt);
    },
    setMuted(nextMuted) {
      muted = Boolean(nextMuted);
      if (gainNode && audioCtx && audioCtx.state !== 'closed') {
        gainNode.gain.setValueAtTime(muted ? 0 : 1, audioCtx.currentTime);
      }
    },
    interrupt: stopAll,
    dispose() {
      stopAll();
      if (audioCtx && audioCtx.state !== 'closed') {
        audioCtx.close().catch(() => {});
      }
      audioCtx = null;
      gainNode = null;
    },
  };
}
