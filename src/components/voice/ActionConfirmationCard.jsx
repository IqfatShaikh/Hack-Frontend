'use client';

import Link from 'next/link';
import { CheckCircle2, ExternalLink, ShieldCheck, X } from 'lucide-react';

export function ActionConfirmationCard({
  confirmation,
  selectedOfficer,
  onSelectOfficer,
  onConfirm,
  onCancel,
}) {
  if (!confirmation) {
    return null;
  }

  return (
    <div
      role="region"
      aria-label="Action Confirmation"
      className="rounded-xl border border-[#5B9BD5] bg-[#EBF1FF] p-3.5 text-xs text-[#0B1C30]"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-1.5 font-bold text-[#0B2545]">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[#134074]" />
          <span>{confirmation.title || 'Confirmation Required'}</span>
        </div>
        {confirmation.routeHref && (
          <Link
            href={confirmation.routeHref}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#134074] underline"
          >
            {confirmation.routeLabel || 'Open Page'}
            <ExternalLink className="h-3 w-3" />
          </Link>
        )}
      </div>

      <p className="mt-1.5 leading-relaxed text-[#38485D]">{confirmation.prompt}</p>

      {Array.isArray(confirmation.officers) && confirmation.officers.length > 0 && (
        <div className="mt-2.5 space-y-1.5">
          <p className="text-[11px] font-semibold text-[#0B2545]">
            Select Available Officer:
          </p>
          {confirmation.officers.map((off) => {
            const isChosen = selectedOfficer?.employeeId === off.employeeId;
            return (
              <button
                key={off.employeeId}
                type="button"
                onClick={() => onSelectOfficer?.(off)}
                className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-[11px] transition ${
                  isChosen
                    ? 'border-[#0B2545] bg-white font-bold text-[#0B2545]'
                    : 'border-[#B7C8E1] bg-white/80 text-[#38485D] hover:bg-white'
                }`}
              >
                <span>
                  {off.name} ({off.employeeId})
                </span>
                <span className="tabular-nums rounded-full bg-[#D5E3FF] px-2 py-0.5 font-semibold text-[#0B2545]">
                  {off.workloadPercent}% Load
                </span>
              </button>
            );
          })}
        </div>
      )}

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onConfirm}
          className="inline-flex min-h-[36px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#0B2545] px-3 py-1.5 font-semibold text-white transition hover:bg-[#134074]"
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          Confirm
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex min-h-[36px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#B7C8E1] bg-white px-3 py-1.5 font-semibold text-[#0B2545] transition hover:bg-[#EAF1FF]"
        >
          <X className="h-3.5 w-3.5" />
          Cancel
        </button>
      </div>
    </div>
  );
}
