'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Maximize2,
  Mic,
  Minimize2,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { AquanexMark } from '../brand/AquanexLogo.jsx';
import { ActionConfirmationCard } from './ActionConfirmationCard.jsx';
import { ChatTranscript } from './ChatTranscript.jsx';
import { ConnectionStatus } from './ConnectionStatus.jsx';
import { SuggestedPrompts } from './SuggestedPrompts.jsx';
import { VoiceControls } from './VoiceControls.jsx';
import { VoiceVisualizer } from './VoiceVisualizer.jsx';

export function VoiceAssistantPanel({
  voice,
  isMinimized = false,
  onToggleMinimize,
  onClose,
}) {
  const [textInput, setTextInput] = useState('');

  const handleTextSubmit = async (e) => {
    e.preventDefault();
    if (!textInput.trim()) {
      return;
    }
    const outgoing = textInput;
    setTextInput('');
    await voice.sendTextMessage(outgoing);
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 12, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 12, scale: 0.98 }}
      transition={{ duration: 0.2 }}
      aria-label="AQUANEX AI Voice Assistant Panel"
      className="flex w-[94vw] max-w-[420px] flex-col overflow-hidden rounded-2xl border border-[#B7C8E1] bg-white shadow-2xl"
    >
      {/* Header */}
      <header className="flex items-center justify-between gap-2 bg-gradient-to-r from-[#0B2545] via-[#10325E] to-[#134074] px-4 py-3 text-white">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#38BDF8]/35 bg-[#040B1A] shadow-sm">
            <AquanexMark className="h-7 w-7" />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="truncate font-display text-sm font-bold tracking-wide">
                AQUANEX AI
              </h2>
              <span className="rounded-full bg-[#0D9488]/25 px-2 py-0.5 text-[10px] font-bold text-[#99F6E4]">
                {voice.userRole.replace(/_/g, ' ')}
              </span>
            </div>
            <ConnectionStatus status={voice.connectionStatus} className="mt-0.5 text-[#D5E3FF]" />
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <select
            aria-label="Assistant language"
            value={voice.language}
            onChange={(e) => voice.setLanguage(e.target.value)}
            className="rounded-lg border border-white/15 bg-[#134074] px-1.5 py-1 text-[11px] font-semibold text-white focus:outline-none"
          >
            <option value="en">EN</option>
            <option value="hi">HI</option>
            <option value="hinglish">Hinglish</option>
          </select>

          <button
            type="button"
            aria-label={isMinimized ? 'Expand voice assistant' : 'Minimize voice assistant'}
            onClick={onToggleMinimize}
            className="rounded-lg p-1.5 text-[#D5E3FF] transition hover:bg-[#134074] hover:text-white"
          >
            {isMinimized ? <Maximize2 className="h-4 w-4" /> : <Minimize2 className="h-4 w-4" />}
          </button>

          <button
            type="button"
            aria-label="Close voice assistant"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#D5E3FF] transition hover:bg-[#134074] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </header>

      {!isMinimized && (
        <>
          {/* Body */}
          <div className="flex max-h-[68vh] flex-col gap-3 overflow-y-auto bg-white p-3.5 sm:max-h-[540px]">
            <VoiceVisualizer
              voiceState={voice.voiceState}
              audioLevel={voice.audioLevel}
              isLive={!voice.isDemoMode}
              errorMessage={voice.errorMessage}
              onRetry={voice.retryConnection}
              onInterrupt={voice.interruptPlayback}
              onStartListening={() => voice.connectSession({ withMicrophone: true })}
              size="compact"
            />

            <VoiceControls
              isListening={voice.isListening}
              isSpeaking={voice.isSpeaking}
              isMuted={voice.isMuted}
              connectionStatus={voice.connectionStatus}
              micPermissionStatus={voice.micPermissionStatus}
              onStartListening={() => voice.connectSession({ withMicrophone: true })}
              onStopListening={voice.stopMicrophone}
              onInterrupt={voice.interruptPlayback}
              onToggleMute={voice.toggleMute}
              onEndConversation={voice.endConversation}
            />

            <SuggestedPrompts
              role={voice.userRole}
              maxItems={4}
              onSelectPrompt={(phrase) => voice.sendTextMessage(phrase)}
            />

            <ActionConfirmationCard
              confirmation={voice.pendingConfirmation}
              selectedOfficer={voice.selectedOfficer}
              onSelectOfficer={voice.setSelectedOfficer}
              onConfirm={() => voice.confirmPendingAction(true)}
              onCancel={() => voice.confirmPendingAction(false)}
            />

            <ChatTranscript
              messages={voice.messages}
              isProcessing={voice.isProcessing}
              onSelectFollowUp={(phrase) => voice.sendTextMessage(phrase)}
              className="max-h-60 min-h-[140px] pr-1"
            />
          </div>

          {/* Footer */}
          <footer className="border-t border-[#B7C8E1] bg-[#F4F8FC] p-3">
            <form onSubmit={handleTextSubmit} className="flex items-center gap-2">
              <button
                type="button"
                aria-label={voice.isListening ? 'Stop microphone' : 'Start microphone'}
                onClick={() =>
                  voice.isListening
                    ? voice.stopMicrophone()
                    : voice.connectSession({ withMicrophone: true })
                }
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition ${
                  voice.isListening
                    ? 'border-[#F59E0B] bg-[#FEF3C7] text-[#78350F]'
                    : 'border-[#B7C8E1] bg-white text-[#0B2545] hover:bg-[#EAF1FF]'
                }`}
              >
                <Mic className="h-4 w-4" />
              </button>

              <input
                type="text"
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                placeholder={
                  voice.isDemoMode
                    ? 'Ask AQUANEX (Demo fallback)...'
                    : 'Ask AQUANEX AI (English, Hindi, Hinglish)...'
                }
                className="min-w-0 flex-1 rounded-lg border border-[#B7C8E1] bg-white px-3 py-2 text-xs text-[#0B1C30] placeholder:text-[#68788F] focus:border-[#5B9BD5] focus:outline-none"
              />

              <button
                type="submit"
                aria-label="Send message"
                disabled={!textInput.trim()}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#0B2545] text-white transition hover:bg-[#134074] disabled:opacity-40"
              >
                <Send className="h-4 w-4" />
              </button>

              <button
                type="button"
                aria-label="Clear conversation"
                title="Clear conversation"
                onClick={voice.clearConversation}
                disabled={voice.messages.length === 0 && !voice.pendingConfirmation}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#B7C8E1] bg-white text-[#38485D] transition hover:bg-[#FEE2E2] hover:text-[#7F1D1D] disabled:opacity-40"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </form>
          </footer>
        </>
      )}
    </motion.section>
  );
}
