import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import { cn } from '../../lib/cn.js';
import { Card } from '../ui/Card.jsx';
import { LoadingSkeleton } from '../ui/LoadingSkeleton.jsx';

const TONE_BADGE = {
  teal: 'bg-gradient-to-br from-[#0D9488] to-[#5B9BD5] text-white',
  navy: 'bg-gradient-to-br from-[#0B2545] to-[#134074] text-white',
  coral: 'bg-gradient-to-br from-[#F59E0B] to-[#EA580C] text-white',
  sky: 'bg-gradient-to-br from-[#5B9BD5] to-[#134074] text-white',
};

export function StatCard({
  label,
  value,
  subtitle,
  icon: Icon,
  trend,
  trendDirection = 'neutral',
  tone = 'teal',
  loading = false,
  className = '',
}) {
  if (loading) {
    return <LoadingSkeleton variant="card" className={className} />;
  }

  const trendStyle =
    trendDirection === 'up'
      ? 'bg-[#DCFCE7] text-[#14532D]'
      : trendDirection === 'down'
        ? 'bg-[#FEE2E2] text-[#7F1D1D]'
        : 'bg-[#EAF1FF] text-[#134074]';

  const TrendIcon =
    trendDirection === 'up'
      ? ArrowUpRight
      : trendDirection === 'down'
        ? ArrowDownRight
        : Minus;

  const badgeTone =
    trendDirection === 'down'
      ? TONE_BADGE.coral
      : TONE_BADGE[tone] || TONE_BADGE.teal;

  return (
    <Card
      className={cn(
        'p-5 transition-all duration-150 hover:-translate-y-0.5 hover:border-[#B7C8E1] hover:shadow-[0_14px_34px_-12px_rgba(19,64,116,0.18)]',
        className
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-[11px] font-bold uppercase tracking-wider text-[#38485D]">
            {label}
          </p>
          <div className="mt-1.5 flex flex-wrap items-baseline gap-2">
            <span className="tabular-nums font-display text-2xl font-bold tracking-tight text-[#0B2545] sm:text-[1.7rem]">
              {value}
            </span>
            {trend && (
              <span
                className={cn(
                  'inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-semibold',
                  trendStyle
                )}
              >
                <TrendIcon className="h-3 w-3" />
                {trend}
              </span>
            )}
          </div>
        </div>

        {Icon && (
          <span
            className={cn(
              'flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl shadow-sm',
              badgeTone
            )}
          >
            <Icon className="h-5 w-5" />
          </span>
        )}
      </div>

      {subtitle && (
        <p className="mt-3 rounded-xl bg-[#F4F8FC] px-3 py-1.5 text-[11px] font-medium text-[#38485D]">
          {subtitle}
        </p>
      )}
    </Card>
  );
}
