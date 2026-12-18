'use client';

import { motion } from 'framer-motion';
import {
  AlertTriangle,
  Loader2,
  Mic,
  RefreshCw,
  Volume2,
  WifiOff,
} from 'lucide-react';
import { VOICE_STATES } from '../../features/voice-assistant/voiceSessionManager.js';

const BAR_WEIGHTS = [0.42, 0.72, 1.0, 0.64, 0.88, 0.54, 0.78];

export function VoiceVisualizer({
  voiceState = VOICE_STATES.IDLE,
  audioLevel = 0,
  isLive = false,
  errorMessage = '',
  onRetry,
  onInterrupt,
  onStartListening,
  size = 'compact',
}) {
  const isLarge = size === 'large';
  const liveBoost = Math.max(0.25, Math.min(1.4, 0.35 + audioLevel * 1.15));

  const renderAnimatedWave = (colorClass, speed = 0.65) => (
    <div
      aria-hidden="true"
      className={`flex items-center justify-center gap-1.5 ${isLarge ? 'h-14' : 'h-8'}`}
    >
      {BAR_WEIGHTS.map((weight, idx) => {
        const peak = (isLarge ? 44 : 26) * weight * liveBoost;
        return (
          <motion.span
            key={idx}
            className={`w-1.5 rounded-full ${colorClass}`}
            initial={{ height: 6 }}
            animate={{ height: [6, Math.max(10, peak), 8, Math.max(8, peak * 0.65), 6] }}
            transition={{
              duration: speed,
              repeat: Infinity,
              delay: idx * 0.07,
              ease: 'easeInOut',
            }}
          />
        );
      })}
    </div>
  );

  return (
    <div
      className={`flex flex-col items-center justify-center rounded-2xl border border-[#B7C8E1] bg-gradient-to-b from-[#F4F8FC] via-white to-[#EAF1FF] text-center shadow-inner ${
        isLarge ? 'gap-3 p-6 sm:p-8' : 'gap-2.5 px-4 py-3.5'
      }`}
    >
      {voiceState === VOICE_STATES.LISTENING && (
        <>
          <div className="flex items-center gap-3 text-[#0B2545]">
            <span className="animate-aqua-pulse inline-flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#0D9488] to-[#5B9BD5] text-white shadow-sm">
              <Mic className="h-4 w-4" />
            </span>
            {renderAnimatedWave('bg-gradient-to-t from-[#0B2545] to-[#0D9488]', 0.55)}
          </div>
          <p className="text-xs font-bold text-[#0B2545]">
            {isLive ? 'Listening via Gemini Live...' : 'Listening...'}
          </p>
          <p className="text-[11px] text-[#38485D]">
            {isLive
              ? 'Speak naturally in English, Hindi, or Hinglish'
              : 'Speak naturally (Browser demo speech check)'}
          </p>
        </>
      )}

      {voiceState === VOICE_STATES.PROCESSING && (
        <>
          <div className="flex items-center gap-2 text-[#134074]">
            <Loader2 className={`${isLarge ? 'h-8 w-8' : 'h-6 w-6'} animate-spin text-[#0D9488]`} />
          </div>
          <p className="text-xs font-bold text-[#0B2545]">
            {isLive ? 'Connecting & querying AQUANEX AI...' : 'Understanding your request...'}
          </p>
          <p className="text-[11px] text-[#38485D]">
            {isLive
              ? 'Validating role permissions & water telemetry'
              : 'Preparing role-scoped response'}
          </p>
        </>
      )}

      {voiceState === VOICE_STATES.SPEAKING && (
        <>
          <div className="flex items-center gap-3 text-[#134074]">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#0B2545] to-[#5B9BD5] text-white shadow-sm">
              <Volume2 className="h-4 w-4" />
            </span>
            {renderAnimatedWave('bg-gradient-to-t from-[#134074] to-[#5B9BD5]', 0.48)}
          </div>
          <p className="text-xs font-bold text-[#0B2545]">AQUANEX AI is speaking...</p>
          {onInterrupt && (
            <button
              type="button"
              onClick={onInterrupt}
              className="rounded-full border border-[#B7C8E1] bg-white px-3 py-1 text-[11px] font-semibold text-[#134074] transition hover:bg-[#EAF1FF]"
            >
              Speak or Tap to Interrupt
            </button>
          )}
        </>
      )}

      {voiceState === VOICE_STATES.ERROR && (
        <>
          <div className="flex items-center gap-2 text-[#7F1D1D]">
            <AlertTriangle className={isLarge ? 'h-7 w-7' : 'h-5 w-5'} />
            <span className="text-xs font-bold">Microphone / Session Attention</span>
          </div>
          {errorMessage && (
            <p className="max-w-md text-[11px] text-[#7F1D1D]">{errorMessage}</p>
          )}
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="mt-1 inline-flex items-center gap-1.5 rounded-lg border border-[#B7C8E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#0B2545] hover:bg-[#EAF1FF]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Reconnect / Retry
            </button>
          )}
        </>
      )}

      {voiceState === VOICE_STATES.DISCONNECTED && (
        <>
          <button
            type="button"
            onClick={onStartListening || onRetry}
            aria-label="Start AQUANEX Gemini Live voice session"
            className={`flex items-center justify-center rounded-full bg-gradient-to-br from-[#0B2545] via-[#134074] to-[#0D9488] text-white shadow-[0_10px_24px_-6px_rgba(19,64,116,0.5)] transition hover:scale-105 ${
              isLarge ? 'h-16 w-16' : 'h-12 w-12'
            }`}
          >
            <Mic className={isLarge ? 'h-7 w-7' : 'h-5 w-5'} />
          </button>
          <p className="text-xs font-bold text-[#0B2545]">
            {isLive ? 'AQUANEX Gemini Live Ready' : 'Session Disconnected'}
          </p>
          <p className="text-[11px] text-[#38485D]">
            {isLive
              ? 'Tap the microphone to talk in English, Hindi, or Hinglish'
              : 'Reconnect or send a message below to resume your session.'}
          </p>
        </>
      )}

      {voiceState === VOICE_STATES.IDLE && (
        <>
          <button
            type="button"
            onClick={onStartListening}
            aria-label="Activate microphone listening"
            className={`flex items-center justify-center rounded-full border border-[#5B9BD5]/50 bg-gradient-to-br from-[#0B2545] to-[#134074] text-white shadow-sm transition hover:scale-105 hover:from-[#134074] hover:to-[#0D9488] ${
              isLarge ? 'h-16 w-16' : 'h-11 w-11'
            }`}
          >
            <Mic className={isLarge ? 'h-7 w-7' : 'h-5 w-5'} />
          </button>
          <p className="text-xs font-semibold text-[#0B2545]">
            {isLive ? 'AQUANEX AI Live (EN / HI / Hinglish)' : 'AQUANEX AI Ready (Demo Preview)'}
          </p>
          <p className="text-[11px] text-[#38485D]">
            {isLive
              ? 'Tap the mic for real-time speech or send a question below'
              : 'Tap the mic or choose a suggested prompt below'}
          </p>
        </>
      )}
    </div>
  );
}
