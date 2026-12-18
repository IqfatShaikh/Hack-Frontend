'use client';

import { Mic, MicOff, PhoneOff, Square, Volume2, VolumeX } from 'lucide-react';

const PERMISSION_LABELS = {
  prompt: 'Mic: Ready to prompt',
  granted: 'Mic: Permitted',
  denied: 'Mic: Denied (Text active)',
  unavailable: 'Mic: Unavailable',
  unsupported: 'Mic: Unsupported browser',
};

export function VoiceControls({
  isListening = false,
  isSpeaking = false,
  isMuted = false,
  connectionStatus = 'demo',
  micPermissionStatus = 'prompt',
  onStartListening,
  onStopListening,
  onInterrupt,
  onToggleMute,
  onEndConversation,
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#B7C8E1] bg-[#F4F8FC] px-3 py-2 text-[11px]">
      <span className="font-medium text-[#38485D]">
        {PERMISSION_LABELS[micPermissionStatus] || PERMISSION_LABELS.prompt}
      </span>

      <div className="flex flex-wrap items-center gap-1.5">
        {!isListening ? (
          <button
            type="button"
            onClick={onStartListening}
            className="inline-flex min-h-[32px] items-center gap-1 rounded-lg bg-gradient-to-r from-[#0B2545] to-[#134074] px-2.5 py-1 font-semibold text-white shadow-xs transition hover:from-[#134074] hover:to-[#0D9488]"
          >
            <Mic className="h-3.5 w-3.5" />
            Start Live Mic
          </button>
        ) : (
          <button
            type="button"
            onClick={onStopListening}
            className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-[#F59E0B]/40 bg-[#FEF3C7] px-2.5 py-1 font-semibold text-[#78350F] transition hover:bg-[#FDE68A]"
          >
            <Square className="h-3 w-3" />
            Stop Mic
          </button>
        )}

        {isSpeaking && onInterrupt && (
          <button
            type="button"
            onClick={onInterrupt}
            aria-label="Interrupt speaking response"
            className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-[#5B9BD5]/50 bg-[#EBF1FF] px-2.5 py-1 font-semibold text-[#0B2545] transition hover:bg-[#D5E3FF]"
          >
            Interrupt
          </button>
        )}

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={isMuted ? 'Unmute assistant audio' : 'Mute assistant audio'}
          className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-[#B7C8E1] bg-white px-2.5 py-1 font-semibold text-[#0B2545] transition hover:bg-[#EAF1FF]"
        >
          {isMuted ? (
            <>
              <VolumeX className="h-3.5 w-3.5 text-[#DC2626]" />
              Unmute
            </>
          ) : (
            <>
              <Volume2 className="h-3.5 w-3.5 text-[#134074]" />
              Mute
            </>
          )}
        </button>

        {connectionStatus !== 'disconnected' && (
          <button
            type="button"
            onClick={onEndConversation}
            aria-label="End voice conversation"
            className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-[#DC2626]/30 bg-[#FEE2E2] px-2 py-1 font-semibold text-[#7F1D1D] transition hover:bg-[#FECACA]"
          >
            {isListening ? <MicOff className="h-3.5 w-3.5" /> : <PhoneOff className="h-3.5 w-3.5" />}
            End
          </button>
        )}
      </div>
    </div>
  );
}
