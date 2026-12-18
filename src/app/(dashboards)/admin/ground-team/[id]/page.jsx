'use client';

import { use, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Mail, MapPin, Phone } from 'lucide-react';
import { Badge, Button, Card, DataStateView, StatusBadge } from '../../../../../components/ui/index.js';
import { AdminShell } from '../../../../../features/admin/AdminShell.jsx';
import { useAdminAuth } from '../../../../../features/admin/AdminAuthContext.jsx';
import { buildOfficerWorkloadList } from '../../../../../features/admin/adminFormatters.js';
import { assignmentService } from '../../../../../features/assignments/assignmentService.js';
import { userService } from '../../../../../features/users/userService.js';
import { getUserErrorMessage } from '../../../../../lib/apiError.js';
import {
  createInitialDataState,
  DATA_SOURCE,
  DATA_STATUS,
  toErrorState,
  toLoadingState,
} from '../../../../../lib/dataState.js';

export default function AdminGroundTeamDetailPage({ params }) {
  const { id } = use(params);
  const { isAuthenticated } = useAdminAuth();
  const [state, setState] = useState(() => createInitialDataState({ officer: null }));

  const loadOfficer = useCallback(async () => {
    setState((prev) => toLoadingState(prev));
    try {
      const [userRes, asgRes] = await Promise.all([
        userService.getUserById(id),
        assignmentService.listAssignments({ limit: 150 }),
      ]);
      const rawUser = userRes?.data?.user;
      const assignments = asgRes?.data?.assignments || [];
      const [officer] = buildOfficerWorkloadList(rawUser ? [rawUser] : [], assignments);
      setState({
        status: DATA_STATUS.SUCCESS,
        source: DATA_SOURCE.LIVE,
        data: { officer: officer || null },
        error: null,
        lastUpdated: new Date().toISOString(),
      });
    } catch (err) {
      setState((prev) => toErrorState(prev, getUserErrorMessage(err)));
    }
  }, [id]);

  useEffect(() => {
    if (isAuthenticated && id) {
      loadOfficer();
    }
  }, [id, isAuthenticated, loadOfficer]);

  const officer = state.data?.officer;

  return (
    <AdminShell
      activeItemId="ground-team"
      title={officer ? `${officer.name} (${officer.employeeCode})` : `Officer #${id}`}
      breadcrumbs={[
        { label: 'Ground Team', href: '/admin/ground-team' },
        { label: officer ? officer.employeeCode : `#${id}` },
      ]}
      headerRightSlot={
        <Link href="/admin/ground-team">
          <Button variant="secondary" size="sm">
            <ArrowLeft className="h-4 w-4" />
            All Officers
          </Button>
        </Link>
      }
    >
      <DataStateView status={state.status} error={state.error} onRetry={loadOfficer}>
        {officer && (
          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="p-6 lg:col-span-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-[#0B1C30]">{officer.name}</h2>
                  <p className="font-mono text-xs text-[#134074]">
                    {officer.employeeCode} • {officer.locality?.name || 'Unassigned Locality'}
                  </p>
                </div>
                <StatusBadge
                  status={officer.availability === 'AVAILABLE' ? 'AVAILABLE' : 'WARNING'}
                  label={officer.availability}
                />
              </div>

              <div className="mt-4 space-y-2 border-t border-[#B7C8E1] pt-4 text-xs">
                <p className="flex items-center gap-2"><Mail className="h-4 w-4 text-[#134074]" /> {officer.email}</p>
                <p className="flex items-center gap-2"><Phone className="h-4 w-4 text-[#134074]" /> {officer.phone || '—'}</p>
                <p className="flex items-center gap-2"><MapPin className="h-4 w-4 text-[#134074]" /> {officer.locality?.name || `Locality #${officer.localityId || '—'}`}</p>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-3 text-center text-xs">
                <div className="rounded-xl bg-[#EAF1FF] p-3">
                  <p className="text-[#0B1C30]/65">Active</p>
                  <p className="text-lg font-bold text-[#0B1C30]">{officer.activeCount}</p>
                </div>
                <div className="rounded-xl bg-[#EAF1FF] p-3">
                  <p className="text-[#0B1C30]/65">Completed</p>
                  <p className="text-lg font-bold text-[#134074]">{officer.completedCount}</p>
                </div>
                <div className="rounded-xl bg-[#EAF1FF] p-3">
                  <p className="text-[#0B1C30]/65">Total</p>
                  <p className="text-lg font-bold text-[#0B1C30]">{officer.totalAssignments}</p>
                </div>
              </div>
            </Card>

            <Card className="p-6 lg:col-span-7 text-xs">
              <h3 className="font-display text-sm font-bold text-[#0B1C30]">
                Assignment &amp; Repair History ({officer.assignments.length})
              </h3>
              <div className="mt-3 space-y-2.5">
                {officer.assignments.length === 0 ? (
                  <p className="text-[#38485D]">No assignments recorded for this officer yet.</p>
                ) : (
                  officer.assignments.map((a) => (
                    <Link
                      key={a.id}
                      href={`/admin/incidents/${a.incidentId}`}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#DCEAF7] p-3 hover:bg-[#F4F8FC]"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-[#0B2545]">{a.assignmentCode}</span>
                          <Badge variant="mint">{a.incidentCode}</Badge>
                        </div>
                        <p className="mt-1 font-semibold text-[#0B1C30]">{a.categoryLabel}</p>
                        <p className="text-[11px] text-[#38485D]">{a.address} • Assigned {a.assignedDate}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge status={a.priority} />
                        <StatusBadge status={a.taskStatus} />
                      </div>
                    </Link>
                  ))
                )}
              </div>
            </Card>
          </div>
        )}
      </DataStateView>
    </AdminShell>
  );
}
