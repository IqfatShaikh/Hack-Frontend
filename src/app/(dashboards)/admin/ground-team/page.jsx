'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Eye, RefreshCw, Users, Wrench } from 'lucide-react';
import { StatCard } from '../../../../components/dashboard/index.js';
import {
  Badge,
  Button,
  Card,
  DataStateView,
  SearchBar,
  StatusBadge,
} from '../../../../components/ui/index.js';
import { AdminShell } from '../../../../features/admin/AdminShell.jsx';
import { useAdminAuth } from '../../../../features/admin/AdminAuthContext.jsx';
import { buildOfficerWorkloadList } from '../../../../features/admin/adminFormatters.js';
import { assignmentService } from '../../../../features/assignments/assignmentService.js';
import { userService } from '../../../../features/users/userService.js';
import { getUserErrorMessage } from '../../../../lib/apiError.js';
import {
  createInitialDataState,
  DATA_SOURCE,
  DATA_STATUS,
  toErrorState,
  toLoadingState,
} from '../../../../lib/dataState.js';

export default function AdminGroundTeamPage() {
  const { isAuthenticated } = useAdminAuth();
  const [state, setState] = useState(() =>
    createInitialDataState({ officers: [], localities: [] })
  );
  const [search, setSearch] = useState('');
  const [localityFilter, setLocalityFilter] = useState('ALL');
  const [availabilityFilter, setAvailabilityFilter] = useState('ALL');

  const loadRoster = useCallback(async () => {
    setState((prev) => toLoadingState(prev));
    try {
      const [gtRes, asgRes, locRes] = await Promise.all([
        userService.listUsers({ role: 'GROUND_TEAM' }),
        assignmentService.listAssignments({ limit: 150 }),
        userService.listLocalities(),
      ]);

      const rawMembers = gtRes?.data?.users || [];
      const rawAssignments = asgRes?.data?.assignments || [];
      const officers = buildOfficerWorkloadList(rawMembers, rawAssignments).map((o) => ({
        ...o,
        localityName: o.locality?.name || (o.localityId ? `Locality #${o.localityId}` : 'Unassigned'),
      }));

      setState({
        status: DATA_STATUS.SUCCESS,
        source: DATA_SOURCE.LIVE,
        data: {
          officers,
          localities: locRes?.data?.localities || [],
        },
        error: null,
        lastUpdated: new Date().toISOString(),
      });
    } catch (err) {
      setState((prev) => toErrorState(prev, getUserErrorMessage(err)));
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      loadRoster();
    }
  }, [isAuthenticated, loadRoster]);

  const officers = state.data?.officers || [];
  const localities = state.data?.localities || [];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return officers.filter((o) => {
      if (localityFilter !== 'ALL' && String(o.localityId ?? '') !== String(localityFilter)) {
        return false;
      }
      if (availabilityFilter !== 'ALL' && o.availability !== availabilityFilter) {
        return false;
      }
      if (!q) return true;
      return (
        o.employeeCode.toLowerCase().includes(q) ||
        o.name.toLowerCase().includes(q) ||
        (o.email || '').toLowerCase().includes(q) ||
        o.localityName.toLowerCase().includes(q)
      );
    });
  }, [availabilityFilter, localityFilter, officers, search]);

  return (
    <AdminShell
      activeItemId="ground-team"
      title="Ground Team Fleet & Workload"
      breadcrumbs={[{ label: 'Ground Team' }]}
      headerRightSlot={
        <div className="flex items-center gap-2">
          <Badge variant="mint">All Localities • Live Roster</Badge>
          <Button variant="secondary" size="sm" onClick={loadRoster}>
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </Button>
        </div>
      }
    >
      <DataStateView status={state.status} error={state.error} onRetry={loadRoster}>
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Total Ground Team" value={officers.length} icon={Users} />
          <StatCard
            label="Available Officers"
            value={officers.filter((o) => o.availability === 'AVAILABLE').length}
            icon={CheckCircle2}
          />
          <StatCard
            label="High Workload (Busy)"
            value={officers.filter((o) => o.availability === 'BUSY').length}
            icon={Wrench}
          />
          <StatCard
            label="Inactive Accounts"
            value={officers.filter((o) => o.availability === 'INACTIVE').length}
            icon={Users}
          />
        </section>

        <Card className="mt-6 p-4">
          <div className="grid gap-3 md:grid-cols-4">
            <SearchBar
              value={search}
              onChange={setSearch}
              placeholder="Search GT Code, officer name, email, or locality..."
              className="md:col-span-2"
            />
            <select
              value={localityFilter}
              onChange={(e) => setLocalityFilter(e.target.value)}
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
              value={availabilityFilter}
              onChange={(e) => setAvailabilityFilter(e.target.value)}
              className="rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-xs text-[#0B1C30]"
            >
              <option value="ALL">All Workload States</option>
              <option value="AVAILABLE">AVAILABLE</option>
              <option value="BUSY">BUSY</option>
              <option value="INACTIVE">INACTIVE</option>
            </select>
          </div>
        </Card>

        <section className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filtered.length === 0 ? (
            <Card className="p-8 text-center text-xs text-[#38485D] md:col-span-3">
              No Ground Team members match your filters.
            </Card>
          ) : (
            filtered.map((o) => (
              <Card key={o.id} className="p-5 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono font-bold text-[#134074]">{o.employeeCode}</span>
                    <h3 className="mt-0.5 text-sm font-bold text-[#0B1C30]">{o.name}</h3>
                    <p className="text-[11px] text-[#38485D]">{o.localityName}</p>
                  </div>
                  <StatusBadge
                    status={o.availability === 'AVAILABLE' ? 'AVAILABLE' : o.availability === 'BUSY' ? 'WARNING' : 'INACTIVE'}
                    label={o.availability}
                  />
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-[#DCEAF7] bg-[#F4F8FC] p-2.5 text-center">
                  <div>
                    <p className="text-[10px] text-[#38485D]">Active</p>
                    <p className="font-bold text-[#0B1C30]">{o.activeCount}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-[#38485D]">Completed</p>
                    <p className="font-bold text-[#134074]">{o.completedCount}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-[#38485D]">Workload</p>
                    <p className="font-bold text-[#0B1C30]">{o.workloadPercent}%</p>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap justify-between gap-2">
                  <Link href={`/admin/ground-team/${o.id}`}>
                    <Button variant="primary" size="sm">
                      <Eye className="h-3.5 w-3.5" />
                      Performance &amp; Tasks
                    </Button>
                  </Link>
                  <Link href={`/admin/users/${o.id}`}>
                    <Button variant="secondary" size="sm">
                      Edit User
                    </Button>
                  </Link>
                </div>
              </Card>
            ))
          )}
        </section>
      </DataStateView>
    </AdminShell>
  );
}
