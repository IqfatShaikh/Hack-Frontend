'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, CheckCircle2, RefreshCw, Users } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  DataStateView,
  SearchBar,
  StatusBadge,
} from '../../../../components/ui/index.js';
import { assignmentService } from '../../../../features/assignments/assignmentService.js';
import { useLocalityHeadAuth } from '../../../../features/locality-head/LocalityHeadAuthContext.jsx';
import { LocalityHeadShell } from '../../../../features/locality-head/LocalityHeadShell.jsx';
import { buildOfficerWorkloadList } from '../../../../features/locality-head/localityHeadFormatters.js';
import { userService } from '../../../../features/users/userService.js';
import {
  createInitialDataState,
  DATA_SOURCE,
  DATA_STATUS,
  toErrorState,
  toLoadingState,
} from '../../../../lib/dataState.js';

const AVAILABILITY_FILTERS = [
  { value: 'ALL', label: 'All Officers' },
  { value: 'AVAILABLE', label: 'Available' },
  { value: 'BUSY', label: 'Busy' },
  { value: 'INACTIVE', label: 'Inactive' },
];

function GroundTeamRosterContent() {
  const { localityId, localityName } = useLocalityHeadAuth();
  const [state, setState] = useState(() =>
    createInitialDataState({ source: DATA_SOURCE.LIVE_API })
  );
  const [availabilityFilter, setAvailabilityFilter] = useState('ALL');
  const [search, setSearch] = useState('');

  const loadRoster = useCallback(async () => {
    setState((prev) => (prev.data ? prev : toLoadingState(prev)));
    try {
      const [membersRes, assignmentsRes] = await Promise.all([
        localityId
          ? userService.getLocalityMembers(localityId)
          : userService.listUsers({ role: 'GROUND_TEAM' }),
        assignmentService.listAssignments(),
      ]);

      const roster = buildOfficerWorkloadList(
        membersRes?.data?.users || [],
        assignmentsRes?.data?.assignments || []
      );

      setState({
        status: DATA_STATUS.SUCCESS,
        source: DATA_SOURCE.LIVE_API,
        error: null,
        data: roster,
        lastUpdatedAt: new Date().toISOString(),
      });
    } catch (err) {
      setState((prev) => toErrorState(err, prev));
    }
  }, [localityId]);

  useEffect(() => {
    loadRoster();
  }, [loadRoster]);

  const officers = useMemo(() => state.data || [], [state.data]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return officers.filter((officer) => {
      if (availabilityFilter !== 'ALL' && officer.availability !== availabilityFilter) {
        return false;
      }
      if (!q) {
        return true;
      }
      return (
        officer.name.toLowerCase().includes(q) ||
        officer.employeeCode.toLowerCase().includes(q) ||
        String(officer.email || '').toLowerCase().includes(q) ||
        String(officer.phone || '').toLowerCase().includes(q)
      );
    });
  }, [availabilityFilter, officers, search]);

  return (
    <DataStateView status={state.status} error={state.error} onRetry={loadRoster}>
      <Card className="p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="Search officer name, code (GT-4), email, or phone..."
            className="w-full sm:max-w-md"
          />

          <div className="flex flex-wrap items-center gap-2">
            {AVAILABILITY_FILTERS.map((f) => {
              const active = availabilityFilter === f.value;
              return (
                <button
                  key={f.value}
                  type="button"
                  onClick={() => setAvailabilityFilter(f.value)}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'border-[#0B2545] bg-[#0B2545] text-white'
                      : 'border-[#B7C8E1] bg-white text-[#0B1C30] hover:bg-[#EAF1FF]'
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
            <Button variant="outline" size="sm" onClick={loadRoster}>
              <RefreshCw className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </Card>

      {filtered.length === 0 ? (
        <Card className="p-8 text-center">
          <Users className="mx-auto h-8 w-8 text-[#134074]/50" />
          <p className="mt-2 text-sm font-semibold text-[#0B1C30]">
            {officers.length === 0
              ? `No Ground Team officers assigned to ${localityName}`
              : 'No Ground Team officers match your filter'}
          </p>
        </Card>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {filtered.map((officer) => (
            <Card key={officer.id} className="flex flex-col justify-between p-5">
              <div>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#0B2545] text-sm font-bold text-[#5B9BD5]">
                      {officer.name
                        .split(' ')
                        .map((part) => part[0])
                        .join('')
                        .slice(0, 2)
                        .toUpperCase()}
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-[#0B1C30]">
                        {officer.name}
                      </h3>
                      <p className="font-mono text-xs font-semibold text-[#134074]">
                        {officer.employeeCode} • {officer.phone || officer.email}
                      </p>
                    </div>
                  </div>

                  <StatusBadge
                    status={
                      officer.availability === 'AVAILABLE'
                        ? 'AVAILABLE'
                        : officer.availability === 'BUSY'
                          ? 'WARNING'
                          : 'INACTIVE'
                    }
                    label={officer.availability}
                  />
                </div>

                {officer.isOverloaded && (
                  <div className="mt-3 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    High active task load — consider balancing new assignments
                  </div>
                )}

                <div className="mt-4 grid grid-cols-3 gap-3 rounded-xl border border-[#B7C8E1] bg-[#EAF1FF] p-3 text-center text-xs">
                  <div>
                    <p className="text-[11px] text-[#0B1C30]/65">Active Tasks</p>
                    <p className="mt-0.5 text-base font-bold text-[#0B1C30]">
                      {officer.activeCount}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#0B1C30]/65">Completed</p>
                    <p className="mt-0.5 text-base font-bold text-[#134074]">
                      {officer.completedCount}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#0B1C30]/65">Pending Verify</p>
                    <p className="mt-0.5 text-base font-bold text-[#0B1C30]">
                      {officer.pendingVerificationCount}
                    </p>
                  </div>
                </div>

                <div className="mt-3">
                  <div className="mb-1 flex items-center justify-between text-[11px] text-[#0B1C30]/75">
                    <span>Computed Field Workload</span>
                    <span className="font-semibold">{officer.workloadPercent}%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-[#DCEAF7]">
                    <div
                      className="h-full rounded-full bg-[#0B2545]"
                      style={{ width: `${officer.workloadPercent}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#B7C8E1]/60 pt-3">
                <span className="inline-flex items-center gap-1.5 text-[11px] text-[#0B1C30]/65">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#134074]" />
                  {officer.locality?.name || localityName}
                </span>

                <Link href={`/locality-head/ground-team/${officer.id}`}>
                  <Button variant="primary" size="sm">
                    View Officer Details
                  </Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </DataStateView>
  );
}

export default function LocalityHeadGroundTeamPage() {
  const { localityName } = useLocalityHeadAuth();

  return (
    <LocalityHeadShell
      activeItemId="ground-team"
      title="Ground Team Management"
      breadcrumbs={[{ label: 'Ground Team' }]}
      headerRightSlot={<Badge variant="mint">{localityName}</Badge>}
    >
      <GroundTeamRosterContent />
    </LocalityHeadShell>
  );
}
