'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Clock,
  Eye,
  RefreshCw,
  UserPlus,
  Users,
} from 'lucide-react';
import { StatCard } from '../../../../components/dashboard/index.js';
import {
  Badge,
  Button,
  Card,
  DataStateView,
  Modal,
  Pagination,
  SearchBar,
  StatusBadge,
} from '../../../../components/ui/index.js';
import { assignmentService } from '../../../../features/assignments/assignmentService.js';
import { incidentService } from '../../../../features/incidents/incidentService.js';
import { useLocalityHeadAuth } from '../../../../features/locality-head/LocalityHeadAuthContext.jsx';
import { LocalityHeadShell } from '../../../../features/locality-head/LocalityHeadShell.jsx';
import {
  buildOfficerWorkloadList,
  normalizeLocalityAssignment,
  normalizeLocalityIncident,
} from '../../../../features/locality-head/localityHeadFormatters.js';
import { userService } from '../../../../features/users/userService.js';
import { getUserErrorMessage } from '../../../../lib/apiError.js';
import {
  createInitialDataState,
  DATA_SOURCE,
  DATA_STATUS,
  toErrorState,
  toLoadingState,
} from '../../../../lib/dataState.js';

const ASSIGNMENT_FILTERS = [
  { value: 'ALL', label: 'All' },
  { value: 'UNASSIGNED', label: 'Unassigned Incidents' },
  { value: 'ASSIGNED', label: 'Assigned' },
  { value: 'ACCEPTED', label: 'Accepted' },
  { value: 'EN_ROUTE', label: 'En Route' },
  { value: 'ON_SITE', label: 'On Site' },
  { value: 'AWAITING_VERIFICATION', label: 'Awaiting Verification' },
  { value: 'COMPLETED', label: 'Completed' },
];

