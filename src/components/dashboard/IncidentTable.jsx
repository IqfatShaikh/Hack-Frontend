'use client';

import { cn } from '../../lib/cn.js';
import { Card } from '../ui/Card.jsx';
import { LoadingSkeleton } from '../ui/LoadingSkeleton.jsx';
import { Pagination } from '../ui/Pagination.jsx';
import { SearchBar } from '../ui/SearchBar.jsx';
import { StatusBadge } from '../ui/StatusBadge.jsx';

export function IncidentTable({
  title = 'Water Incidents',
  incidents = [],
  loading = false,
  searchValue,
  onSearchChange,
  page,
  totalPages,
  totalItems,
  onPageChange,
  onRowClick,
  showAssignee = false,
  actionLabel = 'Details',
  emptyMessage = 'No matching incidents found.',
  className = '',
}) {
  if (loading) {
    return <LoadingSkeleton variant="table" rows={5} className={className} />;
  }

  return (
    <Card className={cn('p-5', className)}>
      <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h3 className="font-display text-base font-semibold text-[#0B2545]">{title}</h3>
          <p className="text-xs text-[#38485D]">
            Responsive incident log with priority and workflow status badges
          </p>
        </div>

        {onSearchChange && (
          <SearchBar
            value={searchValue || ''}
            onChange={onSearchChange}
            placeholder="Filter by ID, locality, or address..."
            className="w-full sm:w-64"
          />
        )}
      </div>

      {incidents.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[#B7C8E1] bg-[#F4F8FC] py-10 text-center text-xs text-[#38485D]">
          {emptyMessage}
        </div>
      ) : (
        <>
          {/* Desktop / Tablet Table */}
          <div className="hidden overflow-x-auto rounded-2xl border border-[#E2ECF7] md:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="border-b border-[#E2ECF7] bg-[#F4F8FC]">
                <tr className="text-[11px] font-bold uppercase tracking-wider text-[#0B2545]">
                  <th className="px-3.5 py-2.5">ID</th>
                  <th className="px-3.5 py-2.5">Category</th>
                  <th className="px-3.5 py-2.5">Locality &amp; Address</th>
                  <th className="px-3.5 py-2.5">Priority</th>
                  <th className="px-3.5 py-2.5">Status</th>
                  {showAssignee && <th className="px-3.5 py-2.5">Assigned Officer</th>}
                  <th className="px-3.5 py-2.5">Reported</th>
                  {showAssignee && <th className="px-3.5 py-2.5 text-right">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#B7C8E1]/60 bg-white">
                {incidents.map((inc) => (
                  <tr
                    key={inc.id}
                    onClick={() => onRowClick?.(inc)}
                    className={cn(
                      'transition-colors hover:bg-[#F4F8FC]',
                      onRowClick && 'cursor-pointer'
                    )}
                  >
                    <td className="tabular-nums px-3.5 py-3 font-mono text-xs font-bold text-[#134074]">
                      #{inc.id}
                    </td>
                    <td className="px-3.5 py-3 font-medium text-[#0B1C30]">
                      {String(inc.category || '').replace(/_/g, ' ')}
                    </td>
                    <td className="px-3.5 py-3">
                      <span className="block font-medium text-[#0B1C30]">{inc.localityName}</span>
                      <span className="block text-xs text-[#38485D]">{inc.address}</span>
                    </td>
                    <td className="px-3.5 py-3">
                      <StatusBadge status={inc.priority} />
                    </td>
                    <td className="px-3.5 py-3">
                      <StatusBadge status={inc.status} />
                    </td>
                    {showAssignee && (
                      <td className="px-3.5 py-3 text-xs font-medium text-[#0B1C30]">
                        {inc.assignedOfficerName || 'Unassigned'}
                      </td>
                    )}
                    <td className="tabular-nums px-3.5 py-3 font-mono text-xs text-[#38485D]">
                      {inc.createdAt}
                    </td>
                    {showAssignee && (
                      <td className="px-3.5 py-3 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onRowClick?.(inc);
                          }}
                          className="rounded-lg border border-[#B7C8E1] bg-white px-2.5 py-1 text-xs font-semibold text-[#0B2545] transition hover:bg-[#EAF1FF]"
                        >
                          {actionLabel}
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Stacked Cards */}
          <div className="space-y-3 md:hidden">
            {incidents.map((inc) => (
              <div
                key={inc.id}
                onClick={() => onRowClick?.(inc)}
                className={cn(
                  'rounded-lg border border-[#B7C8E1] bg-[#F4F8FC] p-3.5',
                  onRowClick && 'cursor-pointer active:bg-[#EAF1FF]'
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="tabular-nums font-mono text-xs font-bold text-[#134074]">
                    #{inc.id}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <StatusBadge status={inc.priority} />
                    <StatusBadge status={inc.status} />
                  </div>
                </div>
                <p className="mt-1.5 text-sm font-semibold text-[#0B1C30]">
                  {String(inc.category || '').replace(/_/g, ' ')}
                </p>
                <p className="mt-0.5 text-xs text-[#38485D]">
                  {inc.localityName} — {inc.address}
                </p>
                <p className="tabular-nums mt-1.5 font-mono text-[11px] text-[#134074]">
                  {inc.createdAt}
                </p>
              </div>
            ))}
          </div>
        </>
      )}

      {onPageChange && (
        <Pagination
          page={page || 1}
          totalPages={totalPages || 1}
          totalItems={totalItems}
          onPageChange={onPageChange}
          className="mt-4 border-t border-[#B7C8E1]/60 pt-4"
        />
      )}
    </Card>
  );
}
