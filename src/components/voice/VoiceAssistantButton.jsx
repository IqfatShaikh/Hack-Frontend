'use client';

import { motion } from 'framer-motion';
import { Mic, X } from 'lucide-react';

export function VoiceAssistantButton({
  isOpen = false,
  isListening = false,
  isMuted = false,
  onClick,
}) {
  return (
    <div className="group relative flex items-center">
      <span
        role="tooltip"
        className="pointer-events-none mr-3 hidden rounded-lg bg-[#0B2545] px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap text-white opacity-0 shadow-md transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 sm:block"
      >
        Talk to AQUANEX AI
      </span>

      <motion.button
        type="button"
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.96 }}
        aria-label="Talk to AQUANEX AI"
        aria-expanded={isOpen}
        title="Talk to AQUANEX AI"
        onClick={onClick}
        className={`relative flex h-14 w-14 items-center justify-center rounded-full border-2 border-white bg-[#0B2545] text-white shadow-elevated transition-colors hover:bg-[#134074] focus:outline-none focus:ring-4 focus:ring-[#5B9BD5]/50 ${
          isListening && !isMuted ? 'animate-aqua-pulse' : ''
        }`}
      >
        {isOpen ? <X className="h-6 w-6" /> : <Mic className="h-6 w-6 text-[#5B9BD5]" />}
      </motion.button>
    </div>
  );
}
