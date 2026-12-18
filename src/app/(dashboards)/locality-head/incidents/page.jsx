'use client';

import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { RefreshCw } from 'lucide-react';
import { IncidentTable } from '../../../../components/dashboard/index.js';
import {
  Badge,
  Button,
  Card,
  DataStateView,
  LoadingSkeleton,
  SearchBar,
} from '../../../../components/ui/index.js';
import { incidentService } from '../../../../features/incidents/incidentService.js';
import { useLocalityHeadAuth } from '../../../../features/locality-head/LocalityHeadAuthContext.jsx';
import { LocalityHeadShell } from '../../../../features/locality-head/LocalityHeadShell.jsx';
import {
  LOCALITY_INCIDENT_PRIORITY_RANK,
  normalizeLocalityIncident,
} from '../../../../features/locality-head/localityHeadFormatters.js';
import {
  createInitialDataState,
  DATA_SOURCE,
  DATA_STATUS,
  toErrorState,
  toLoadingState,
} from '../../../../lib/dataState.js';

function IncidentManagementInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialStatus = searchParams.get('status') || 'ALL';
  const { localityName } = useLocalityHeadAuth();

  const [state, setState] = useState(() =>
    createInitialDataState({ source: DATA_SOURCE.LIVE_API })
  );
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState(initialStatus);
  const [dateFilter, setDateFilter] = useState('');
  const [sortBy, setSortBy] = useState('LATEST');
  const [page, setPage] = useState(1);

  const loadIncidents = useCallback(async () => {
    setState((prev) => (prev.data ? prev : toLoadingState(prev)));
    try {
      const res = await incidentService.listIncidents({ limit: 100 });
      const raw = res?.data?.incidents || [];
      const normalized = raw.map(normalizeLocalityIncident).filter(Boolean);
      setState({
        status: DATA_STATUS.SUCCESS,
        source: DATA_SOURCE.LIVE_API,
        error: null,
        data: normalized,
        lastUpdatedAt: new Date().toISOString(),
      });
    } catch (err) {
      setState((prev) => toErrorState(err, prev));
    }
  }, []);

  useEffect(() => {
    loadIncidents();
  }, [loadIncidents]);

  const incidents = useMemo(() => state.data || [], [state.data]);

  const verificationCount = useMemo(
    () => incidents.filter((i) => i.status === 'AWAITING_VERIFICATION').length,
    [incidents]
  );

  const filteredAndSorted = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = incidents.filter((inc) => {
      if (categoryFilter !== 'ALL' && inc.category !== categoryFilter && inc.backendCategory !== categoryFilter) {
        return false;
      }
      if (priorityFilter !== 'ALL' && inc.priority !== priorityFilter) {
        return false;
      }
      if (statusFilter !== 'ALL' && inc.status !== statusFilter) {
        return false;
      }
      if (dateFilter && inc.reportedAt !== dateFilter) {
        return false;
      }
      if (!q) {
        return true;
      }
      return (
        String(inc.id).includes(q) ||
        inc.incidentCode.toLowerCase().includes(q) ||
        inc.address.toLowerCase().includes(q) ||
        inc.description.toLowerCase().includes(q) ||
        inc.categoryLabel.toLowerCase().includes(q) ||
        inc.assignedOfficerName.toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'OLDEST') {
        return a.reportedAt.localeCompare(b.reportedAt) || a.id - b.id;
      }
      if (sortBy === 'PRIORITY') {
        return (
          (LOCALITY_INCIDENT_PRIORITY_RANK[b.priority] || 0) -
          (LOCALITY_INCIDENT_PRIORITY_RANK[a.priority] || 0)
        );
      }
      return b.reportedAt.localeCompare(a.reportedAt) || b.id - a.id;
    });
  }, [categoryFilter, dateFilter, incidents, priorityFilter, search, sortBy, statusFilter]);

  const pageSize = 8;
  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedRows = filteredAndSorted
    .slice((safePage - 1) * pageSize, safePage * pageSize)
    .map((inc) => ({
      ...inc,
      createdAt: inc.reportedAt,
    }));

  return (
    <DataStateView status={state.status} error={state.error} onRetry={loadIncidents}>
      <Card className="p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="mint">{localityName}</Badge>
            {verificationCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('AWAITING_VERIFICATION');
                  setPage(1);
                }}
                className="rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-[11px] font-bold text-amber-900 hover:bg-amber-100"
              >
                {verificationCount} Awaiting Verification →
              </button>
            )}
          </div>
          <Button variant="outline" size="sm" onClick={loadIncidents}>
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh Incidents
          </Button>
        </div>

        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-6">
          <SearchBar
            value={search}
            onChange={(val) => {
              setSearch(val);
              setPage(1);
            }}
            placeholder="Search Incident ID, officer, or address..."
            className="lg:col-span-2"
          />

          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-xs font-medium text-[#0B1C30] focus:border-[#0B2545] focus:outline-none"
          >
            <option value="ALL">All Categories</option>
            <option value="WATER_LEAKAGE">Water Leakage</option>
            <option value="DAMAGED_PIPELINE">Damaged Pipeline</option>
            <option value="SUSPECTED_CONTAMINATION">Water Contamination</option>
            <option value="FLOODING">Overflow / Flooding</option>
            <option value="LOW_PRESSURE">Low Pressure</option>
            <option value="NO_WATER_SUPPLY">No Water Supply</option>
            <option value="OTHER">Other</option>
          </select>

          <select
            aria-label="Filter by priority"
            value={priorityFilter}
            onChange={(e) => {
              setPriorityFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-xs font-medium text-[#0B1C30] focus:border-[#0B2545] focus:outline-none"
          >
            <option value="ALL">All Priorities</option>
            <option value="CRITICAL">Critical</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-xs font-medium text-[#0B1C30] focus:border-[#0B2545] focus:outline-none"
          >
            <option value="ALL">All Statuses</option>
            <option value="SUBMITTED">Submitted</option>
            <option value="UNDER_REVIEW">Under Review</option>
            <option value="ASSIGNED">Assigned</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="AWAITING_VERIFICATION">Awaiting Verification</option>
            <option value="RESOLVED">Resolved</option>
            <option value="CLOSED">Closed</option>
            <option value="REJECTED">Rejected</option>
            <option value="DUPLICATE">Duplicate</option>
          </select>

          <select
            aria-label="Sort incidents"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-xs font-medium text-[#0B1C30] focus:border-[#0B2545] focus:outline-none"
          >
            <option value="LATEST">Sort: Latest First</option>
            <option value="OLDEST">Sort: Oldest First</option>
            <option value="PRIORITY">Sort: Highest Priority</option>
          </select>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#B7C8E1]/60 pt-3 text-xs">
          <div className="flex items-center gap-2">
            <label htmlFor="lh-inc-date" className="font-semibold text-[#0B1C30]/75">
              Reported Date:
            </label>
            <input
              id="lh-inc-date"
              type="date"
              value={dateFilter}
              onChange={(e) => {
                setDateFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-[#B7C8E1] bg-white px-2.5 py-1 text-xs text-[#0B1C30]"
            />
          </div>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setSearch('');
              setCategoryFilter('ALL');
              setPriorityFilter('ALL');
              setStatusFilter('ALL');
              setDateFilter('');
              setSortBy('LATEST');
              setPage(1);
            }}
          >
            Reset Filters
          </Button>
        </div>
      </Card>

      <IncidentTable
        title={`Locality Incidents (${filteredAndSorted.length})`}
        incidents={pagedRows}
        showAssignee
        actionLabel="Manage"
        page={safePage}
        totalPages={totalPages}
        totalItems={filteredAndSorted.length}
        onPageChange={setPage}
        onRowClick={(inc) => router.push(`/locality-head/incidents/${inc.id}`)}
      />
    </DataStateView>
  );
}

export default function LocalityHeadIncidentsPage() {
  const { localityName } = useLocalityHeadAuth();

  return (
    <LocalityHeadShell
      activeItemId="incidents"
      title="Incident Management"
      breadcrumbs={[{ label: 'Incident Management' }]}
      headerRightSlot={<Badge variant="mint">{localityName}</Badge>}
    >
      <Suspense fallback={<LoadingSkeleton variant="table" rows={5} />}>
        <IncidentManagementInner />
      </Suspense>
    </LocalityHeadShell>
  );
}
