'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Check,
  Eye,
  MapPin,
  Navigation,
  Play,
  RefreshCw,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  DataStateView,
  Pagination,
  SearchBar,
  StatusBadge,
} from '../../../components/ui/index.js';
import { assignmentService } from '../../../features/assignments/assignmentService.js';
import { useGroundTeamAuth } from '../../../features/ground-team/GroundTeamAuthContext.jsx';
import { GroundTeamShell } from '../../../features/ground-team/GroundTeamShell.jsx';
import {
  getAssignmentActionButtons,
  normalizeAssignmentRecord,
} from '../../../features/ground-team/groundTeamFormatters.js';
import { incidentService } from '../../../features/incidents/incidentService.js';
import { getUserErrorMessage } from '../../../lib/apiError.js';
import {
  createInitialDataState,
  DATA_SOURCE,
  DATA_STATUS,
  toErrorState,
  toLoadingState,
} from '../../../lib/dataState.js';

const STATUS_FILTERS = [
  { value: 'ALL', label: 'All Tasks' },
  { value: 'ASSIGNED', label: 'Assigned' },
  { value: 'ACCEPTED', label: 'Accepted' },
  { value: 'EN_ROUTE', label: 'En Route' },
  { value: 'ON_SITE', label: 'On Site' },
  { value: 'COMPLETED', label: 'Completed' },
];

const ACTION_ICON = {
  ACCEPTED: Check,
  EN_ROUTE: Navigation,
  ON_SITE: Play,
  COMPLETED: Check,
  AWAITING_VERIFICATION: Check,
};

