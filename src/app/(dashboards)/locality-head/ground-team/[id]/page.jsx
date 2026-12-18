'use client';

import { use, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ClipboardList,
  Mail,
  MapPin,
  Phone,
  ShieldAlert,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  DataStateView,
  StatusBadge,
} from '../../../../../components/ui/index.js';
import { assignmentService } from '../../../../../features/assignments/assignmentService.js';
import { useLocalityHeadAuth } from '../../../../../features/locality-head/LocalityHeadAuthContext.jsx';
import { LocalityHeadShell } from '../../../../../features/locality-head/LocalityHeadShell.jsx';
import {
  buildOfficerWorkloadList,
  formatDateShort,
} from '../../../../../features/locality-head/localityHeadFormatters.js';
import { userService } from '../../../../../features/users/userService.js';
import {
  createInitialDataState,
  DATA_SOURCE,
  DATA_STATUS,
  toErrorState,
  toLoadingState,
} from '../../../../../lib/dataState.js';

function OfficerDetailContent({ rawId }) {
  const { localityName } = useLocalityHeadAuth();
  const numericId = Number(String(rawId).replace(/^gt-/i, ''));
  const [state, setState] = useState(() =>
    createInitialDataState({ source: DATA_SOURCE.LIVE_API })
  );

  const loadOfficer = useCallback(async () => {
    if (!Number.isInteger(numericId) || numericId <= 0) {
      setState({
        status: DATA_STATUS.EMPTY,
        source: DATA_SOURCE.LIVE_API,
        data: null,
        error: null,
        lastUpdatedAt: new Date().toISOString(),
      });
      return;
    }

    setState((prev) => toLoadingState(prev));
    try {
      const [userRes, assignmentsRes] = await Promise.all([
        userService.getUserById(numericId),
        assignmentService.listAssignments({ groundTeamId: numericId }),
      ]);

      const rawUser = userRes?.data?.user;
      const assignments = assignmentsRes?.data?.assignments || [];
      const [officerSummary] = buildOfficerWorkloadList(
        rawUser ? [rawUser] : [],
        assignments
      );

      setState({
        status: officerSummary ? DATA_STATUS.SUCCESS : DATA_STATUS.EMPTY,
        source: DATA_SOURCE.LIVE_API,
        error: null,
        data: officerSummary || null,
        lastUpdatedAt: new Date().toISOString(),
      });
    } catch (err) {
      setState((prev) => toErrorState(err, prev));
    }
  }, [numericId]);

  useEffect(() => {
    loadOfficer();
  }, [loadOfficer]);

  const officer = state.data;

  if (state.status === DATA_STATUS.ERROR || state.status === DATA_STATUS.UNAUTHORIZED) {
    return (
      <Card className="p-8 text-center">
        <ShieldAlert className="mx-auto h-8 w-8 text-amber-600" />
        <h2 className="mt-3 text-base font-bold text-[#0B1C30]">
          Officer #{rawId} could not be accessed
        </h2>
        <p className="mt-1 text-xs text-[#0B1C30]/70">
          {state.error?.message || 'Officer does not exist or belongs to another locality.'}
        </p>
        <div className="mt-4 flex justify-center gap-2">
          <Button variant="outline" size="sm" onClick={loadOfficer}>
            Retry
          </Button>
          <Link href="/locality-head/ground-team">
            <Button variant="primary" size="sm">
              Back to Ground Team
            </Button>
          </Link>
        </div>
      </Card>
    );
  }

  return (
    <DataStateView
      status={state.status}
      error={state.error}
      onRetry={loadOfficer}
      emptyTitle={`Ground Team officer #${rawId} not found`}
    >
      {officer && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left Profile & Workload Performance */}
          <div className="space-y-6 lg:col-span-5">
            <Card className="p-6">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#0B2545] text-base font-bold text-[#5B9BD5]">
                    {officer.name
                      .split(' ')
                      .map((part) => part[0])
                      .join('')
                      .slice(0, 2)
                      .toUpperCase()}
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-[#0B1C30]">{officer.name}</h2>
                    <p className="text-xs font-medium text-[#134074]">
                      {officer.employeeCode} • {officer.role}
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

              <div className="mt-5 space-y-2.5 border-t border-[#B7C8E1] pt-4 text-xs">
                <div className="flex items-center gap-2.5 text-[#0B1C30]">
                  <Mail className="h-4 w-4 text-[#134074]" />
                  <span>{officer.email}</span>
                </div>
                <div className="flex items-center gap-2.5 text-[#0B1C30]">
                  <Phone className="h-4 w-4 text-[#134074]" />
                  <span>{officer.phone || 'No phone on file'}</span>
                </div>
                <div className="flex items-center gap-2.5 text-[#0B1C30]">
                  <MapPin className="h-4 w-4 text-[#134074]" />
                  <span>{officer.locality?.name || localityName}</span>
                </div>
                {officer.createdAt && (
                  <p className="text-[11px] text-[#0B1C30]/60">
                    Joined: {formatDateShort(officer.createdAt)}
                  </p>
                )}
              </div>
            </Card>

            <Card className="p-6">
              <h3 className="font-display text-base font-bold text-[#0B1C30]">
                Live Workload Summary
              </h3>
              <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl border border-[#B7C8E1] bg-[#EAF1FF] p-3">
                  <p className="text-[#0B1C30]/65">Completed Tasks</p>
                  <p className="mt-1 text-xl font-bold text-[#134074]">
                    {officer.completedCount}
                  </p>
                </div>
                <div className="rounded-xl border border-[#B7C8E1] bg-[#EAF1FF] p-3">
                  <p className="text-[#0B1C30]/65">Active Tasks</p>
                  <p className="mt-1 text-xl font-bold text-[#0B1C30]">
                    {officer.activeCount}
                  </p>
                </div>
                <div className="rounded-xl border border-[#B7C8E1] bg-[#EAF1FF] p-3">
                  <p className="text-[#0B1C30]/65">Pending Verification</p>
                  <p className="mt-1 text-xl font-bold text-[#0B1C30]">
                    {officer.pendingVerificationCount}
                  </p>
                </div>
                <div className="rounded-xl border border-[#B7C8E1] bg-[#EAF1FF] p-3">
                  <p className="text-[#0B1C30]/65">Total Assigned</p>
                  <p className="mt-1 text-xl font-bold text-[#134074]">
                    {officer.totalAssignments}
                  </p>
                </div>
              </div>
            </Card>
          </div>

          {/* Right Task History */}
          <Card className="p-6 lg:col-span-7">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ClipboardList className="h-5 w-5 text-[#134074]" />
                <h3 className="font-display text-base font-bold text-[#0B1C30]">
                  Assigned Tasks &amp; Repair History
                </h3>
              </div>
              <Badge variant="mint">{officer.assignments.length} Records</Badge>
            </div>

            {officer.assignments.length === 0 ? (
              <p className="text-xs text-[#0B1C30]/65">
                No field assignments have been logged for this officer yet.
              </p>
            ) : (
              <div className="space-y-3">
                {officer.assignments.map((task) => (
                  <div
                    key={task.id}
                    className="rounded-xl border border-[#B7C8E1] bg-[#F4F8FC] p-4 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-bold text-[#134074]">
                          {task.assignmentCode} • {task.incidentCode}
                        </span>
                        <StatusBadge status={task.priority} />
                        <StatusBadge status={task.taskStatus} />
                      </div>
                      <span className="text-[11px] text-[#0B1C30]/60">
                        {task.assignedDate}
                      </span>
                    </div>
                    <p className="mt-1.5 font-semibold text-[#0B1C30]">
                      {task.categoryLabel} — {task.address}
                    </p>
                    {task.repairSummary && (
                      <p className="mt-1 text-[#0B1C30]/75">
                        <strong>Summary:</strong> {task.repairSummary}
                      </p>
                    )}
                    <div className="mt-2">
                      <Link
                        href={`/locality-head/incidents/${task.incidentId}`}
                        className="font-semibold text-[#134074] underline"
                      >
                        Inspect Incident #{task.incidentId} →
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}
    </DataStateView>
  );
}

export default function LocalityHeadOfficerDetailPage({ params }) {
  const { id } = use(params);

  return (
    <LocalityHeadShell
      activeItemId="ground-team"
      title={`Officer #${id}`}
      breadcrumbs={[
        { label: 'Ground Team', href: '/locality-head/ground-team' },
        { label: `#${id}` },
      ]}
      headerRightSlot={
        <Link href="/locality-head/ground-team">
          <Button variant="secondary" size="sm">
            <ArrowLeft className="h-4 w-4" />
            All Officers
          </Button>
        </Link>
      }
    >
      <OfficerDetailContent rawId={id} />
    </LocalityHeadShell>
  );
}
