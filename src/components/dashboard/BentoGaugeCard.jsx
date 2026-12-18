import Link from 'next/link';
import { Card } from '../ui/Card.jsx';
import { Badge } from '../ui/Badge.jsx';

/**
 * Reusable AQUANEX Bento semi-circular rate gauge card inspired by the reference dashboard.
 * Uses only live metrics passed from each role's Overview API responses.
 */
export function BentoGaugeCard({
  title,
  subtitle,
  badgeText,
  percentage = 0,
  centerLabel,
  leftLabel,
  leftValue,
  rightLabel,
  rightValue,
  footerActionLabel,
  footerActionHref,
  className = '',
}) {
  const safePct = Math.max(0, Math.min(100, Number.isFinite(Number(percentage)) ? Number(percentage) : 0));
  // Semi-circle circumference for radius 70 is Math.PI * 70 ≈ 219.91
  const arcLen = 219.91;
  const dashOffset = arcLen - (safePct / 100) * arcLen;

  return (
    <Card className={`flex flex-col justify-between p-5 ${className}`}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="font-display text-base font-semibold text-[#0B2545]">{title}</h3>
          {subtitle && <p className="mt-0.5 text-xs text-[#38485D]">{subtitle}</p>}
        </div>
        {badgeText && <Badge variant="mint">{badgeText}</Badge>}
      </div>

      {/* Semi-Circular Arch Gauge with Dark Navy Pill Center */}
      <div className="relative mx-auto mt-3 flex w-full max-w-[240px] flex-col items-center">
        <svg viewBox="0 0 180 105" className="w-full overflow-visible" aria-hidden="true">
          <defs>
            <linearGradient id="aqxBentoArchGrad" x1="0%" y1="50%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#EA580C" />
              <stop offset="45%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#5B9BD5" />
            </linearGradient>
          </defs>
          <path
            d="M 20 90 A 70 70 0 0 1 160 90"
            fill="none"
            stroke="#E6EFF9"
            strokeWidth="18"
            strokeLinecap="round"
          />
          <path
            d="M 20 90 A 70 70 0 0 1 160 90"
            fill="none"
            stroke="url(#aqxBentoArchGrad)"
            strokeWidth="18"
            strokeLinecap="round"
            strokeDasharray={arcLen}
            strokeDashoffset={dashOffset}
            className="transition-[stroke-dashoffset] duration-700 ease-out"
          />
        </svg>

        <div className="-mt-12 flex flex-col items-center rounded-2xl border border-[#244E82]/60 bg-gradient-to-b from-[#134074] to-[#0B2545] px-5 py-2.5 text-white shadow-[0_12px_24px_-8px_rgba(11,37,69,0.55)]">
          <span className="tabular-nums font-display text-xl font-bold tracking-tight">
            {Math.round(safePct)}%
          </span>
          {centerLabel && (
            <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#DCEAF7]/85">
              {centerLabel}
            </span>
          )}
        </div>
      </div>

      {/* Twin Sub-Metric Boxes */}
      <div className="mt-5 grid grid-cols-2 gap-2.5">
        <div className="rounded-2xl border border-[#DCE8F6] bg-gradient-to-b from-[#F8FBFF] to-[#EEF5FD] p-3 text-center">
          <p className="text-[11px] font-medium text-[#38485D]">{leftLabel}</p>
          <p className="tabular-nums mt-0.5 font-display text-lg font-bold text-[#0B2545]">
            {leftValue}
          </p>
        </div>
        <div className="rounded-2xl border border-[#DCE8F6] bg-gradient-to-b from-[#F8FBFF] to-[#EEF5FD] p-3 text-center">
          <p className="text-[11px] font-medium text-[#38485D]">{rightLabel}</p>
          <p className="tabular-nums mt-0.5 font-display text-lg font-bold text-[#134074]">
            {rightValue}
          </p>
        </div>
      </div>

      {footerActionLabel && footerActionHref && (
        <Link
          href={footerActionHref}
          className="mt-4 inline-flex w-full items-center justify-center rounded-full bg-gradient-to-r from-[#0B2545] to-[#134074] px-4 py-2.5 text-xs font-semibold text-white shadow-[0_10px_20px_-10px_rgba(11,37,69,0.65)] transition hover:from-[#134074] hover:to-[#0E7490]"
        >
          {footerActionLabel}
        </Link>
      )}
    </Card>
  );
}