function AssignmentsContent() {
  const { localityId, localityName, refreshUnreadCount } = useLocalityHeadAuth();
  const [state, setState] = useState(() =>
    createInitialDataState({ source: DATA_SOURCE.LIVE_API })
  );
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [targetRow, setTargetRow] = useState(null);
  const [selectedOfficerId, setSelectedOfficerId] = useState('');
  const [assignNote, setAssignNote] = useState('');
  const [detailRow, setDetailRow] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const loadData = useCallback(async () => {
    setState((prev) => (prev.data ? prev : toLoadingState(prev)));
    try {
      const [assignmentsRes, incidentsRes, membersRes] = await Promise.all([
        assignmentService.listAssignments(),
        incidentService.listIncidents({ limit: 100 }),
        localityId
          ? userService.getLocalityMembers(localityId).catch(() => ({ data: { users: [] } }))
          : Promise.resolve({ data: { users: [] } }),
      ]);

      const rawAssignments = assignmentsRes?.data?.assignments || [];
      const normalizedAssignments = rawAssignments
        .map(normalizeLocalityAssignment)
        .filter(Boolean)
        .map((a) => ({
          ...a,
          displayStatus:
            a.incidentStatus === 'AWAITING_VERIFICATION'
              ? 'AWAITING_VERIFICATION'
              : a.taskStatus,
        }));

      // Include SUBMITTED / UNDER_REVIEW incidents that do not yet have an active assignment
      const unassignedIncidents = (incidentsRes?.data?.incidents || [])
        .map(normalizeLocalityIncident)
        .filter(
          (inc) =>
            inc &&
            (inc.status === 'SUBMITTED' || inc.status === 'UNDER_REVIEW') &&
            !inc.activeAssignment
        )
        .map((inc) => ({
          id: `unassigned-${inc.id}`,
          assignmentId: null,
          assignmentCode: 'UNASSIGNED',
          incidentId: inc.id,
          incidentCode: inc.incidentCode,
          categoryLabel: inc.categoryLabel,
          description: inc.description,
          address: inc.address,
          localityName: inc.localityName,
          priority: inc.priority,
          incidentStatus: inc.status,
          taskStatus: 'UNASSIGNED',
          displayStatus: 'UNASSIGNED',
          officerId: null,
          officerName: 'Unassigned',
          assignedDate: inc.reportedAt,
        }));

      const officers = buildOfficerWorkloadList(
        membersRes?.data?.users || [],
        rawAssignments
      );

      setState({
        status: DATA_STATUS.SUCCESS,
        source: DATA_SOURCE.LIVE_API,
        error: null,
        data: {
          rows: [...unassignedIncidents, ...normalizedAssignments],
          officers,
        },
        lastUpdatedAt: new Date().toISOString(),
      });
    } catch (err) {
      setState((prev) => toErrorState(err, prev));
    }
  }, [localityId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const rows = useMemo(() => state.data?.rows || [], [state.data?.rows]);
  const officers = useMemo(() => state.data?.officers || [], [state.data?.officers]);

  const totalCount = rows.length;
  const unassignedCount = rows.filter((r) => r.displayStatus === 'UNASSIGNED').length;
  const activeCount = rows.filter((r) =>
    ['ASSIGNED', 'ACCEPTED', 'EN_ROUTE', 'ON_SITE'].includes(r.displayStatus)
  ).length;
  const awaitingCount = rows.filter(
    (r) => r.displayStatus === 'AWAITING_VERIFICATION'
  ).length;
  const completedCount = rows.filter(
    (r) => r.taskStatus === 'COMPLETED' && r.displayStatus !== 'AWAITING_VERIFICATION'
  ).length;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((item) => {
      if (statusFilter !== 'ALL' && item.displayStatus !== statusFilter) {
        return false;
      }
      if (!q) {
        return true;
      }
      return (
        String(item.assignmentCode).toLowerCase().includes(q) ||
        String(item.incidentId).includes(q) ||
        item.address.toLowerCase().includes(q) ||
        item.officerName.toLowerCase().includes(q)
      );
    });
  }, [rows, search, statusFilter]);

  const pageSize = 8;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const openAssignModal = (row) => {
    setTargetRow(row);
    setAssignNote('');
    const defaultOff =
      row.officerId ||
      officers.find((o) => o.availability === 'AVAILABLE')?.id ||
      officers[0]?.id ||
      '';
    setSelectedOfficerId(defaultOff ? String(defaultOff) : '');
  };

  const confirmAssignment = async () => {
    if (!targetRow || !selectedOfficerId) return;
    setSubmitting(true);
    setFeedback({ type: '', text: '' });
    try {
      // Cancel existing active assignment before reassigning to another officer
      if (
        targetRow.id &&
        !String(targetRow.id).startsWith('unassigned-') &&
        ['ASSIGNED', 'ACCEPTED', 'EN_ROUTE', 'ON_SITE'].includes(targetRow.taskStatus)
      ) {
        if (Number(targetRow.officerId) === Number(selectedOfficerId)) {
          setTargetRow(null);
          setSubmitting(false);
          return;
        }
        await assignmentService.updateAssignmentStatus(targetRow.id, {
          taskStatus: 'CANCELLED',
          note: 'Reassigned from Locality Head Assignments view',
        });
      }

      await incidentService.assignIncident(targetRow.incidentId, {
        groundTeamId: Number(selectedOfficerId),
        ...(assignNote.trim() ? { note: assignNote.trim() } : {}),
      });

      const off = officers.find((o) => Number(o.id) === Number(selectedOfficerId));
      setFeedback({
        type: 'success',
        text: `${targetRow.incidentCode} assigned to ${off?.name || 'Ground Team officer'}.`,
      });
      setTargetRow(null);
      await loadData();
      await refreshUnreadCount();
    } catch (err) {
      setFeedback({ type: 'error', text: getUserErrorMessage(err) });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DataStateView status={state.status} error={state.error} onRetry={loadData}>
      {feedback.text && (
        <Card
          className={`p-3.5 text-xs font-medium ${
            feedback.type === 'error'
              ? 'border-rose-200 bg-rose-50 text-rose-800'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800'
          }`}
        >
          {feedback.text}
        </Card>
      )}

      {/* 5 Summary StatCards */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <StatCard label="Total Queue" value={totalCount} subtitle="Live assignments + pending" icon={ClipboardList} />
        <StatCard label="Unassigned" value={unassignedCount} subtitle="Ready for dispatch" icon={AlertTriangle} />
        <StatCard label="Active Tasks" value={activeCount} subtitle="Assigned / on site" icon={Users} />
        <StatCard label="Awaiting Verify" value={awaitingCount} subtitle="Ready for QA sign-off" icon={Clock} />
        <StatCard label="Completed" value={completedCount} subtitle="Finished field jobs" icon={CheckCircle2} />
      </section>

      {/* Filters & Search */}
      <Card className="p-4">
        <div className="space-y-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <SearchBar
              value={search}
              onChange={(val) => {
                setSearch(val);
                setPage(1);
              }}
              placeholder="Search Assignment ID, Incident ID, street, or officer..."
              className="w-full sm:max-w-md"
            />
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-[#0B1C30]/70">
                Showing {filtered.length} of {rows.length} items
              </span>
              <Button variant="outline" size="sm" onClick={loadData}>
                <RefreshCw className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {ASSIGNMENT_FILTERS.map((f) => {
              const active = statusFilter === f.value;
              return (
                <button
                  key={f.value}
                  type="button"
                  onClick={() => {
                    setStatusFilter(f.value);
                    setPage(1);
                  }}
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
          </div>
        </div>
      </Card>

      {/* Assignments Table */}
      <Card className="p-5">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#B7C8E1]/60 text-[11px] font-bold uppercase tracking-wider text-[#134074]">
                <th className="py-2.5 pr-4">Assignment</th>
                <th className="py-2.5 pr-4">Incident ID</th>
                <th className="py-2.5 pr-4">Category &amp; Location</th>
                <th className="py-2.5 pr-4">Priority</th>
                <th className="py-2.5 pr-4">Assigned Officer</th>
                <th className="py-2.5 pr-4">Date</th>
                <th className="py-2.5 pr-4">Status</th>
                <th className="py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#B7C8E1]/60">
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-6 text-center text-xs text-[#0B1C30]/60">
                    No matching assignment records in {localityName}.
                  </td>
                </tr>
              ) : (
                paged.map((item) => {
                  const isAssignable =
                    item.displayStatus === 'UNASSIGNED' ||
                    ['ASSIGNED', 'ACCEPTED', 'EN_ROUTE', 'ON_SITE'].includes(item.taskStatus);

                  return (
                    <tr key={item.id} className="hover:bg-[#EAF1FF]">
                      <td className="py-3 pr-4 font-mono font-bold text-[#134074]">
                        {item.assignmentCode}
                      </td>
                      <td className="py-3 pr-4 font-mono text-[#0B1C30]">
                        <Link
                          href={`/locality-head/incidents/${item.incidentId}`}
                          className="font-semibold text-[#134074] underline"
                        >
                          {item.incidentCode}
                        </Link>
                      </td>
                      <td className="py-3 pr-4">
                        <span className="block font-semibold text-[#0B1C30]">
                          {item.categoryLabel}
                        </span>
                        <span className="text-[11px] text-[#0B1C30]/65">
                          {item.address}
                        </span>
                      </td>
                      <td className="py-3 pr-4">
                        <StatusBadge status={item.priority} />
                      </td>
                      <td className="py-3 pr-4 font-medium text-[#0B1C30]">
                        {item.officerName}
                      </td>
                      <td className="py-3 pr-4 text-[#0B1C30]/75">
                        {item.assignedDate}
                      </td>
                      <td className="py-3 pr-4">
                        <StatusBadge status={item.displayStatus} />
                      </td>
                      <td className="py-3 text-right">
                        <div className="flex justify-end gap-1.5">
                          {isAssignable && (
                            <Button
                              type="button"
                              size="sm"
                              variant={item.officerId ? 'secondary' : 'primary'}
                              onClick={() => openAssignModal(item)}
                            >
                              <UserPlus className="h-3.5 w-3.5" />
                              {item.officerId ? 'Reassign' : 'Assign'}
                            </Button>
                          )}
                          {item.displayStatus === 'AWAITING_VERIFICATION' && (
                            <Link href={`/locality-head/incidents/${item.incidentId}`}>
                              <Button size="sm" variant="primary">
                                Verify Work
                              </Button>
                            </Link>
                          )}
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => setDetailRow(item)}
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          page={safePage}
          totalPages={totalPages}
          totalItems={filtered.length}
          onPageChange={setPage}
        />
      </Card>

      {/* Live Ground Team Workload Summary */}
      <Card className="p-5">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="font-display text-base font-bold text-[#0B1C30]">
              Ground Team Availability &amp; Active Workload
            </h2>
            <p className="text-xs text-[#0B1C30]/65">
              Live active assignment counts for Ground Team members in {localityName}
            </p>
          </div>
          <Link href="/locality-head/ground-team">
            <Button variant="secondary" size="sm">
              View All Officers
            </Button>
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {officers.map((off) => (
            <div
              key={off.id}
              className="rounded-xl border border-[#B7C8E1] bg-[#EAF1FF] p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-bold text-[#134074]">
                  {off.employeeCode}
                </span>
                <StatusBadge
                  status={
                    off.availability === 'AVAILABLE'
                      ? 'AVAILABLE'
                      : off.availability === 'BUSY'
                        ? 'WARNING'
                        : 'INACTIVE'
                  }
                  label={off.availability}
                />
              </div>
              <p className="mt-1.5 text-sm font-bold text-[#0B1C30]">{off.name}</p>
              <p className="mt-0.5 text-[11px] text-[#0B1C30]/70">
                {off.activeCount} active tasks • {off.completedCount} completed
              </p>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-white">
                <div
                  className="h-full rounded-full bg-[#0B2545]"
                  style={{ width: `${off.workloadPercent}%` }}
                />
              </div>
              {off.isOverloaded && (
                <p className="mt-2 text-[11px] font-semibold text-amber-800">
                  High workload warning
                </p>
              )}
            </div>
          ))}
        </div>
      </Card>

      {/* Assign / Reassign Modal */}
      <Modal
        isOpen={Boolean(targetRow)}
        onClose={() => setTargetRow(null)}
        title={
          targetRow
            ? `${targetRow.officerId ? 'Reassign' : 'Assign'} ${targetRow.incidentCode}`
            : ''
        }
        subtitle={
          targetRow
            ? `${targetRow.categoryLabel} • ${targetRow.address}`
            : ''
        }
        size="lg"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setTargetRow(null)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              disabled={!selectedOfficerId || submitting}
              onClick={confirmAssignment}
            >
              {submitting ? 'Assigning...' : 'Confirm Assignment'}
            </Button>
          </div>
        }
      >
        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0B1C30]">
              Assignment Note (Optional)
            </label>
            <input
              type="text"
              value={assignNote}
              onChange={(e) => setAssignNote(e.target.value)}
              placeholder="Dispatch guidance for officer..."
              className="w-full rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-xs text-[#0B1C30]"
            />
          </div>

          {officers.map((off) => {
            const isSelected = String(selectedOfficerId) === String(off.id);
            const isInactive = off.isActive === false;
            return (
              <button
                key={off.id}
                type="button"
                disabled={isInactive}
                onClick={() => setSelectedOfficerId(String(off.id))}
                className={`w-full rounded-xl border p-3.5 text-left transition ${
                  isInactive
                    ? 'cursor-not-allowed border-slate-200 bg-slate-50 opacity-60'
                    : isSelected
                      ? 'border-[#0B2545] bg-[#EAF1FF]'
                      : 'border-[#B7C8E1] bg-white hover:bg-[#EAF1FF]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-[#0B1C30]">
                      {off.name}{' '}
                      <span className="font-mono text-xs text-[#134074]">
                        ({off.employeeCode})
                      </span>
                    </p>
                    <p className="text-[11px] text-[#0B1C30]/70">
                      Active: {off.activeCount} • Workload: {off.workloadPercent}%
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {off.isOverloaded && <Badge variant="ink">High Load</Badge>}
                    <StatusBadge
                      status={
                        off.availability === 'AVAILABLE'
                          ? 'AVAILABLE'
                          : off.availability === 'BUSY'
                            ? 'WARNING'
                            : 'INACTIVE'
                      }
                      label={off.availability}
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </Modal>

      {/* Assignment Details Modal */}
      <Modal
        isOpen={Boolean(detailRow)}
        onClose={() => setDetailRow(null)}
        title={detailRow ? `${detailRow.assignmentCode} • ${detailRow.incidentCode}` : ''}
        subtitle={detailRow ? `${detailRow.categoryLabel} • ${detailRow.address}` : ''}
        footer={
          <div className="flex justify-end gap-2">
            {detailRow && (
              <Link href={`/locality-head/incidents/${detailRow.incidentId}`}>
                <Button variant="secondary" size="sm">
                  Open Incident
                </Button>
              </Link>
            )}
            <Button variant="primary" size="sm" onClick={() => setDetailRow(null)}>
              Close
            </Button>
          </div>
        }
      >
        {detailRow && (
          <div className="space-y-3 text-xs text-[#0B1C30]">
            <div className="flex flex-wrap gap-2">
              <StatusBadge status={detailRow.priority} />
              <StatusBadge status={detailRow.displayStatus} />
            </div>
            <p>
              <strong>Assigned Officer:</strong> {detailRow.officerName}
            </p>
            <p>
              <strong>Assigned Date:</strong> {detailRow.assignedDate}
            </p>
            {detailRow.inspectionNotes && (
              <div className="rounded-xl border border-[#B7C8E1] bg-[#F4F8FC] p-3">
                <p className="font-bold text-[#134074]">Inspection Findings</p>
                <pre className="mt-1 whitespace-pre-wrap font-sans">
                  {detailRow.inspectionNotes}
                </pre>
              </div>
            )}
            {detailRow.repairSummary && (
              <p>
                <strong>Repair Summary:</strong> {detailRow.repairSummary}
              </p>
            )}
          </div>
        )}
      </Modal>
    </DataStateView>
  );
}

export default function LocalityHeadAssignmentsPage() {
  const { localityName } = useLocalityHeadAuth();

  return (
    <LocalityHeadShell
      activeItemId="assignments"
      title="Assignment Management"
      breadcrumbs={[{ label: 'Assignments' }]}
      headerRightSlot={<Badge variant="mint">{localityName}</Badge>}
    >
      <AssignmentsContent />
    </LocalityHeadShell>
  );
}
