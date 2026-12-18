'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  RefreshCw,
  ShieldAlert,
  UserCheck,
  Wrench,
  XCircle,
} from 'lucide-react';
import { IncidentTable, StatCard } from '../../../../components/dashboard/index.js';
import { Badge, Button, Card, DataStateView, SearchBar } from '../../../../components/ui/index.js';
import { AdminShell } from '../../../../features/admin/AdminShell.jsx';
import { useAdminAuth } from '../../../../features/admin/AdminAuthContext.jsx';
import { normalizeAdminIncident } from '../../../../features/admin/adminFormatters.js';
import { incidentService } from '../../../../features/incidents/incidentService.js';
import { userService } from '../../../../features/users/userService.js';
import { getUserErrorMessage } from '../../../../lib/apiError.js';
import {
  createInitialDataState,
  DATA_SOURCE,
  DATA_STATUS,
  toErrorState,
  toLoadingState,
} from '../../../../lib/dataState.js';

export default function AdminIncidentsPage() {
  const router = useRouter();
  const { isAuthenticated } = useAdminAuth();
  const [state, setState] = useState(() =>
    createInitialDataState({ incidents: [], localities: [], officers: [] })
  );

  const [search, setSearch] = useState('');
  const [localityFilter, setLocalityFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [officerFilter, setOfficerFilter] = useState('ALL');
  const [dateFilter, setDateFilter] = useState('');
  const [page, setPage] = useState(1);

  const loadIncidents = useCallback(async () => {
    setState((prev) => toLoadingState(prev));
    try {
      const [incRes, locRes, gtRes] = await Promise.all([
        incidentService.listIncidents({ limit: 100 }),
        userService.listLocalities(),
        userService.listUsers({ role: 'GROUND_TEAM' }),
      ]);
      const incidents = (incRes?.data?.incidents || []).map(normalizeAdminIncident);
      const localities = locRes?.data?.localities || [];
      const officers = gtRes?.data?.users || [];
      setState({
        status: DATA_STATUS.SUCCESS,
        source: DATA_SOURCE.LIVE,
        data: { incidents, localities, officers },
        error: null,
        lastUpdated: new Date().toISOString(),
      });
    } catch (err) {
      setState((prev) => toErrorState(prev, getUserErrorMessage(err)));
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      loadIncidents();
    }
  }, [isAuthenticated, loadIncidents]);

  const incidents = state.data?.incidents || [];
  const localities = state.data?.localities || [];
  const officers = state.data?.officers || [];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return incidents
      .filter((inc) => {
        if (localityFilter !== 'ALL' && String(inc.localityId) !== String(localityFilter)) {
          return false;
        }
        if (categoryFilter !== 'ALL' && inc.category !== categoryFilter) {
          return false;
        }
        if (priorityFilter !== 'ALL' && inc.priority !== priorityFilter) {
          return false;
        }
        if (statusFilter !== 'ALL' && inc.status !== statusFilter) {
          return false;
        }
        if (officerFilter !== 'ALL' && String(inc.assignedOfficerId ?? '') !== String(officerFilter)) {
          return false;
        }
        if (dateFilter && String(inc.createdAt || '').slice(0, 10) !== dateFilter) {
          return false;
        }
        if (!q) return true;
        return (
          String(inc.id).includes(q) ||
          inc.incidentCode.toLowerCase().includes(q) ||
          inc.categoryLabel.toLowerCase().includes(q) ||
          inc.address.toLowerCase().includes(q) ||
          inc.localityName.toLowerCase().includes(q) ||
          (inc.description || '').toLowerCase().includes(q)
        );
      })
      .map((inc) => ({
        ...inc,
        title: inc.categoryLabel,
        createdAt: inc.reportedAt,
      }));
  }, [
    categoryFilter,
    dateFilter,
    incidents,
    localityFilter,
    officerFilter,
    priorityFilter,
    search,
    statusFilter,
  ]);

  const pageSize = 8;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <AdminShell
      activeItemId="incidents"
      title="Platform Incident Management"
      breadcrumbs={[{ label: 'Incident Management' }]}
      headerRightSlot={
        <div className="flex items-center gap-2">
          <Badge variant="mint">All Localities • Live MySQL</Badge>
          <Button variant="secondary" size="sm" onClick={loadIncidents}>
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </Button>
        </div>
      }
    >
      <DataStateView status={state.status} error={state.error} onRetry={loadIncidents}>
        <section className="grid grid-cols-2 gap-4 md:grid-cols-4 xl:grid-cols-8">
          <StatCard label="Total" value={incidents.length} icon={AlertTriangle} />
          <StatCard label="New" value={incidents.filter((i) => i.status === 'SUBMITTED').length} icon={Clock} />
          <StatCard label="Review" value={incidents.filter((i) => i.status === 'UNDER_REVIEW').length} icon={ShieldAlert} />
          <StatCard label="Assigned" value={incidents.filter((i) => i.status === 'ASSIGNED').length} icon={UserCheck} />
          <StatCard label="In Progress" value={incidents.filter((i) => i.status === 'IN_PROGRESS').length} icon={Wrench} />
          <StatCard label="Verifying" value={incidents.filter((i) => i.status === 'AWAITING_VERIFICATION').length} icon={ClipboardCheck} />
          <StatCard label="Resolved" value={incidents.filter((i) => i.status === 'RESOLVED').length} icon={CheckCircle2} />
          <StatCard label="Rejected" value={incidents.filter((i) => i.status === 'REJECTED').length} icon={XCircle} />
        </section>

        <Card className="mt-6 p-4">
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-6">
            <SearchBar
              value={search}
              onChange={(val) => {
                setSearch(val);
                setPage(1);
              }}
              placeholder="Search Incident ID, locality, address, or description..."
              className="lg:col-span-2"
            />
            <select
              aria-label="Filter by locality"
              value={localityFilter}
              onChange={(e) => {
                setLocalityFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-xs text-[#0B1C30]"
            >
              <option value="ALL">All Localities</option>
              {localities.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-xs text-[#0B1C30]"
            >
              <option value="ALL">All Categories</option>
              <option value="WATER_LEAKAGE">Water Leakage</option>
              <option value="DAMAGED_PIPELINE">Damaged Pipeline</option>
              <option value="SUSPECTED_CONTAMINATION">Suspected Contamination</option>
              <option value="FLOODING">Flooding</option>
              <option value="OTHER">Other</option>
            </select>
            <select
              aria-label="Filter by priority"
              value={priorityFilter}
              onChange={(e) => {
                setPriorityFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-xs text-[#0B1C30]"
            >
              <option value="ALL">All Priorities</option>
              <option value="CRITICAL">CRITICAL</option>
              <option value="HIGH">HIGH</option>
              <option value="MEDIUM">MEDIUM</option>
              <option value="LOW">LOW</option>
            </select>
            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-xs text-[#0B1C30]"
            >
              <option value="ALL">All Statuses</option>
              <option value="SUBMITTED">SUBMITTED</option>
              <option value="UNDER_REVIEW">UNDER_REVIEW</option>
              <option value="ASSIGNED">ASSIGNED</option>
              <option value="IN_PROGRESS">IN_PROGRESS</option>
              <option value="AWAITING_VERIFICATION">AWAITING_VERIFICATION</option>
              <option value="RESOLVED">RESOLVED</option>
              <option value="REJECTED">REJECTED</option>
            </select>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[#B7C8E1]/60 pt-3 text-xs">
            <div className="flex flex-wrap items-center gap-3">
              <select
                aria-label="Filter by ground officer"
                value={officerFilter}
                onChange={(e) => {
                  setOfficerFilter(e.target.value);
                  setPage(1);
                }}
                className="rounded-xl border border-[#B7C8E1] bg-white px-3 py-1.5 text-xs text-[#0B1C30]"
              >
                <option value="ALL">All Ground Team Officers</option>
                {officers.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name}
                  </option>
                ))}
              </select>
              <input
                type="date"
                aria-label="Filter by date"
                value={dateFilter}
                onChange={(e) => {
                  setDateFilter(e.target.value);
                  setPage(1);
                }}
                className="rounded-xl border border-[#B7C8E1] bg-white px-3 py-1.5 text-xs text-[#0B1C30]"
              />
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setSearch('');
                setLocalityFilter('ALL');
                setCategoryFilter('ALL');
                setPriorityFilter('ALL');
                setStatusFilter('ALL');
                setOfficerFilter('ALL');
                setDateFilter('');
                setPage(1);
              }}
            >
              Reset Filters
            </Button>
          </div>
        </Card>

        <IncidentTable
          className="mt-6"
          incidents={paged}
          onRowClick={(row) => router.push(`/admin/incidents/${row.id}`)}
          currentPage={safePage}
          totalPages={totalPages}
          onPageChange={setPage}
        />
      </DataStateView>
    </AdminShell>
  );
}