function MyTasksContent() {
  const { user, refreshUnreadCount } = useGroundTeamAuth();
  const [state, setState] = useState(() =>
    createInitialDataState({ source: DATA_SOURCE.LIVE_API })
  );
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [busyTaskKey, setBusyTaskKey] = useState('');
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const loadTasks = useCallback(async () => {
    setState((prev) => (prev.data ? prev : toLoadingState(prev)));
    try {
      const res = await assignmentService.listAssignments();
      const raw = res?.data?.assignments || [];
      const normalized = raw.map(normalizeAssignmentRecord).filter(Boolean);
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
    loadTasks();
  }, [loadTasks]);

  const tasks = useMemo(() => state.data || [], [state.data]);

  const categories = useMemo(() => {
    const map = new Map();
    for (const t of tasks) {
      if (t.backendCategory) {
        map.set(t.backendCategory, t.categoryLabel);
      }
    }
    return Array.from(map.entries()).map(([value, label]) => ({ value, label }));
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tasks.filter((task) => {
      if (statusFilter !== 'ALL' && task.taskStatus !== statusFilter) {
        return false;
      }
      if (categoryFilter !== 'ALL' && task.backendCategory !== categoryFilter) {
        return false;
      }
      if (!q) {
        return true;
      }
      return (
        String(task.incidentId).includes(q) ||
        task.taskCode.toLowerCase().includes(q) ||
        task.categoryLabel.toLowerCase().includes(q) ||
        task.address.toLowerCase().includes(q) ||
        task.description.toLowerCase().includes(q)
      );
    });
  }, [categoryFilter, search, statusFilter, tasks]);

  const pageSize = 4;
  const totalPages = Math.max(1, Math.ceil(filteredTasks.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedTasks = filteredTasks.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  const handleAction = async (task, action) => {
    const key = `${task.id}-${action.status}`;
    setBusyTaskKey(key);
    setFeedback({ type: '', text: '' });
    try {
      if (action.targetType === 'assignment') {
        await assignmentService.updateAssignmentStatus(task.id, {
          taskStatus: action.status,
          note: `Updated via Ground Team portal to ${action.status}`,
        });
      } else {
        await incidentService.updateIncidentStatus(task.incidentId, {
          status: action.status,
          note: 'Resubmitted by Ground Team for Locality Head verification',
        });
      }

      setFeedback({
        type: 'success',
        text: `${task.incidentCode} updated (${action.label}).`,
      });
      await loadTasks();
      await refreshUnreadCount();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: getUserErrorMessage(err),
      });
    } finally {
      setBusyTaskKey('');
    }
  };

  return (
    <DataStateView
      status={state.status}
      error={state.error}
      onRetry={loadTasks}
    >
      {/* Scope & Mobile Quick Guidance */}
      <Card className="border-[#B7C8E1] bg-[#EAF1FF] p-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5 text-xs text-[#0B1C30]">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#134074]" />
            <span>
              Showing live assignments for <strong>{user?.name || 'Ground Team'}</strong> (
              {user?.locality?.name || 'Assigned Locality'}). Status changes update the backend assignment and linked incident timeline immediately.
            </span>
          </div>
          <Button variant="outline" size="sm" onClick={loadTasks} className="shrink-0">
            <RefreshCw className="h-3.5 w-3.5" />
            Sync Tasks
          </Button>
        </div>
      </Card>

      {feedback.text && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs font-medium ${
            feedback.type === 'error'
              ? 'border-rose-200 bg-rose-50 text-rose-800'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Mobile-friendly Filters & Search */}
      <Card className="p-4">
        <div className="space-y-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <SearchBar
              value={search}
              onChange={(val) => {
                setSearch(val);
                setPage(1);
              }}
              placeholder="Search Incident ID, category, or address..."
              className="w-full sm:max-w-md"
            />
            <div className="flex flex-wrap items-center gap-3">
              {categories.length > 0 && (
                <select
                  value={categoryFilter}
                  onChange={(e) => {
                    setCategoryFilter(e.target.value);
                    setPage(1);
                  }}
                  aria-label="Filter by incident category"
                  className="rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-xs font-semibold text-[#0B1C30] outline-none focus:border-[#0B2545]"
                >
                  <option value="ALL">All Categories</option>
                  {categories.map((cat) => (
                    <option key={cat.value} value={cat.value}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              )}
              <span className="text-xs font-medium text-[#0B1C30]/70">
                Showing {filteredTasks.length} of {tasks.length} tasks
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {STATUS_FILTERS.map((filter) => {
              const active = statusFilter === filter.value;
              return (
                <button
                  key={filter.value}
                  type="button"
                  onClick={() => {
                    setStatusFilter(filter.value);
                    setPage(1);
                  }}
                  className={`min-h-[38px] rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'border-[#0B2545] bg-[#0B2545] text-white'
                      : 'border-[#B7C8E1] bg-white text-[#0B1C30] hover:bg-[#EAF1FF]'
                  }`}
                >
                  {filter.label}
                </button>
              );
            })}
          </div>
        </div>
      </Card>

      {/* Task Cards (Mobile-first Grid) */}
      <section className="space-y-3">
        <h2 className="text-sm font-bold text-[#0B1C30]">Task Cards</h2>

        {pagedTasks.length === 0 ? (
          <Card className="p-8 text-center text-xs text-[#0B1C30]/65">
            No assigned tasks match the selected status filter or search query.
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {pagedTasks.map((task) => {
              const actions = getAssignmentActionButtons(
                task.taskStatus,
                task.incidentStatus
              );
              const canInspect =
                task.taskStatus !== 'COMPLETED' && task.taskStatus !== 'CANCELLED';

              return (
                <Card
                  key={task.id}
                  className="flex flex-col justify-between p-5 transition hover:border-[#B7C8E1]"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[#134074]">
                          {task.incidentCode}
                        </span>
                        <Badge variant="mint">{task.categoryLabel}</Badge>
                      </div>
                      <StatusBadge status={task.priority} />
                    </div>

                    <h3 className="mt-2.5 line-clamp-2 text-sm font-bold text-[#0B1C30]">
                      {task.description}
                    </h3>

                    <p className="mt-1.5 flex items-start gap-1.5 text-xs text-[#0B1C30]/75">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#134074]" />
                      <span>
                        {task.address} ({task.localityName})
                      </span>
                    </p>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#0B1C30]/65">
                      <span>Assigned: {task.assignedDate}</span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <StatusBadge status={task.taskStatus} />
                        {task.incidentStatus && (
                          <StatusBadge status={task.incidentStatus} />
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2 border-t border-[#B7C8E1] pt-3">
                    {actions.slice(0, 2).map((action) => {
                      const Icon = ACTION_ICON[action.status] || Play;
                      const isBusy = busyTaskKey === `${task.id}-${action.status}`;
                      return (
                        <Button
                          key={action.status}
                          type="button"
                          size="sm"
                          variant={action.variant}
                          disabled={Boolean(busyTaskKey)}
                          className="min-h-[42px] flex-1"
                          onClick={() => handleAction(task, action)}
                        >
                          <Icon className="h-4 w-4" />
                          {isBusy ? 'Updating...' : action.label}
                        </Button>
                      );
                    })}

                    <Link
                      href={`/ground-team/incidents/${task.incidentId}`}
                      className="flex-1"
                    >
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        className="min-h-[42px] w-full"
                      >
                        <Eye className="h-4 w-4" />
                        View Details
                      </Button>
                    </Link>

                    {canInspect && (
                      <Link
                        href={`/ground-team/inspection?assignmentId=${task.id}`}
                        className="flex-1 sm:flex-none"
                      >
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          className="min-h-[42px] w-full border border-[#B7C8E1]"
                        >
                          <Wrench className="h-4 w-4" />
                          Inspect
                        </Button>
                      </Link>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      {/* Structured Task Table (Desktop / Tablet) */}
      <Card className="p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-[#0B1C30]">
              Assigned Task Table
            </h2>
            <p className="text-xs text-[#0B1C30]/65">
              Complete tabular overview of tasks assigned to your account
            </p>
          </div>
          <Badge variant="mint">{filteredTasks.length} Matching</Badge>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#B7C8E1]/60 text-[11px] font-bold uppercase tracking-wider text-[#134074]">
                <th className="py-2.5 pr-4">Incident ID</th>
                <th className="py-2.5 pr-4">Category</th>
                <th className="py-2.5 pr-4">Location</th>
                <th className="py-2.5 pr-4">Assigned Date</th>
                <th className="py-2.5 pr-4">Priority</th>
                <th className="py-2.5 pr-4">Status</th>
                <th className="py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#B7C8E1]/60">
              {pagedTasks.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-6 text-center text-xs text-[#0B1C30]/60">
                    No tasks found.
                  </td>
                </tr>
              ) : (
                pagedTasks.map((task) => (
                  <tr key={task.id} className="hover:bg-[#EAF1FF]">
                    <td className="py-3 pr-4 font-mono font-bold text-[#134074]">
                      {task.incidentCode}
                    </td>
                    <td className="py-3 pr-4 font-medium text-[#0B1C30]">
                      {task.categoryLabel}
                    </td>
                    <td className="py-3 pr-4 text-[#0B1C30]/80">
                      <span className="block font-medium text-[#0B1C30]">
                        {task.address}
                      </span>
                      <span className="text-[11px] text-[#0B1C30]/60">
                        {task.localityName}
                      </span>
                    </td>
                    <td className="py-3 pr-4 text-[#0B1C30]/75">
                      {task.assignedDate}
                    </td>
                    <td className="py-3 pr-4">
                      <StatusBadge status={task.priority} />
                    </td>
                    <td className="py-3 pr-4">
                      <StatusBadge status={task.taskStatus} />
                    </td>
                    <td className="py-3 text-right">
                      <Link href={`/ground-team/incidents/${task.incidentId}`}>
                        <Button variant="secondary" size="sm">
                          View details
                        </Button>
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          page={safePage}
          totalPages={totalPages}
          totalItems={filteredTasks.length}
          onPageChange={setPage}
        />
      </Card>
    </DataStateView>
  );
}

export default function GroundTeamMyTasksPage() {
  const { user } = useGroundTeamAuth();

  return (
    <GroundTeamShell
      activeItemId="my-tasks"
      title="My Tasks"
      breadcrumbs={[{ label: 'My Tasks' }]}
      headerRightSlot={
        user?.name ? <Badge variant="teal">Assigned to {user.name}</Badge> : null
      }
    >
      <MyTasksContent />
    </GroundTeamShell>
  );
}
