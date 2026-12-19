'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Bot,
  Building2,
  ClipboardList,
  Clock,
  Radio,
  RefreshCw,
  ShieldAlert,
  Truck,
  Users,
  Wrench,
} from 'lucide-react';
import {
  ActivityFeed,
  BentoGaugeCard,
  ChartCard,
  StatCard,
} from '../../../components/dashboard/index.js';
import { Badge, Button, Card, DataStateView, StatusBadge } from '../../../components/ui/index.js';
import { AdminShell } from '../../../features/admin/AdminShell.jsx';
import { useAdminAuth } from '../../../features/admin/AdminAuthContext.jsx';
import {
  buildAdminCategoryChart,
  buildOfficerWorkloadList,
  buildTimeSeriesChartRows,
  formatDateShort,
  formatDateTime,
  normalizeAdminIncident,
} from '../../../features/admin/adminFormatters.js';
import { aiAnalysisService } from '../../../features/ai-analysis/aiAnalysisService.js';
import { analyticsService } from '../../../features/analytics/analyticsService.js';
import { assignmentService } from '../../../features/assignments/assignmentService.js';
import { incidentService } from '../../../features/incidents/incidentService.js';
import { sensorService } from '../../../features/sensors/sensorService.js';
import { tankerService } from '../../../features/tankers/tankerService.js';
import { userService } from '../../../features/users/userService.js';
import { getUserErrorMessage } from '../../../lib/apiError.js';
import {
  createInitialDataState,
  DATA_SOURCE,
  DATA_STATUS,
  toErrorState,
  toLoadingState,
} from '../../../lib/dataState.js';

const INITIAL_DATA = {
  overview: null,
  incidentAnalytics: null,
  localityComparison: [],
  waterAnalytics: null,
  trends: null,
  users: [],
  incidents: [],
  assignments: [],
  bookings: [],
  activity: [],
  pendingAi: [],
  readiness: null,
};

