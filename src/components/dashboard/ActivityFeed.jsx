import { Clock } from 'lucide-react';
import { cn } from '../../lib/cn.js';
import { Card } from '../ui/Card.jsx';
import { LoadingSkeleton } from '../ui/LoadingSkeleton.jsx';
import { StatusBadge } from '../ui/StatusBadge.jsx';

export function ActivityFeed({
  title = 'Recent Activity',
  subtitle,
  items = [],
  loading = false,
  emptyMessage = 'No recent operational activity recorded.',
  className = '',
}) {
  if (loading) {
    return <LoadingSkeleton variant="table" rows={4} className={className} />;
  }

  return (
    <Card className={cn('p-5', className)}>
      <div className="mb-4">
        <h3 className="font-display text-base font-semibold text-[#0B2545]">{title}</h3>
        {subtitle && <p className="mt-0.5 text-xs text-[#38485D]">{subtitle}</p>}
      </div>

      {items.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[#B7C8E1] bg-[#F4F8FC] py-8 text-center text-xs text-[#38485D]">
          {emptyMessage}
        </div>
      ) : (
        <ul className="space-y-3">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex items-start justify-between gap-3 rounded-2xl border border-[#E2ECF7] bg-[#F4F8FC]/85 p-3.5 transition hover:border-[#B7C8E1] hover:bg-white"
            >
              <div className="flex min-w-0 items-start gap-3">
                <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-gradient-to-r from-[#0D9488] to-[#5B9BD5]" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#0B1C30]">{item.title}</p>
                  {item.description && (
                    <p className="mt-0.5 text-xs text-[#38485D]">{item.description}</p>
                  )}
                  {item.timestamp && (
                    <p className="tabular-nums mt-1 inline-flex items-center gap-1 font-mono text-[11px] text-[#134074]">
                      <Clock className="h-3 w-3" />
                      {item.timestamp}
                    </p>
                  )}
                </div>
              </div>

              {item.status && <StatusBadge status={item.status} className="shrink-0" />}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
