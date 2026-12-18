'use client';

import { Search, X } from 'lucide-react';
import { cn } from '../../lib/cn.js';

export function SearchBar({
  value = '',
  onChange,
  onClear,
  placeholder = 'Search...',
  className = '',
  ariaLabel = 'Search',
}) {
  return (
    <div className={cn('relative flex items-center', className)}>
      <Search className="pointer-events-none absolute left-3 h-4 w-4 text-[#68788F]" />
      <input
        type="search"
        value={value}
        aria-label={ariaLabel}
        onChange={(e) => onChange?.(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-lg border border-[#B7C8E1] bg-white py-2 pl-9 pr-9 text-sm text-[#0B1C30] placeholder:text-[#68788F] focus:border-[#5B9BD5] focus:outline-none focus:ring-2 focus:ring-[#5B9BD5]/35"
      />
      {value && (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => (onClear ? onClear() : onChange?.(''))}
          className="absolute right-2.5 rounded-md p-1 text-[#68788F] hover:bg-[#EAF1FF] hover:text-[#0B2545]"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}
