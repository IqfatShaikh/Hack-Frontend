'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { PlusCircle } from 'lucide-react';
import { IncidentTable } from '../../../components/dashboard/index.js';
import { Button, Card, DataStateView, SearchBar } from '../../../components/ui/index.js';
import { useCitizenAuth } from '../../../features/citizen/CitizenAuthContext.jsx';
import { normalizeCitizenIncident } from '../../../features/citizen/citizenFormatters.js';
import { CitizenShell } from '../../../features/citizen/CitizenShell.jsx';
import { incidentService } from '../../../features/incidents/incidentService.js';
import {
  createInitialDataState,
  DATA_SOURCE,
  DATA_STATUS,
  toErrorState,
  toLoadingState,
  toSuccessState,
} from '../../../lib/dataState.js';

function MyComplaintsContent() {
  const router = useRouter();
  const { isAuthenticated } = useCitizenAuth();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);
  const [state, setState] = useState(() =>
    createInitialDataState({ data: [], source: DATA_SOURCE.LIVE_API })
  );

  const loadComplaints = useCallback(async () => {
    if (!isAuthenticated) return;
    setState((prev) => toLoadingState(prev));
    try {
      const res = await incidentService.listIncidents({
        ...(categoryFilter !== 'ALL' ? { category: categoryFilter } : {}),
        ...(statusFilter !== 'ALL' ? { status: statusFilter } : {}),
        ...(search.trim() ? { search: search.trim() } : {}),
      });
      const list = (res?.data?.incidents || []).map(normalizeCitizenIncident);
      setState(toSuccessState(list, { source: DATA_SOURCE.LIVE_API }));
    } catch (err) {
      setState((prev) => toErrorState(err, prev));
    }
  }, [categoryFilter, isAuthenticated, search, statusFilter]);

  useEffect(() => {
    loadComplaints();
  }, [loadComplaints]);

  const filtered = useMemo(() => {
    const items = Array.isArray(state.data) ? state.data : [];
    const q = search.trim().toLowerCase();
    return items.filter((c) => {
      if (dateFrom && c.createdAt < dateFrom) return false;
      if (dateTo && c.createdAt > dateTo) return false;
      if (!q) return true;
      return (
        String(c.id).includes(q) ||
        String(c.address || '').toLowerCase().includes(q) ||
        String(c.description || '').toLowerCase().includes(q) ||
        String(c.category || '').toLowerCase().includes(q)
      );
    });
  }, [dateFrom, dateTo, search, state.data]);

  const pageSize = 5;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const viewStatus =
    state.status === DATA_STATUS.IDLE
      ? DATA_STATUS.LOADING
      : state.status === DATA_STATUS.EMPTY
        ? DATA_STATUS.SUCCESS
        : state.status;

  return (
    <>
      <Card className="p-4">
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-5">
          <SearchBar
            value={search}
            onChange={(val) => {
              setSearch(val);
              setPage(1);
            }}
            placeholder="Search ID, address, or description..."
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
            <option value="SUSPECTED_CONTAMINATION">Suspected Contamination</option>
            <option value="FLOODING">Flooding</option>
            <option value="OTHER">Other</option>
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
          </select>

          <div className="flex items-center gap-1.5">
            <input
              type="date"
              aria-label="From date"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border border-[#B7C8E1] bg-white px-2.5 py-2 text-xs text-[#0B1C30]"
            />
            <input
              type="date"
              aria-label="To date"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border border-[#B7C8E1] bg-white px-2.5 py-2 text-xs text-[#0B1C30]"
            />
          </div>
        </div>
      </Card>

      <DataStateView
        status={viewStatus}
        error={state.error}
        loadingVariant="table"
        loadingRows={5}
        onRetry={loadComplaints}
      >
        <IncidentTable
          title="Submitted Water Complaints (Click row for full details)"
          incidents={paged}
          page={safePage}
          totalPages={totalPages}
          totalItems={filtered.length}
          onPageChange={setPage}
          onRowClick={(inc) => router.push(`/citizen/my-complaints/${inc.id}`)}
          emptyMessage="No complaints submitted under your account match the selected filters."
        />
      </DataStateView>
    </>
  );
}

export default function MyComplaintsPage() {
  return (
    <CitizenShell
      activeItemId="my-complaints"
      title="My Complaints"
      breadcrumbs={[{ label: 'My Complaints' }]}
      headerRightSlot={
        <Link href="/citizen/report-issue">
          <Button variant="primary" size="sm">
            <PlusCircle className="h-4 w-4" />
            New Report
          </Button>
        </Link>
      }
    >
      <MyComplaintsContent />
    </CitizenShell>
  );
}
