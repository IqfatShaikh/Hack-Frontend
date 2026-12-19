'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  CheckCircle2,
  ClipboardList,
  Clock,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import { ActivityFeed, BentoGaugeCard, ChartCard, StatCard } from '../../components/dashboard/index.js';
import { Badge, Button, Card, DataStateView, StatusBadge } from '../../components/ui/index.js';
import { analyticsService } from '../../features/analytics/analyticsService.js';
import { assignmentService } from '../../features/assignments/assignmentService.js';
import { useGroundTeamAuth } from '../../features/ground-team/GroundTeamAuthContext.jsx';
import { GroundTeamShell } from '../../features/ground-team/GroundTeamShell.jsx';
import {
  formatDateTime,
  isActiveTaskStatus,
  normalizeAssignmentRecord,
} from '../../features/ground-team/groundTeamFormatters.js';
import { notificationService } from '../../features/notifications/notificationService.js';
import { getUserErrorMessage } from '../../lib/apiError.js';
import {
  createInitialDataState,
  DATA_SOURCE,
  DATA_STATUS,
  toErrorState,
  toLoadingState,
} from '../../lib/dataState.js';

function GroundTeamOverviewContent() {
  const { user, refreshUnreadCount } = useGroundTeamAuth();
  const [state, setState] = useState(() =>
    createInitialDataState({ source: DATA_SOURCE.LIVE_API })
  );

  const loadDashboard = useCallback(async () => {
    setState((prev) => toLoadingState(prev));
    try {
      const [overviewRes, performanceRes, assignmentsRes, notificationsRes] =
        await Promise.allSettled([
          analyticsService.getGroundTeamOverview(),
          analyticsService.getGroundTeamPerformance(),
          assignmentService.listAssignments(),
          notificationService.listNotifications({ limit: 3 }),
        ]);

      if (overviewRes.status === 'rejected' && assignmentsRes.status === 'rejected') {
        throw overviewRes.reason;
      }

      const rawAssignments =
        assignmentsRes.status === 'fulfilled'
          ? assignmentsRes.value?.data?.assignments || []
          : [];
      const normalizedTasks = rawAssignments.map(normalizeAssignmentRecord).filter(Boolean);

      setState({
        status: DATA_STATUS.SUCCESS,
        source: DATA_SOURCE.LIVE_API,
        error: null,
        data: {
          overview:
            overviewRes.status === 'fulfilled' ? overviewRes.value?.data?.summary || {} : {},
          performance:
            performanceRes.status === 'fulfilled'
              ? performanceRes.value?.data?.performance || {}
              : {},
          tasks: normalizedTasks,
          notifications:
            notificationsRes.status === 'fulfilled'
              ? notificationsRes.value?.data?.notifications || []
              : [],
        },
        lastUpdatedAt: new Date().toISOString(),
      });
      refreshUnreadCount();
    } catch (err) {
      setState((prev) => toErrorState(err, prev));
    }
  }, [refreshUnreadCount]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const dashboard = state.data;
  const tasks = useMemo(() => dashboard?.tasks || [], [dashboard?.tasks]);
  const summaryAssignments = dashboard?.overview?.assignments || {};
  const summaryIncidents = dashboard?.overview?.incidents || {};
  const performance = dashboard?.performance || {};
  const notifications = dashboard?.notifications || [];

  const totalAssigned = Number(summaryAssignments.totalTasks ?? tasks.length);
  const pendingCount = Number(
    summaryAssignments.pendingTasks ??
      tasks.filter((t) => t.taskStatus === 'ASSIGNED').length
  );
  const inProgressCount = Number(
    (summaryAssignments.acceptedTasks ?? 0) + (summaryAssignments.inProgressTasks ?? 0) ||
      tasks.filter(
        (t) =>
          t.taskStatus === 'ACCEPTED' ||
          t.taskStatus === 'EN_ROUTE' ||
          t.taskStatus === 'ON_SITE'
      ).length
  );
  const completedCount = Number(
    summaryAssignments.completedTasks ??
      tasks.filter((t) => t.taskStatus === 'COMPLETED').length
  );
  const awaitingVerificationCount = Number(summaryIncidents.awaitingVerification ?? 0);

  const activeQueue = useMemo(
    () => tasks.filter((t) => isActiveTaskStatus(t.taskStatus)).slice(0, 4),
    [tasks]
  );

  const priorityIncidents = useMemo(
    () =>
      tasks
        .filter(
          (t) =>
            (t.priority === 'CRITICAL' || t.priority === 'HIGH') &&
            t.taskStatus !== 'COMPLETED' &&
            t.taskStatus !== 'CANCELLED'
        )
        .slice(0, 4),
    [tasks]
  );

  const chartData = useMemo(() => {
    const byDate = new Map();
    for (const task of tasks) {
      const dayKey = task.assignedDate || 'Recent';
      if (!byDate.has(dayKey)) {
        byDate.set(dayKey, { day: dayKey, assigned: 0, completed: 0 });
      }
      const entry = byDate.get(dayKey);
      entry.assigned += 1;
      if (task.taskStatus === 'COMPLETED') {
        entry.completed += 1;
      }
    }
    const items = Array.from(byDate.values()).slice(0, 7).reverse();
    return items.length > 0 ? items : [{ day: 'Today', assigned: 0, completed: 0 }];
  }, [tasks]);

  const activityItems = useMemo(
    () =>
      tasks.slice(0, 5).map((task) => ({
        id: `act-${task.id}`,
        title: `${task.incidentCode} • ${task.categoryLabel}`,
        description: `Task ${task.taskStatus.replace(/_/g, ' ')} at ${task.address}`,
        timestamp: task.completedAtFormatted !== '—' ? task.completedAtFormatted : task.assignedAtFormatted,
        status: task.taskStatus,
      })),
    [tasks]
  );

  const taskCompletionRate =
    totalAssigned > 0 ? Math.round((completedCount / totalAssigned) * 100) : 0;

  return (
    <DataStateView
      status={state.status}
      error={state.error}
      onRetry={loadDashboard}
    >
      {/* Top 4 KPI Bento Strip */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Assigned"
          value={totalAssigned}
          subtitle={`${awaitingVerificationCount} awaiting verification`}
          icon={ClipboardList}
          tone="navy"
          trend={user?.locality?.name || 'Assigned'}
          trendDirection="neutral"
        />
        <StatCard
          label="Pending Acceptance"
          value={pendingCount}
          subtitle="Newly assigned tasks"
          icon={Clock}
          tone="coral"
          trend="Action Needed"
          trendDirection={pendingCount > 0 ? 'up' : 'neutral'}
        />
        <StatCard
          label="In Progress"
          value={inProgressCount}
          subtitle="Accepted, en route, or on site"
          icon={Wrench}
          tone="sky"
          trend="Active"
          trendDirection="neutral"
        />
        <StatCard
          label="Completed Tasks"
          value={completedCount}
          subtitle={`${summaryIncidents.resolved ?? 0} verified resolved`}
          icon={CheckCircle2}
          tone="teal"
          trend="Live Sync"
          trendDirection="up"
        />
      </section>

      {/* Primary 12-Col Bento Mosaic */}
      <section className="grid gap-5 lg:grid-cols-12">
        <BentoGaugeCard
          className="lg:col-span-4"
          title="Field Completion Rate"
          subtitle={`Assigned scope: ${user?.locality?.name || 'Locality'}`}
          badgeText="Live Field"
          percentage={taskCompletionRate}
          centerLabel="Completed"
          leftLabel="Active Queue"
          leftValue={pendingCount + inProgressCount}
          rightLabel="Avg Hours"
          rightValue={
            performance.averageCompletionHours != null
              ? `${performance.averageCompletionHours}h`
              : '—'
          }
          footerActionLabel="Open My Tasks"
          footerActionHref="/ground-team/my-tasks"
        />

        <div className="flex flex-col gap-5 lg:col-span-4">
          <ChartCard
            title="Daily Task Output"
            subtitle="Completed vs assigned by date"
            badgeText="Live"
            chartType="bar"
            height={175}
            data={chartData}
            xKey="day"
            dataKey="completed"
            secondaryDataKey="assigned"
          />
          <Card className="flex flex-1 flex-col justify-between p-5">
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#134074]" />
              <div>
                <p className="text-xs font-bold text-[#0B2545]">
                  Assigned Field Scope — {user?.name || 'Ground Team'}
                </p>
                <p className="mt-0.5 text-[11px] text-[#38485D]">
                  Scoped strictly to your active tasks. {awaitingVerificationCount} awaiting verification.
                </p>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button variant="secondary" size="sm" onClick={loadDashboard}>
                <RefreshCw className="h-3.5 w-3.5" />
                Refresh
              </Button>
              <Link href="/ground-team/inspection">
                <Button variant="primary" size="sm">
                  <Wrench className="h-3.5 w-3.5" />
                  Log Inspection
                </Button>
              </Link>
            </div>
          </Card>
        </div>

        <ChartCard
          className="lg:col-span-4"
          variant="navy"
          title="Task Completion Curve"
          subtitle="Live task turnaround trajectory"
          badgeText="Scoped"
          chartType="line"
          height={295}
          data={chartData}
          xKey="day"
          dataKey="completed"
          secondaryDataKey="assigned"
        />
      </section>

      {/* Active Queue & Priority Incidents */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="p-5 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold text-[#0B1C30]">
                Active Field Queue
              </h2>
              <p className="text-xs text-[#0B1C30]/65">
                Current active assignments requiring inspection or field action
              </p>
            </div>
            <Link
              href="/ground-team/my-tasks"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#134074] hover:underline"
            >
              All Tasks
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {activeQueue.length === 0 ? (
            <div className="rounded-xl border border-[#B7C8E1] bg-[#F4F8FC] p-6 text-center text-xs text-[#0B1C30]/70">
              No active field tasks pending right now. Check{' '}
              <Link href="/ground-team/repair-history" className="font-semibold text-[#134074] underline">
                Repair History
              </Link>{' '}
              for completed assignments.
            </div>
          ) : (
            <div className="space-y-3">
              {activeQueue.map((task) => (
                <div
                  key={task.id}
                  className="rounded-xl border border-[#B7C8E1] bg-[#EAF1FF] p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[#134074]">
                        {task.incidentCode}
                      </span>
                      <StatusBadge status={task.priority} />
                      <StatusBadge status={task.taskStatus} />
                    </div>
                    <span className="text-[11px] font-medium text-[#0B1C30]/65">
                      Assigned {task.assignedDate}
                    </span>
                  </div>

                  <h3 className="mt-2 text-sm font-bold text-[#0B1C30]">
                    {task.categoryLabel}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-xs text-[#0B1C30]/75">
                    {task.description}
                  </p>
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs text-[#0B1C30]/75">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-[#134074]" />
                    {task.address} ({task.localityName})
                  </p>

                  <div className="mt-3 flex flex-wrap gap-2">
                    <Link
                      href={`/ground-team/incidents/${task.incidentId}`}
                      className="flex-1 sm:flex-none"
                    >
                      <Button variant="secondary" size="sm" className="min-h-[40px] w-full">
                        Incident Details
                      </Button>
                    </Link>
                    <Link
                      href={`/ground-team/inspection?assignmentId=${task.id}`}
                      className="flex-1 sm:flex-none"
                    >
                      <Button variant="primary" size="sm" className="min-h-[40px] w-full">
                        <Wrench className="h-3.5 w-3.5" />
                        Inspect
                      </Button>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Priority Incidents */}
        <Card className="p-5 lg:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-bold text-[#0B1C30]">
                Priority Assigned Incidents
              </h2>
              <p className="text-xs text-[#0B1C30]/65">
                CRITICAL and HIGH priority assignments requiring rapid response
              </p>
            </div>
            <AlertTriangle className="h-5 w-5 text-amber-600" />
          </div>

          {priorityIncidents.length === 0 ? (
            <div className="rounded-xl border border-[#B7C8E1] bg-[#F4F8FC] p-6 text-center text-xs text-[#0B1C30]/70">
              No active CRITICAL or HIGH priority assignments in your queue.
            </div>
          ) : (
            <div className="space-y-3">
              {priorityIncidents.map((inc) => (
                <Link
                  key={inc.id}
                  href={`/ground-team/incidents/${inc.incidentId}`}
                  className="block rounded-xl border border-amber-200/80 bg-amber-50/45 p-3.5 transition hover:border-[#B7C8E1]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-[#134074]">
                      {inc.incidentCode} • {inc.categoryLabel}
                    </span>
                    <StatusBadge status={inc.priority} />
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-xs font-semibold text-[#0B1C30]">
                    {inc.description}
                  </p>
                  <p className="mt-1 text-[11px] text-[#0B1C30]/70">{inc.address}</p>
                  <div className="mt-2 flex items-center justify-between text-[11px] text-[#134074]">
                    <span>Assigned by {inc.assignedByName}</span>
                    <span className="font-semibold">Open →</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Recent Updates + Notifications */}
      <div className="grid gap-6 lg:grid-cols-12">
        <ActivityFeed
          title="Recent Assignment Updates"
          subtitle="Latest assigned, active, and completed tasks"
          items={activityItems}
          className="lg:col-span-7"
        />

        <Card className="p-5 lg:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-[#0B1C30]">
              Notifications
            </h2>
            <Link
              href="/ground-team/notifications"
              className="text-xs font-semibold text-[#134074] hover:underline"
            >
              View all
            </Link>
          </div>

          {notifications.length === 0 ? (
            <p className="text-xs text-[#0B1C30]/65">No notifications yet.</p>
          ) : (
            <div className="space-y-2.5">
              {notifications.map((note) => (
                <div
                  key={note.id}
                  className={`rounded-xl border p-3 ${
                    note.isRead
                      ? 'border-[#B7C8E1] bg-white'
                      : 'border-[#B7C8E1] bg-[#EAF1FF]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-[#134074]">
                      <Bell className="h-3 w-3" />
                      {String(note.eventType || 'SYSTEM').replace(/_/g, ' ')}
                    </span>
                    {!note.isRead && (
                      <span className="h-2 w-2 rounded-full bg-[#0B2545]" />
                    )}
                  </div>
                  <p className="mt-1 text-xs font-semibold text-[#0B1C30]">{note.title}</p>
                  <p className="mt-1 text-[11px] text-[#0B1C30]/60">
                    {formatDateTime(note.createdAt)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </DataStateView>
  );
}

export default function GroundTeamOverviewPage() {
  const { user } = useGroundTeamAuth();

  return (
    <GroundTeamShell
      activeItemId="overview"
      title="Field Overview"
      breadcrumbs={[{ label: 'Overview' }]}
      headerRightSlot={
        <div className="flex items-center gap-2">
          {user?.locality?.name && (
            <Badge variant="mint" className="hidden sm:inline-flex">
              {user.locality.name}
            </Badge>
          )}
          <Link href="/ground-team/inspection">
            <Button variant="primary" size="sm">
              <Wrench className="h-4 w-4" />
              Log Inspection
            </Button>
          </Link>
        </div>
      }
    >
      <GroundTeamOverviewContent />
    </GroundTeamShell>
  );
}
