import { cn } from '../../lib/cn.js';

const CARD_VARIANTS = {
  default:
    'border border-[#DCE8F6] bg-white/95 shadow-[0_12px_32px_-14px_rgba(19,64,116,0.14),inset_0_1px_0_rgba(255,255,255,0.9)] backdrop-blur-xs',
  mint: 'border border-[#CFE0F5] bg-[#F4F8FC] shadow-[0_10px_26px_-14px_rgba(19,64,116,0.1)]',
  tint: 'border border-[#CFE0F5] bg-[#F4F8FC] shadow-[0_10px_26px_-14px_rgba(19,64,116,0.1)]',
  navy:
    'border border-[#1E4475] bg-gradient-to-br from-[#0B2545] via-[#0F315D] to-[#081A33] text-white shadow-[0_20px_44px_-16px_rgba(11,37,69,0.58)]',
  elevated:
    'border border-[#D5E4F7] bg-white shadow-[0_18px_40px_-14px_rgba(11,37,69,0.18)]',
};

export function Card({ children, variant = 'default', className = '', ...props }) {
  return (
    <div
      className={cn(
        'rounded-[22px] p-5 text-[#0B1C30] sm:p-6',
        CARD_VARIANTS[variant] || CARD_VARIANTS.default,
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
