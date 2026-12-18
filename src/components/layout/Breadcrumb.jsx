import Link from 'next/link';
import { ChevronRight, Home } from 'lucide-react';
import { cn } from '../../lib/cn.js';

export function Breadcrumb({ items = [], className = '' }) {
  return (
    <nav aria-label="Breadcrumb" className={cn('flex flex-wrap items-center gap-1.5 text-xs', className)}>
      <Link
        href="/"
        className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-medium text-[#134074] hover:bg-[#EAF1FF] hover:text-[#0B2545]"
      >
        <Home className="h-3.5 w-3.5" />
        <span>Home</span>
      </Link>

      {items.map((item, idx) => {
        const isLast = idx === items.length - 1;
        return (
          <div key={`${item.label}-${idx}`} className="flex items-center gap-1.5">
            <ChevronRight className="h-3.5 w-3.5 text-[#68788F]" />
            {isLast || !item.href ? (
              <span
                aria-current={isLast ? 'page' : undefined}
                className="font-semibold text-[#0B2545]"
              >
                {item.label}
              </span>
            ) : (
              <Link
                href={item.href}
                className="rounded-md px-1.5 py-0.5 font-medium text-[#134074] hover:bg-[#EAF1FF] hover:text-[#0B2545]"
              >
                {item.label}
              </Link>
            )}
          </div>
        );
      })}
    </nav>
  );
}
