'use client';

import { useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { useVoiceAssistant } from '../../hooks/useVoiceAssistant.js';
import { VoiceAssistantButton } from './VoiceAssistantButton.jsx';
import { VoiceAssistantPanel } from './VoiceAssistantPanel.jsx';

export function AquanexVoiceAssistant({ token = '', user = null }) {
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);

  const voice = useVoiceAssistant({ token, user });

  return (
    <div className="fixed bottom-20 right-4 z-50 flex flex-col items-end gap-3 font-sans md:bottom-6 md:right-6 print:hidden">
      <AnimatePresence>
        {isOpen && (
          <VoiceAssistantPanel
            voice={voice}
            isMinimized={isMinimized}
            onToggleMinimize={() => setIsMinimized((prev) => !prev)}
            onClose={() => {
              setIsOpen(false);
              setIsMinimized(false);
            }}
          />
        )}
      </AnimatePresence>

      <VoiceAssistantButton
        isOpen={isOpen}
        isListening={voice.isListening}
        isMuted={voice.isMuted}
        onClick={() => {
          setIsOpen((prev) => !prev);
          setIsMinimized(false);
        }}
      />
    </div>
  );
}
