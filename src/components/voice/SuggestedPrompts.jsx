'use client';

import { Sparkles } from 'lucide-react';
import { getCapabilitiesForRole } from '../../features/voice-assistant/voiceCapabilities.js';

export function SuggestedPrompts({
  role = 'CITIZEN',
  onSelectPrompt,
  maxItems = 5,
  className = '',
}) {
  const capabilities = getCapabilitiesForRole(role).slice(0, maxItems);

  return (
    <div className={`space-y-2 ${className}`}>
      <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#134074]">
        <Sparkles className="h-3.5 w-3.5 text-[#5B9BD5]" />
        <span>Suggested {String(role).replace(/_/g, ' ')} Prompts</span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {capabilities.map((cap) => (
          <button
            key={cap.id}
            type="button"
            onClick={() => onSelectPrompt?.(cap.suggestedPhrase)}
            title={cap.description}
            className="rounded-lg border border-[#B7C8E1] bg-[#F4F8FC] px-2.5 py-1.5 text-left text-[11px] font-semibold text-[#0B2545] transition hover:border-[#5B9BD5] hover:bg-[#EAF1FF]"
          >
            {cap.suggestedPhrase}
          </button>
        ))}
      </div>
    </div>
  );
}