export default function AdminOverviewPage() {
  const { isAuthenticated } = useAdminAuth();
  const [state, setState] = useState(() =>
    createInitialDataState({ data: INITIAL_DATA, source: DATA_SOURCE.LIVE_API })
  );

  const loadDashboard = useCallback(async () => {
    setState((prev) => toLoadingState(prev));
    try {
      const coreResults = await Promise.allSettled([
        analyticsService.getAdminOverview(),
        analyticsService.getAdminIncidents({ bucket: 'week' }),
        analyticsService.getAdminLocalities(),
        analyticsService.getAdminTrends({ bucket: 'day' }),
      ]);

      const [ovRes, incAnaRes, locCmpRes, trendsRes] = coreResults;

      if (ovRes.status === 'rejected') {
        throw ovRes.reason;
      }

      const stageOneData = {
        ...INITIAL_DATA,
        overview: ovRes.value?.data?.summary || null,
        incidentAnalytics: incAnaRes.status === 'fulfilled' ? incAnaRes.value?.data : null,
        localityComparison:
          locCmpRes.status === 'fulfilled' ? locCmpRes.value?.data?.localities || [] : [],
        trends: trendsRes.status === 'fulfilled' ? trendsRes.value?.data : null,
      };

      setState({
        status: DATA_STATUS.SUCCESS,
        source: DATA_SOURCE.LIVE_API,
        data: stageOneData,
        error: null,
        lastUpdated: new Date().toISOString(),
      });

      const secondaryResults = await Promise.allSettled([
        analyticsService.getAdminWater(),
        userService.listUsers(),
        incidentService.listIncidents({ limit: 20 }),
        assignmentService.listAssignments({ limit: 25 }),
        tankerService.listBookings({ limit: 20 }),
        sensorService.getMonitoringActivity({ limit: 12 }),
        aiAnalysisService.listAnalyses({ reviewStatus: 'PENDING' }),
        analyticsService.getSystemReadiness(),
      ]);

      const [waterRes, usersRes, incRes, asgRes, bkRes, actRes, aiRes, readyRes] =
        secondaryResults;

      setState((prev) => ({
        ...prev,
        status: DATA_STATUS.SUCCESS,
        source: DATA_SOURCE.LIVE_API,
        data: {
          ...(prev.data || stageOneData),
          waterAnalytics: waterRes.status === 'fulfilled' ? waterRes.value?.data : null,
          users: usersRes.status === 'fulfilled' ? usersRes.value?.data?.users || [] : [],
          incidents:
            incRes.status === 'fulfilled'
              ? (incRes.value?.data?.incidents || []).map(normalizeAdminIncident)
              : [],
          assignments:
            asgRes.status === 'fulfilled' ? asgRes.value?.data?.assignments || [] : [],
          bookings: bkRes.status === 'fulfilled' ? bkRes.value?.data?.bookings || [] : [],
          activity: actRes.status === 'fulfilled' ? actRes.value?.data?.activity || [] : [],
          pendingAi: aiRes.status === 'fulfilled' ? aiRes.value?.data?.analyses || [] : [],
          readiness: readyRes.status === 'fulfilled' ? readyRes.value?.data : null,
        },
        error: null,
        lastUpdated: new Date().toISOString(),
      }));
    } catch (err) {
      setState((prev) => toErrorState(err, prev));
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      loadDashboard();
    }
  }, [isAuthenticated, loadDashboard]);

  const data = state.data || INITIAL_DATA;
  const summary = data.overview || {};
  const userSummary = summary.users || {};
  const incSummary = summary.incidents || {};
  const tankerSummary = summary.tankers || {};
  const sensorSummary = summary.sensors || {};
  const alertSummary = summary.alerts || {};

  const groundOfficers = useMemo(
    () => buildOfficerWorkloadList(data.users, data.assignments),
    [data.assignments, data.users]
  );

  const activeOfficersCount = groundOfficers.filter((o) => o.isActive !== false).length;

  const monthlyIncidentChart = useMemo(() => {
    const rep = data.trends?.reportedOverTime || data.incidentAnalytics?.reportedOverTime;
    const res = data.trends?.resolvedOverTime || data.incidentAnalytics?.resolvedOverTime;
    return buildTimeSeriesChartRows(rep, res);
  }, [data.incidentAnalytics, data.trends]);

  const categoryChart = useMemo(
    () => buildAdminCategoryChart(data.incidentAnalytics?.byType || incSummary.byType || {}),
    [data.incidentAnalytics?.byType, incSummary.byType]
  );

  const localityChart = useMemo(
    () =>
      (data.localityComparison || []).map((loc) => ({
        locality: loc.name || loc.localityName || `Loc ${loc.id}`,
        incidents: Number(loc.totalIncidents ?? loc.incidentsCount ?? 0),
        resolved: Number(loc.resolvedIncidents ?? 0),
        pending: Number(loc.pendingIncidents ?? loc.openIncidents ?? 0),
      })),
    [data.localityComparison]
  );

  const userGrowthChart = useMemo(() => {
    const buckets = new Map();
    const sorted = [...(data.users || [])].sort(
      (a, b) => new Date(a.createdAt || 0) - new Date(b.createdAt || 0)
    );
    let running = 0;
    for (const u of sorted) {
      running += 1;
      const label = formatDateShort(u.createdAt) || 'Account';
      buckets.set(label, { label, users: running });
    }
    return Array.from(buckets.values());
  }, [data.users]);

  const waterQualityChart = useMemo(() => {
    const series = data.waterAnalytics?.qualityByParameter || data.waterAnalytics?.parameters || [];
    if (Array.isArray(series) && series.length > 0) {
      return series.map((item) => ({
        parameter: item.parameter || item.label || 'Metric',
        average: Number(item.average ?? item.value ?? 0),
      }));
    }
    return [];
  }, [data.waterAnalytics]);

  const teamPerformanceChart = useMemo(
    () =>
      groundOfficers.slice(0, 8).map((o) => ({
        officer: o.name.split(' ')[0],
        completed: o.completedCount,
        active: o.activeCount,
      })),
    [groundOfficers]
  );

  const priorityAlerts = useMemo(
    () =>
      data.incidents.filter(
        (i) =>
          (i.priority === 'CRITICAL' || i.priority === 'HIGH') &&
          !['RESOLVED', 'REJECTED'].includes(i.status)
      ),
    [data.incidents]
  );

  const activityItems = useMemo(
    () =>
      (data.activity || []).slice(0, 8).map((item, idx) => ({
        id: item.id || `act-${idx}`,
        title: item.title || item.message || item.eventType || 'System Event',
        description: item.description || item.localityName || 'Platform telemetry update',
        time: formatDateTime(item.createdAt || item.recordedAt || item.timestamp),
        status: item.severity || item.status || 'INFO',
      })),
    [data.activity]
  );

  const adminResolutionRate =
    Number(incSummary.total ?? data.incidents.length) > 0
      ? Math.round(
          (Number(incSummary.resolved ?? 0) /
            Number(incSummary.total ?? data.incidents.length)) *
            100
        )
      : 0;

  return (
    <AdminShell
      activeItemId="overview"
      title="Admin Command Centre"
      headerRightSlot={
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={data.readiness?.database === 'connected' ? 'mint' : 'slate'}>
            {data.readiness?.database === 'connected' ? 'MySQL Live • Connected' : 'Live API'}
          </Badge>
          <Button variant="secondary" size="sm" onClick={loadDashboard} disabled={state.status === DATA_STATUS.LOADING}>
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </Button>
        </div>
      }
    >
      <DataStateView
        status={state.status}
        error={state.error}
        onRetry={loadDashboard}
      >
        {/* A. Primary 12-Col Bento Hero Mosaic */}
        <section className="grid gap-5 lg:grid-cols-12">
          <BentoGaugeCard
            className="lg:col-span-4"
            title="Platform Resolution Rate"
            subtitle={`${Number(summary.totalLocalities ?? localityChart.length)} active localities tracked`}
            badgeText="Live DB"
            percentage={adminResolutionRate}
            centerLabel="Resolved"
            leftLabel="Awaiting Verify"
            leftValue={incSummary.awaitingVerification ?? 0}
            rightLabel="Critical Open"
            rightValue={incSummary.critical ?? 0}
            footerActionLabel="Review All Incidents"
            footerActionHref="/admin/incidents"
          />

          <div className="flex flex-col gap-5 lg:col-span-4">
            <ChartCard
              title="Locality Comparison"
              subtitle="Total vs resolved per zone"
              badgeText="LIVE"
              chartType="bar"
              height={175}
              data={localityChart}
              dataKey="incidents"
              secondaryDataKey="resolved"
              xAxisKey="locality"
            />
            <ChartCard
              title="Incident Trends"
              subtitle="Reported vs resolved volume"
              chartType="area"
              height={175}
              data={monthlyIncidentChart}
              dataKey="reported"
              secondaryDataKey="resolved"
            />
          </div>

          <div className="flex flex-col gap-5 lg:col-span-4">
            <ChartCard
              variant="navy"
              title="User Growth & Adoption"
              subtitle="Registered platform accounts"
              badgeText={`${Number(userSummary.totalUsers ?? data.users.length)} Users`}
              chartType="line"
              height={215}
              data={userGrowthChart}
              dataKey="users"
            />

            <Card className="flex flex-1 flex-col justify-between p-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-sm font-bold text-[#0B2545]">
                  Administrative Shortcuts
                </h2>
                <ClipboardList className="h-4 w-4 text-[#134074]" />
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Link href="/admin/users">
                  <Button variant="primary" size="sm" className="w-full justify-start">
                    <Users className="h-3.5 w-3.5" />
                    Users
                  </Button>
                </Link>
                <Link href="/admin/localities">
                  <Button variant="secondary" size="sm" className="w-full justify-start">
                    <Building2 className="h-3.5 w-3.5 text-[#134074]" />
                    Localities
                  </Button>
                </Link>
                <Link href="/admin/monitoring">
                  <Button variant="secondary" size="sm" className="w-full justify-start">
                    <Activity className="h-3.5 w-3.5 text-[#134074]" />
                    Sensors
                  </Button>
                </Link>
                <Link href="/admin/ai-analysis">
                  <Button variant="secondary" size="sm" className="w-full justify-start">
                    <Bot className="h-3.5 w-3.5 text-[#134074]" />
                    AI Review ({data.pendingAi.length})
                  </Button>
                </Link>
              </div>
            </Card>
          </div>
        </section>

        {/* B. 8 Live KPI Bento Strip */}
        <section className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Total Registered Users"
            value={Number(userSummary.totalUsers ?? data.users.length)}
            subtitle={`${userSummary.totalCitizens ?? 0} Citizens • ${userSummary.totalLocalityHeads ?? 0} Heads • ${userSummary.totalGroundTeam ?? 0} Team`}
            icon={Users}
            tone="navy"
            trend={`${userSummary.totalAdmins ?? 0} Admin`}
            trendDirection="neutral"
          />
          <StatCard
            label="Total Localities"
            value={Number(summary.totalLocalities ?? localityChart.length)}
            subtitle="Registered municipal localities"
            icon={Building2}
            tone="teal"
            trend="Active Zones"
            trendDirection="neutral"
          />
          <StatCard
            label="Total Incidents"
            value={Number(incSummary.total ?? data.incidents.length)}
            subtitle="Cross-locality water incidents"
            icon={AlertTriangle}
            tone="sky"
            trend={`${incSummary.resolved ?? 0} resolved`}
            trendDirection="up"
          />
          <StatCard
            label="Pending / Active Incidents"
            value={Number((incSummary.submitted ?? 0) + (incSummary.underReview ?? 0) + (incSummary.assigned ?? 0) + (incSummary.inProgress ?? 0))}
            subtitle={`${incSummary.awaitingVerification ?? 0} awaiting verification`}
            icon={Clock}
            tone="coral"
            trend={`${incSummary.critical ?? 0} critical`}
            trendDirection={Number(incSummary.critical ?? 0) > 0 ? 'down' : 'neutral'}
          />
          <StatCard
            label="Active Ground Officers"
            value={`${activeOfficersCount}/${groundOfficers.length}`}
            subtitle="Field staff on active roster"
            icon={Wrench}
            tone="navy"
            trend={`${data.assignments.length} assignments`}
            trendDirection="neutral"
          />
          <StatCard
            label="Tanker Bookings"
            value={Number(tankerSummary.totalBookings ?? data.bookings.length)}
            subtitle={`${tankerSummary.availableTankers ?? 0}/${tankerSummary.totalTankers ?? 0} tankers available`}
            icon={Truck}
            tone="teal"
            trend={`${tankerSummary.deliveredBookings ?? 0} delivered`}
            trendDirection="up"
          />
          <StatCard
            label="Active IoT Sensors"
            value={`${sensorSummary.activeSensors ?? 0}/${sensorSummary.totalSensors ?? 0}`}
            subtitle={`${summary.readings?.totalReadings ?? 0} recorded readings`}
            icon={Radio}
            tone="sky"
            trend={`${sensorSummary.simulatedSensors ?? 0} simulated`}
            trendDirection="neutral"
          />
          <StatCard
            label="Active Sensor Alerts"
            value={Number(alertSummary.activeAlerts ?? 0)}
            subtitle={`${alertSummary.criticalAlerts ?? 0} critical • ${data.pendingAi.length} AI pending`}
            icon={ShieldAlert}
            tone="coral"
            trend={Number(alertSummary.criticalAlerts ?? 0) > 0 ? 'Attention' : 'Nominal'}
            trendDirection={Number(alertSummary.criticalAlerts ?? 0) > 0 ? 'down' : 'up'}
          />
        </section>

        {/* C. Secondary Analytics Charts */}
        <section className="mt-6 grid gap-5 lg:grid-cols-12">
          <ChartCard
            className="lg:col-span-4"
            title="Incident Categories"
            subtitle="Live breakdown by backend category"
            badgeText="LIVE"
            chartType="bar"
            data={categoryChart}
            dataKey="count"
            xAxisKey="category"
          />
          <ChartCard
            className="lg:col-span-4"
            title="Ground Team Workload"
            subtitle="Completed vs active assignments"
            badgeText="LIVE"
            chartType="bar"
            data={teamPerformanceChart}
            dataKey="completed"
            secondaryDataKey="active"
            xAxisKey="officer"
          />
          {waterQualityChart.length > 0 ? (
            <ChartCard
              className="lg:col-span-4"
              title="Telemetry Averages"
              subtitle="Aggregated water sensor readings"
              badgeText="TELEMETRY"
              chartType="bar"
              data={waterQualityChart}
              dataKey="average"
              xAxisKey="parameter"
            />
          ) : (
            <Card className="flex flex-col justify-between p-5 lg:col-span-4">
              <div>
                <h2 className="font-display text-base font-bold text-[#0B2545]">
                  Fleet &amp; Reports
                </h2>
                <p className="mt-1 text-xs text-[#38485D]">
                  Export live operational reports or manage tanker fleet dispatches.
                </p>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2.5 text-center text-xs">
                <div className="rounded-2xl border border-[#E2ECF7] bg-[#F4F8FC] p-3">
                  <p className="text-[11px] text-[#38485D]">Active Tankers</p>
                  <p className="mt-0.5 text-lg font-bold text-[#0B2545]">{tankerSummary.dispatchedTankers ?? 0}</p>
                </div>
                <div className="rounded-2xl border border-[#E2ECF7] bg-[#F4F8FC] p-3">
                  <p className="text-[11px] text-[#38485D]">Delivered</p>
                  <p className="mt-0.5 text-lg font-bold text-[#134074]">{tankerSummary.deliveredBookings ?? 0}</p>
                </div>
              </div>
              <Link href="/admin/reports" className="mt-4">
                <Button variant="primary" size="sm" className="w-full justify-center">
                  <BarChart3 className="h-4 w-4" />
                  Generate Reports
                </Button>
              </Link>
            </Card>
          )}
        </section>

        {/* D. Priority Incidents + Recent Activity */}
        <section className="mt-6 grid gap-6 lg:grid-cols-12">
          <Card className="p-5 lg:col-span-7">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-bold text-[#0B1C30]">
                High &amp; Critical Active Incidents
              </h2>
              <Link href="/admin/incidents" className="text-xs font-semibold text-[#134074] hover:underline">
                View All Incidents
              </Link>
            </div>
            <div className="mt-4 space-y-2.5">
              {priorityAlerts.length === 0 ? (
                <p className="rounded-xl border border-dashed border-[#B7C8E1] p-4 text-center text-xs text-[#38485D]">
                  No open HIGH or CRITICAL incidents at the moment.
                </p>
              ) : (
                priorityAlerts.slice(0, 6).map((inc) => (
                  <Link
                    key={inc.id}
                    href={`/admin/incidents/${inc.id}`}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#DCEAF7] bg-[#F4F8FC] p-3 transition hover:border-[#5B9BD5]"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[#0B2545]">{inc.incidentCode}</span>
                        <Badge variant="mint">{inc.localityName}</Badge>
                      </div>
                      <p className="mt-1 text-xs font-semibold text-[#0B1C30]">{inc.categoryLabel}</p>
                      <p className="text-[11px] text-[#38485D]">{inc.address}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={inc.priority} />
                      <StatusBadge status={inc.status} />
                    </div>
                  </Link>
                ))
              )}
            </div>
          </Card>

          <ActivityFeed
            className="lg:col-span-5"
            title="Live Monitoring Activity"
            items={activityItems}
          />
        </section>
      </DataStateView>
    </AdminShell>
  );
}
