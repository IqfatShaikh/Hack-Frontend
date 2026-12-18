'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '../../lib/cn.js';

export function Pagination({
  page = 1,
  totalPages = 1,
  totalItems,
  onPageChange,
  className = '',
}) {
  const safeTotal = Math.max(1, totalPages);
  const current = Math.min(Math.max(1, page), safeTotal);

  const pages = [];
  const start = Math.max(1, current - 1);
  const end = Math.min(safeTotal, current + 1);
  for (let p = start; p <= end; p += 1) {
    pages.push(p);
  }

  return (
    <nav
      aria-label="Pagination"
      className={cn(
        'flex flex-wrap items-center justify-between gap-3 text-xs text-[#0B1C30]',
        className
      )}
    >
      <p className="tabular-nums text-[#38485D]">
        Page <strong className="text-[#0B2545]">{current}</strong> of{' '}
        <strong className="text-[#0B2545]">{safeTotal}</strong>
        {typeof totalItems === 'number' ? ` (${totalItems} total)` : ''}
      </p>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={current <= 1}
          onClick={() => onPageChange?.(current - 1)}
          aria-label="Previous page"
          className="inline-flex items-center gap-1 rounded-lg border border-[#B7C8E1] bg-white px-2.5 py-1.5 font-medium text-[#0B2545] transition hover:bg-[#EAF1FF] disabled:pointer-events-none disabled:opacity-45"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          Prev
        </button>

        {pages.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => onPageChange?.(p)}
            aria-current={p === current ? 'page' : undefined}
            className={cn(
              'tabular-nums h-8 min-w-[2rem] rounded-lg px-2.5 font-semibold transition',
              p === current
                ? 'bg-[#0B2545] text-white shadow-xs'
                : 'border border-[#B7C8E1] bg-white text-[#0B2545] hover:bg-[#EAF1FF]'
            )}
          >
            {p}
          </button>
        ))}

        <button
          type="button"
          disabled={current >= safeTotal}
          onClick={() => onPageChange?.(current + 1)}
          aria-label="Next page"
          className="inline-flex items-center gap-1 rounded-lg border border-[#B7C8E1] bg-white px-2.5 py-1.5 font-medium text-[#0B2545] transition hover:bg-[#EAF1FF] disabled:pointer-events-none disabled:opacity-45"
        >
          Next
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </nav>
  );
}
