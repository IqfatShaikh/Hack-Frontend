import { cn } from '../../lib/cn.js';

const STATUS_STYLE_MAP = {
  // Stitch Success (#DCFCE7 / #14532D)
  ONLINE: 'bg-[#DCFCE7] text-[#14532D] border-[#16A34A]/35',
  AVAILABLE: 'bg-[#DCFCE7] text-[#14532D] border-[#16A34A]/35',
  RESOLVED: 'bg-[#DCFCE7] text-[#14532D] border-[#16A34A]/35',
  DELIVERED: 'bg-[#DCFCE7] text-[#14532D] border-[#16A34A]/35',
  COMPLETED: 'bg-[#DCFCE7] text-[#14532D] border-[#16A34A]/35',
  ACCEPTED: 'bg-[#DCFCE7] text-[#14532D] border-[#16A34A]/35',
  ACTIVE: 'bg-[#DCFCE7] text-[#14532D] border-[#16A34A]/35',
  LOW: 'bg-[#DCFCE7] text-[#14532D] border-[#16A34A]/35',

  // Stitch Info / Active Workflow (#EBF1FF / #134074)
  SUBMITTED: 'bg-[#EBF1FF] text-[#134074] border-[#5B9BD5]/45',
  UNDER_REVIEW: 'bg-[#EBF1FF] text-[#134074] border-[#5B9BD5]/45',
  ASSIGNED: 'bg-[#D5E3FF] text-[#0B2545] border-[#B7C8E1]',
  APPROVED: 'bg-[#D5E3FF] text-[#0B2545] border-[#B7C8E1]',
  DISPATCHED: 'bg-[#CFE5FF] text-[#001D33] border-[#5B9BD5]/50',
  ACKNOWLEDGED: 'bg-[#EBF1FF] text-[#134074] border-[#5B9BD5]/45',
  REVIEWED: 'bg-[#D5E3FF] text-[#0B2545] border-[#B7C8E1]',

  // Stitch Warning / In Progress / Pending (#FEF3C7 / #78350F)
  PENDING: 'bg-[#FEF3C7] text-[#78350F] border-[#F59E0B]/40',
  PENDING_REVIEW: 'bg-[#FEF3C7] text-[#78350F] border-[#F59E0B]/40',
  IN_PROGRESS: 'bg-[#FEF3C7] text-[#78350F] border-[#F59E0B]/40',
  AWAITING_VERIFICATION: 'bg-[#FEF3C7] text-[#78350F] border-[#F59E0B]/40',
  MAINTENANCE: 'bg-[#FEF3C7] text-[#78350F] border-[#F59E0B]/40',
  WARNING: 'bg-[#FEF3C7] text-[#78350F] border-[#F59E0B]/40',
  MEDIUM: 'bg-[#FEF3C7] text-[#78350F] border-[#F59E0B]/40',
  HIGH: 'bg-[#FEF3C7] text-[#78350F] border-[#F59E0B]/60',

  // Stitch Critical (#FEE2E2 / #7F1D1D)
  CRITICAL: 'bg-[#FEE2E2] text-[#7F1D1D] border-[#DC2626]/35',
  URGENT: 'bg-[#FEE2E2] text-[#7F1D1D] border-[#DC2626]/35',
  OFFLINE: 'bg-[#FEE2E2] text-[#7F1D1D] border-[#DC2626]/35',
  REJECTED: 'bg-[#FEE2E2] text-[#7F1D1D] border-[#DC2626]/35',

  // Stitch Neutral
  CANCELLED: 'bg-[#EAF1FF] text-[#38485D] border-[#B7C8E1]',
  INACTIVE: 'bg-[#EAF1FF] text-[#38485D] border-[#B7C8E1]',
  CLOSED: 'bg-[#EAF1FF] text-[#38485D] border-[#B7C8E1]',
  DUPLICATE: 'bg-[#EAF1FF] text-[#38485D] border-[#B7C8E1]',
  NOT_SUBMITTED: 'bg-[#EAF1FF] text-[#38485D] border-[#B7C8E1]',
};

export function StatusBadge({ status, label, className = '' }) {
  const normalized = String(status || 'UNKNOWN').toUpperCase();
  const display = label || normalized.replace(/_/g, ' ');
  const style =
    STATUS_STYLE_MAP[normalized] || 'bg-[#EAF1FF] text-[#0B1C30] border-[#B7C8E1]';

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide',
        style,
        className
      )}
    >
      {display}
    </span>
  );
}
