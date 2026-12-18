import { cn } from '../../lib/cn.js';

const BADGE_VARIANTS = {
  mint: 'bg-[#D5E3FF] text-[#0B2545] border border-[#B7C8E1]',
  teal: 'bg-[#CFE5FF] text-[#001D33] border border-[#5B9BD5]/50',
  accent: 'bg-[#5B9BD5] text-[#0B1C30] border border-[#5B9BD5]',
  ink: 'bg-[#0B2545] text-white border border-[#0B2545]',
};

export function Badge({ children, variant = 'mint', className = '' }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold tracking-wide',
        BADGE_VARIANTS[variant] || BADGE_VARIANTS.mint,
        className
      )}
    >
      {children}
    </span>
  );
}
