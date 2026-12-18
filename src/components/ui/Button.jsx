import { cn } from '../../lib/cn.js';

const VARIANT_CLASSES = {
  primary:
    'bg-gradient-to-r from-[#0B2545] to-[#134074] text-white shadow-[0_8px_18px_-8px_rgba(11,37,69,0.55)] hover:from-[#134074] hover:to-[#0E7490] focus-visible:ring-[#5B9BD5]',
  secondary:
    'border border-[#B7C8E1] bg-white text-[#0B2545] font-semibold shadow-xs hover:border-[#5B9BD5] hover:bg-[#EAF1FF] focus-visible:ring-[#5B9BD5]',
  outline:
    'border border-[#134074] bg-white text-[#134074] hover:bg-[#EBF1FF] focus-visible:ring-[#5B9BD5]',
  ghost:
    'bg-transparent text-[#134074] hover:bg-[#EAF1FF] focus-visible:ring-[#5B9BD5]',
};

const SIZE_CLASSES = {
  sm: 'min-h-[34px] px-3 py-1.5 text-xs',
  md: 'min-h-[40px] px-4 py-2 text-sm',
  lg: 'min-h-[44px] px-5 py-2.5 text-base',
};

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  ...props
}) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50',
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary,
        SIZE_CLASSES[size] || SIZE_CLASSES.md,
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}
