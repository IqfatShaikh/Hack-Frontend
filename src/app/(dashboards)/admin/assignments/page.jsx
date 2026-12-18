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
import { AdminShell } from '../../../../features/admin/AdminShell.jsx';
import { useAdminAuth } from '../../../../features/admin/AdminAuthContext.jsx';
import {
  ACTIVE_ASSIGNMENT_STATUSES,
  normalizeAdminAssignment,
  normalizeAdminIncident,
} from '../../../../features/admin/adminFormatters.js';
import { assignmentService } from '../../../../features/assignments/assignmentService.js';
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

export default function AdminAssignmentsPage() {
  const { isAuthenticated } = useAdminAuth();
  const [state, setState] = useState(() =>
    createInitialDataState({
      assignments: [],
      unassignedIncidents: [],
      localities: [],
      officers: [],
    })
  );

  const [search, setSearch] = useState('');
  const [localityFilter, setLocalityFilter] = useState('ALL');
  const [officerFilter, setOfficerFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [page, setPage] = useState(1);

  const [assignModalIncident, setAssignModalIncident] = useState(null);
  const [selectedOfficerId, setSelectedOfficerId] = useState('');
  const [assignNote, setAssignNote] = useState('');
  const [detailRow, setDetailRow] = useState(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const loadData = useCallback(async () => {
    setState((prev) => toLoadingState(prev));
    try {
      const [asgRes, incRes, locRes, gtRes] = await Promise.all([
        assignmentService.listAssignments({ limit: 100 }),
        incidentService.listIncidents({ limit: 100 }),
        userService.listLocalities(),
        userService.listUsers({ role: 'GROUND_TEAM' }),
      ]);

      const assignments = (asgRes?.data?.assignments || []).map(normalizeAdminAssignment);
      const incidents = (incRes?.data?.incidents || []).map(normalizeAdminIncident);
      const unassignedIncidents = incidents.filter(
        (i) => !i.activeAssignment && !['RESOLVED', 'REJECTED'].includes(i.status)
      );

      setState({
        status: DATA_STATUS.SUCCESS,
        source: DATA_SOURCE.LIVE,
        data: {
          assignments,
          unassignedIncidents,
          localities: locRes?.data?.localities || [],
          officers: gtRes?.data?.users || [],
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
      loadData();
    }
  }, [isAuthenticated, loadData]);

  const assignments = state.data?.assignments || [];
  const unassignedIncidents = state.data?.unassignedIncidents || [];
  const localities = state.data?.localities || [];
  const officers = state.data?.officers || [];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return assignments.filter((a) => {
      if (localityFilter !== 'ALL' && a.localityName !== localityFilter) return false;
      if (officerFilter !== 'ALL' && String(a.officerId ?? '') !== String(officerFilter)) return false;
      if (statusFilter !== 'ALL' && a.taskStatus !== statusFilter) return false;
      if (priorityFilter !== 'ALL' && a.priority !== priorityFilter) return false;
      if (!q) return true;
      return (
        a.assignmentCode.toLowerCase().includes(q) ||
        String(a.incidentId).includes(q) ||
        a.officerName.toLowerCase().includes(q) ||
        a.localityName.toLowerCase().includes(q)
      );
    });
  }, [assignments, localityFilter, officerFilter, priorityFilter, search, statusFilter]);

  const pageSize = 8;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    if (!assignModalIncident || !selectedOfficerId) return;
    setSaving(true);
    setMessage('');
    setErrorMsg('');
    try {
      await incidentService.assignIncident(assignModalIncident.incidentId, {
        groundTeamId: Number(selectedOfficerId),
        ...(assignNote.trim() ? { note: assignNote.trim() } : {}),
      });
      setAssignModalIncident(null);
      setSelectedOfficerId('');
      setAssignNote('');
      setMessage('Assignment updated in MySQL successfully.');
      await loadData();
    } catch (err) {
      setErrorMsg(getUserErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminShell
      activeItemId="assignments"
      title="Cross-Locality Assignments"
      breadcrumbs={[{ label: 'Assignment Management' }]}
      headerRightSlot={
        <Button variant="secondary" size="sm" onClick={loadData}>
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </Button>
      }
    >
      <DataStateView status={state.status} error={state.error} onRetry={loadData}>
        {message && (
          <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900">
            {message}
          </div>
        )}
        {errorMsg && (
          <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-900">
            {errorMsg}
          </div>
        )}

        <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard label="Total Assignments" value={assignments.length} icon={ClipboardList} />
          <StatCard label="Unassigned Incidents" value={unassignedIncidents.length} icon={AlertTriangle} />
          <StatCard
            label="Active Field Tasks"
            value={assignments.filter((a) => ACTIVE_ASSIGNMENT_STATUSES.includes(a.taskStatus)).length}
            icon={Clock}
          />
          <StatCard
            label="Completed Tasks"
            value={assignments.filter((a) => a.taskStatus === 'COMPLETED').length}
            icon={CheckCircle2}
          />
        </section>

        {/* Unassigned Queue */}
        {unassignedIncidents.length > 0 && (
          <Card className="mt-6 border-amber-200 bg-amber-50/50 p-5">
            <h2 className="font-display text-sm font-bold text-[#0B1C30]">
              Unassigned Open Incidents ({unassignedIncidents.length})
            </h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {unassignedIncidents.slice(0, 6).map((inc) => (
                <div
                  key={inc.id}
                  className="flex flex-col justify-between rounded-xl border border-[#B7C8E1] bg-white p-3 text-xs"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-bold text-[#0B2545]">{inc.incidentCode}</span>
                      <StatusBadge status={inc.priority} />
                    </div>
                    <p className="mt-1 font-semibold text-[#0B1C30]">{inc.categoryLabel}</p>
                    <p className="text-[11px] text-[#38485D]">
                      {inc.localityName} • {inc.address}
                    </p>
                  </div>
                  <div className="mt-3 flex justify-end gap-2">
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => {
                        setAssignModalIncident({
                          incidentId: inc.id,
                          incidentCode: inc.incidentCode,
                          localityId: inc.localityId,
                          localityName: inc.localityName,
                        });
                        setSelectedOfficerId('');
                        setAssignNote('');
                      }}
                    >
                      <UserPlus className="h-3.5 w-3.5" />
                      Assign Officer
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* Filters */}
        <Card className="mt-6 p-4">
          <div className="grid gap-3 md:grid-cols-5">
            <SearchBar
              value={search}
              onChange={(val) => {
                setSearch(val);
                setPage(1);
              }}
              placeholder="Search Assignment ID, Incident, or Officer..."
              className="md:col-span-2"
            />
            <select
              value={localityFilter}
              onChange={(e) => {
                setLocalityFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-xs text-[#0B1C30]"
            >
              <option value="ALL">All Localities</option>
              {localities.map((l) => (
                <option key={l.id} value={l.name}>
                  {l.name}
                </option>
              ))}
            </select>
            <select
              value={officerFilter}
              onChange={(e) => {
                setOfficerFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-xs text-[#0B1C30]"
            >
              <option value="ALL">All Ground Team</option>
              {officers.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                </option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-xs text-[#0B1C30]"
            >
              <option value="ALL">All Task Statuses</option>
              <option value="ASSIGNED">ASSIGNED</option>
              <option value="ACCEPTED">ACCEPTED</option>
              <option value="EN_ROUTE">EN_ROUTE</option>
              <option value="ON_SITE">ON_SITE</option>
              <option value="COMPLETED">COMPLETED</option>
              <option value="CANCELLED">CANCELLED</option>
            </select>
          </div>
        </Card>

        {/* Assignments Table */}
        <Card className="mt-6 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#B7C8E1] bg-[#EAF1FF] text-[11px] uppercase tracking-wider text-[#134074]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Assignment</th>
                  <th className="px-4 py-3 font-semibold">Incident &amp; Locality</th>
                  <th className="px-4 py-3 font-semibold">Assigned Officer</th>
                  <th className="px-4 py-3 font-semibold">Priority</th>
                  <th className="px-4 py-3 font-semibold">Task Status</th>
                  <th className="px-4 py-3 font-semibold">Assigned On</th>
                  <th className="px-4 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCEAF7]">
                {paged.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-[#38485D]">
                      No assignments match your filters.
                    </td>
                  </tr>
                ) : (
                  paged.map((a) => (
                    <tr key={a.id} className="hover:bg-[#F4F8FC]">
                      <td className="px-4 py-3 font-mono font-bold text-[#0B2545]">
                        {a.assignmentCode}
                      </td>
                      <td className="px-4 py-3">
                        <Link
                          href={`/admin/incidents/${a.incidentId}`}
                          className="font-semibold text-[#134074] hover:underline"
                        >
                          {a.incidentCode} • {a.categoryLabel}
                        </Link>
                        <p className="text-[11px] text-[#38485D]">{a.localityName}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[#0B1C30]">{a.officerName}</p>
                        <p className="text-[11px] text-[#38485D]">{a.officerEmail}</p>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={a.priority} />
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={a.taskStatus} />
                      </td>
                      <td className="px-4 py-3 text-[#38485D]">{a.assignedDate}</td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex gap-2">
                          <Button variant="secondary" size="sm" onClick={() => setDetailRow(a)}>
                            <Eye className="h-3.5 w-3.5" />
                            Inspect
                          </Button>
                          {a.taskStatus !== 'COMPLETED' && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setAssignModalIncident({
                                  incidentId: a.incidentId,
                                  incidentCode: a.incidentCode,
                                  localityId: a.incident?.localityId || null,
                                  localityName: a.localityName,
                                });
                                setSelectedOfficerId(a.officerId ? String(a.officerId) : '');
                              }}
                            >
                              Reassign
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <div className="border-t border-[#DCEAF7] px-4 py-3">
            <Pagination currentPage={safePage} totalPages={totalPages} onPageChange={setPage} />
          </div>
        </Card>
      </DataStateView>

      {/* Assign / Reassign Modal */}
      <Modal
        isOpen={Boolean(assignModalIncident)}
        onClose={() => setAssignModalIncident(null)}
        title={`Assign Ground Team • ${assignModalIncident?.incidentCode || ''}`}
      >
        <form onSubmit={handleAssignSubmit} className="space-y-3 text-xs">
          <p className="text-[#38485D]">
            Locality: <strong>{assignModalIncident?.localityName}</strong>
          </p>
          <div>
            <label className="mb-1 block font-semibold text-[#0B1C30]">
              Select Ground Team Officer
            </label>
            <select
              value={selectedOfficerId}
              onChange={(e) => setSelectedOfficerId(e.target.value)}
              required
              className="w-full rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-[#0B1C30]"
            >
              <option value="">Choose Ground Team member...</option>
              {officers
                .filter(
                  (o) =>
                    o.isActive !== false &&
                    (!assignModalIncident?.localityId ||
                      Number(o.localityId) === Number(assignModalIncident.localityId))
                )
                .map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name} ({o.email})
                  </option>
                ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block font-semibold text-[#0B1C30]">Instructions</label>
            <input
              type="text"
              value={assignNote}
              onChange={(e) => setAssignNote(e.target.value)}
              placeholder="Optional dispatch instructions..."
              className="w-full rounded-xl border border-[#B7C8E1] px-3 py-2 text-[#0B1C30]"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" size="sm" onClick={() => setAssignModalIncident(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" disabled={saving}>
              {saving ? 'Assigning...' : 'Confirm Assignment'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Detail Modal */}
      <Modal
        isOpen={Boolean(detailRow)}
        onClose={() => setDetailRow(null)}
        title={`Assignment ${detailRow?.assignmentCode || ''}`}
      >
        {detailRow && (
          <div className="space-y-2.5 text-xs text-[#0B1C30]">
            <p><strong>Incident:</strong> {detailRow.incidentCode} ({detailRow.categoryLabel})</p>
            <p><strong>Locality:</strong> {detailRow.localityName}</p>
            <p><strong>Officer:</strong> {detailRow.officerName} ({detailRow.officerEmail})</p>
            <p><strong>Assigned By:</strong> {detailRow.assignedByName} on {detailRow.assignedAtFormatted}</p>
            <p><strong>Status:</strong> <StatusBadge status={detailRow.taskStatus} /></p>
            {detailRow.inspectionNotes && (
              <div className="rounded-xl bg-[#F4F8FC] p-3">
                <strong>Inspection Notes:</strong> {detailRow.inspectionNotes}
              </div>
            )}
            {detailRow.repairSummary && (
              <div className="rounded-xl bg-[#F4F8FC] p-3">
                <strong>Repair Summary:</strong> {detailRow.repairSummary}
              </div>
            )}
            <div className="flex justify-end pt-2">
              <Link href={`/admin/incidents/${detailRow.incidentId}`}>
                <Button variant="primary" size="sm">Open Full Incident</Button>
              </Link>
            </div>
          </div>
        )}
      </Modal>
    </AdminShell>
  );
}
