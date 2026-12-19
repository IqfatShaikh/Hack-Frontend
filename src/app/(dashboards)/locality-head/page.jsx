'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Clock,
  Droplets,
  Info,
  RefreshCw,
  ShieldAlert,
  Truck,
  UserPlus,
  Users,
} from 'lucide-react';
import { ActivityFeed, BentoGaugeCard, ChartCard, StatCard } from '../../../components/dashboard/index.js';
import { MapCard } from '../../../components/maps/index.js';
import {
  Badge,
  Button,
  Card,
  DataStateView,
  StatusBadge,
} from '../../../components/ui/index.js';
import { analyticsService } from '../../../features/analytics/analyticsService.js';
import { assignmentService } from '../../../features/assignments/assignmentService.js';
import { incidentService } from '../../../features/incidents/incidentService.js';
import { useLocalityHeadAuth } from '../../../features/locality-head/LocalityHeadAuthContext.jsx';
import { LocalityHeadShell } from '../../../features/locality-head/LocalityHeadShell.jsx';
import {
  buildLocalityCategoryChart,
  buildLocalityStatusChart,
  buildOfficerWorkloadList,
  buildTimeSeriesChartRows,
  classifySensorAlertSeverity,
  formatDateTime,
  normalizeLocalityIncident,
} from '../../../features/locality-head/localityHeadFormatters.js';
import { sensorService } from '../../../features/sensors/sensorService.js';
import { userService } from '../../../features/users/userService.js';
import {
  createInitialDataState,
  DATA_SOURCE,
  DATA_STATUS,
  toErrorState,
  toLoadingState,
} from '../../../lib/dataState.js';

function LocalityHeadOverviewContent() {
  const { localityId, localityName, refreshUnreadCount } = useLocalityHeadAuth();
  const [state, setState] = useState(() =>
    createInitialDataState({ source: DATA_SOURCE.LIVE_API })
  );

  const loadOverview = useCallback(async () => {
    setState((prev) => toLoadingState(prev));
    try {
      const [
        overviewRes,
        incidentStatsRes,
        incidentsRes,
        assignmentsRes,
        membersRes,
        sensorsRes,
        alertsRes,
      ] = await Promise.allSettled([
        analyticsService.getLocalityOverview(),
        analyticsService.getLocalityIncidents(),
        incidentService.listIncidents({ limit: 8 }),
        assignmentService.listAssignments(),
        localityId
          ? userService.getLocalityMembers(localityId)
          : Promise.resolve({ data: { users: [] } }),
        sensorService.listSensors(),
        sensorService.listSensorAlerts({ limit: 20 }),
      ]);

      if (overviewRes.status === 'rejected' && incidentsRes.status === 'rejected') {
        throw overviewRes.reason;
      }

      const overview =
        overviewRes.status === 'fulfilled' ? overviewRes.value?.data?.summary || {} : {};
      const incidentStats =
        incidentStatsRes.status === 'fulfilled' ? incidentStatsRes.value?.data || {} : {};
      const incidents =
        incidentsRes.status === 'fulfilled'
          ? (incidentsRes.value?.data?.incidents || [])
              .map(normalizeLocalityIncident)
              .filter(Boolean)
          : [];
      const assignments =
        assignmentsRes.status === 'fulfilled'
          ? assignmentsRes.value?.data?.assignments || []
          : [];
      const members =
        membersRes.status === 'fulfilled' ? membersRes.value?.data?.users || [] : [];
      const sensors =
        sensorsRes.status === 'fulfilled' ? sensorsRes.value?.data?.sensors || [] : [];
      const alerts =
        alertsRes.status === 'fulfilled' ? alertsRes.value?.data?.alerts || [] : [];

      setState({
        status: DATA_STATUS.SUCCESS,
        source: DATA_SOURCE.LIVE_API,
        error: null,
        data: {
          overview,
          incidentStats,
          incidents,
          assignments,
          officers: buildOfficerWorkloadList(members, assignments),
          sensors,
          alerts,
        },
        lastUpdatedAt: new Date().toISOString(),
      });
      refreshUnreadCount();
    } catch (err) {
      setState((prev) => toErrorState(err, prev));
    }
  }, [localityId, refreshUnreadCount]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const data = state.data;
  const overview = data?.overview || {};
  const incSummary = data?.incidentStats?.summary || {};
  const incDist = data?.incidentStats?.distributions || {};
  const incCharts = data?.incidentStats?.charts || {};
  const resMetrics = data?.incidentStats?.resolutionMetrics || {};

  const totalIncidents = Number(incSummary.totalIncidents ?? 0);
  const pendingComplaints = Number(
    (incSummary.submitted ?? 0) + (incSummary.underReview ?? 0)
  );
  const activeAssignments = Number(
    (incSummary.assigned ?? 0) +
      (incSummary.inProgress ?? 0) +
      (incSummary.awaitingVerification ?? 0)
  );
  const completedRepairs = Number(overview.resolvedIncidents ?? 0);
  const officers = data?.officers || [];
  const activeOfficersCount = officers.filter((o) => o.isActive !== false).length;
  const pendingTankerBookings = Number(overview.pendingTankerBookings ?? 0);
  const activeAlertsCount = Number(overview.activeSensorAlerts ?? 0);

  const trendChartRows = useMemo(
    () =>
      buildTimeSeriesChartRows(
        incCharts.reportedOverTime,
        incCharts.resolvedOverTime
      ),
    [incCharts.reportedOverTime, incCharts.resolvedOverTime]
  );

  const categoryChartRows = useMemo(
    () => buildLocalityCategoryChart(incDist.byType),
    [incDist.byType]
  );

  const statusChartRows = useMemo(
    () => buildLocalityStatusChart(incDist.byStatus),
    [incDist.byStatus]
  );

  const officerChartRows = useMemo(
    () =>
      officers.map((o) => ({
        officer: o.name.split(' ')[0],
        completed: o.completedCount,
        active: o.activeCount,
      })),
    [officers]
  );

  const mapMarkers = useMemo(() => {
    const incMarkers = (data?.incidents || [])
      .filter(
        (inc) =>
          inc.latitude != null &&
          inc.longitude != null &&
          Number.isFinite(Number(inc.latitude)) &&
          Number.isFinite(Number(inc.longitude))
      )
      .slice(0, 6)
      .map((inc) => ({
        id: `inc-${inc.id}`,
        title: `${inc.incidentCode} • ${inc.categoryLabel}`,
        subtitle: `${inc.address} (${inc.priority})`,
        latitude: Number(inc.latitude),
        longitude: Number(inc.longitude),
        severity: inc.priority,
      }));

    const sensorMarkers = (data?.sensors || [])
      .filter(
        (s) =>
          s.latitude != null &&
          s.longitude != null &&
          Number.isFinite(Number(s.latitude)) &&
          Number.isFinite(Number(s.longitude))
      )
      .slice(0, 6)
      .map((s) => {
        const alertSev = classifySensorAlertSeverity(s, data?.alerts || []);
        return {
          id: `sen-${s.id}`,
          title: `${s.assetId} • ${s.deviceName}`,
          subtitle: `${String(s.sensorType || '').replace(/_/g, ' ')} (${s.healthState || 'UNKNOWN'})`,
          latitude: Number(s.latitude),
          longitude: Number(s.longitude),
          type: alertSev === 'CRITICAL' ? 'CRITICAL' : 'SENSOR',
        };
      });

    return [...incMarkers, ...sensorMarkers];
  }, [data?.alerts, data?.incidents, data?.sensors]);

  const activityItems = useMemo(() => {
    const incActivities = (data?.incidents || []).slice(0, 4).map((inc) => ({
      id: `act-inc-${inc.id}`,
      title: `${inc.incidentCode} • ${inc.categoryLabel}`,
      description: `${inc.address} (${inc.assignedOfficerName})`,
      timestamp: inc.updatedAtFormatted,
      status: inc.status,
    }));
    const alertActivities = (data?.alerts || []).slice(0, 2).map((al) => ({
      id: `act-al-${al.id}`,
      title: `Sensor Alert: ${al.device?.assetId || al.sensor?.assetId || `SEN-${al.deviceId ?? al.sensorId}`} (${al.parameter})`,
      description: al.message || `${al.severity} alert status: ${al.status}`,
      timestamp: formatDateTime(al.firstDetectedAt),
      status: al.severity,
    }));
    return [...incActivities, ...alertActivities].slice(0, 6);
  }, [data?.alerts, data?.incidents]);

  const mapCenter = mapMarkers[0]
    ? [mapMarkers[0].latitude, mapMarkers[0].longitude]
    : [12.9768, 77.6412];

  const localityResolutionRate =
    totalIncidents > 0 ? Math.round((completedRepairs / totalIncidents) * 100) : 0;

  return (
    <DataStateView status={state.status} error={state.error} onRetry={loadOverview}>
      {/* Top 6 KPI Bento Strip */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          label="Total Locality Incidents"
          value={totalIncidents}
          subtitle={`${incSummary.underReview ?? 0} under review • ${incSummary.awaitingVerification ?? 0} awaiting verify`}
          icon={AlertTriangle}
          tone="navy"
          trend={localityName}
          trendDirection="neutral"
        />
        <StatCard
          label="Pending Complaints"
          value={pendingComplaints}
          subtitle={`${incSummary.submitted ?? 0} submitted • ${incSummary.underReview ?? 0} under review`}
          icon={Clock}
          tone="coral"
          trend={pendingComplaints > 0 ? 'Action Needed' : 'Clear'}
          trendDirection={pendingComplaints > 0 ? 'up' : 'neutral'}
        />
        <StatCard
          label="Active Assignments"
          value={activeAssignments}
          subtitle={`${incSummary.assigned ?? 0} assigned • ${incSummary.inProgress ?? 0} in progress`}
          icon={ClipboardList}
          tone="sky"
          trend={`${incSummary.awaitingVerification ?? 0} to verify`}
          trendDirection="neutral"
        />
        <StatCard
          label="Completed Repairs"
          value={completedRepairs}
          subtitle={
            resMetrics.averageResolutionHours != null
              ? `Avg resolution: ${resMetrics.averageResolutionHours} hrs (${resMetrics.sampleSize} cases)`
              : 'Resolved or closed complaints'
          }
          icon={CheckCircle2}
          tone="teal"
          trend="Live DB"
          trendDirection="up"
        />
        <StatCard
          label="Ground Team Roster"
          value={`${activeOfficersCount}/${officers.length}`}
          subtitle={`${overview.totalCitizens ?? 0} citizens in ${localityName}`}
          icon={Users}
          tone="navy"
          trend="Active Roster"
          trendDirection="neutral"
        />
        <StatCard
          label="Tankers & Sensor Alerts"
          value={`${pendingTankerBookings} / ${activeAlertsCount}`}
          subtitle={`${pendingTankerBookings} pending tankers • ${activeAlertsCount} active alerts`}
          icon={ShieldAlert}
          tone="coral"
          trend={`${overview.onlineSensors ?? 0}/${overview.totalSensors ?? 0} Online`}
          trendDirection={activeAlertsCount > 0 ? 'down' : 'neutral'}
        />
      </section>

      {/* Primary 12-Col Bento Mosaic */}
      <section className="grid gap-5 lg:grid-cols-12">
        <BentoGaugeCard
          className="lg:col-span-4"
          title="Zone Resolution Rate"
          subtitle={`${localityName} live closure rate`}
          badgeText="Scoped"
          percentage={localityResolutionRate}
          centerLabel="Resolved"
          leftLabel="To Verify"
          leftValue={incSummary.awaitingVerification ?? 0}
          rightLabel="Online Sensors"
          rightValue={`${overview.onlineSensors ?? 0}/${overview.totalSensors ?? 0}`}
          footerActionLabel="Review New Complaints"
          footerActionHref="/locality-head/incidents?status=SUBMITTED"
        />

        <div className="flex flex-col gap-5 lg:col-span-4">
          <ChartCard
            title="Incident Categories"
            subtitle="Live breakdown across categories"
            chartType="bar"
            height={175}
            data={categoryChartRows}
            xKey="category"
            dataKey="count"
          />
          <ChartCard
            title="Ground Team Workload"
            subtitle="Completed vs active by officer"
            chartType="bar"
            height={175}
            data={officerChartRows}
            xKey="officer"
            dataKey="completed"
            secondaryDataKey="active"
          />
        </div>

        <div className="flex flex-col gap-5 lg:col-span-4">
          <ChartCard
            variant="navy"
            title="Reported vs Resolved"
            subtitle="Live UTC incident trend curve"
            badgeText={localityName}
            chartType="line"
            height={215}
            data={trendChartRows}
            xKey="label"
            dataKey="reported"
            secondaryDataKey="resolved"
          />

          <Card className="flex flex-1 flex-col justify-between p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-sm font-bold text-[#0B2545]">Quick Municipal Actions</h2>
              <Button variant="secondary" size="sm" onClick={loadOverview}>
                <RefreshCw className="h-3.5 w-3.5" />
                Sync
              </Button>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Link href="/locality-head/incidents?status=AWAITING_VERIFICATION">
                <Button variant="secondary" size="sm" className="w-full justify-start">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#134074]" />
                  Verify ({incSummary.awaitingVerification ?? 0})
                </Button>
              </Link>
              <Link href="/locality-head/assignments">
                <Button variant="secondary" size="sm" className="w-full justify-start">
                  <UserPlus className="h-3.5 w-3.5 text-[#134074]" />
                  Assign Team
                </Button>
              </Link>
              <Link href="/locality-head/monitoring">
                <Button variant="secondary" size="sm" className="w-full justify-start">
                  <Droplets className="h-3.5 w-3.5 text-[#134074]" />
                  Sensors
                </Button>
              </Link>
              <Link href="/locality-head/tankers">
                <Button variant="primary" size="sm" className="w-full justify-start">
                  <Truck className="h-3.5 w-3.5" />
                  Tankers ({pendingTankerBookings})
                </Button>
              </Link>
            </div>
          </Card>
        </div>
      </section>

      {/* Secondary Status Breakdown */}
      <ChartCard
        title="Incident Status Distribution"
        subtitle="Current breakdown across submitted, assigned, in progress, and verified"
        badgeText="Live Analytics"
        chartType="bar"
        height={210}
        data={statusChartRows}
        xKey="status"
        dataKey="count"
      />

      {/* Locality Map + Recent Activity */}
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <MapCard
            title="Locality Incident & Sensor Map"
            subtitle="Live OpenStreetMap pins for locality incidents and IoT devices"
            center={mapCenter}
            zoom={13}
            height={320}
            markers={mapMarkers}
          />
          <div className="mt-2 flex flex-wrap items-center gap-3 px-1 text-[11px] text-[#0B1C30]/75">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#DC2626]" /> Critical / Urgent
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#F59E0B]" /> High Priority
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#5B9BD5]" /> Medium Priority
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#0B2545]" /> Registered IoT Sensor
            </span>
          </div>
        </div>

        <ActivityFeed
          title="Recent Operational Activity"
          subtitle="Latest locality complaints and active sensor alerts"
          items={activityItems}
          className="lg:col-span-5"
        />
      </section>

      {/* Recent Incident Overview Table */}
      <Card className="p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-[#0B1C30]">
              Recent Incident Overview
            </h2>
            <p className="text-xs text-[#0B1C30]/65">
              Latest complaints with location, priority, status, and assigned officer
            </p>
          </div>
          <Link href="/locality-head/incidents">
            <Button variant="secondary" size="sm">
              View All Incidents
            </Button>
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#B7C8E1]/60 text-[11px] font-bold uppercase tracking-wider text-[#134074]">
                <th className="py-2.5 pr-4">ID</th>
                <th className="py-2.5 pr-4">Category</th>
                <th className="py-2.5 pr-4">Location</th>
                <th className="py-2.5 pr-4">Priority</th>
                <th className="py-2.5 pr-4">Status</th>
                <th className="py-2.5 pr-4">Assigned Officer</th>
                <th className="py-2.5 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#B7C8E1]/60">
              {(data?.incidents || []).slice(0, 6).map((inc) => (
                <tr key={inc.id} className="hover:bg-[#EAF1FF]">
                  <td className="py-3 pr-4 font-mono font-bold text-[#134074]">
                    {inc.incidentCode}
                  </td>
                  <td className="py-3 pr-4 font-medium text-[#0B1C30]">
                    {inc.categoryLabel}
                  </td>
                  <td className="py-3 pr-4 text-[#0B1C30]/80">{inc.address}</td>
                  <td className="py-3 pr-4">
                    <StatusBadge status={inc.priority} />
                  </td>
                  <td className="py-3 pr-4">
                    <StatusBadge status={inc.status} />
                  </td>
                  <td className="py-3 pr-4 font-medium text-[#0B1C30]">
                    {inc.assignedOfficerName}
                  </td>
                  <td className="py-3 text-right">
                    <Link href={`/locality-head/incidents/${inc.id}`}>
                      <Button variant="ghost" size="sm">
                        Inspect
                      </Button>
                    </Link>
                  </td>
                </tr>
              ))}
              {(data?.incidents || []).length === 0 && (
                <tr>
                  <td colSpan={7} className="py-6 text-center text-xs text-[#0B1C30]/60">
                    No incidents reported in {localityName} yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </DataStateView>
  );
}

export default function LocalityHeadOverviewPage() {
  const { localityName } = useLocalityHeadAuth();

  return (
    <LocalityHeadShell
      activeItemId="overview"
      title="Locality Overview"
      breadcrumbs={[{ label: 'Overview' }]}
      headerRightSlot={
        <div className="flex items-center gap-2">
          <Badge variant="mint" className="hidden sm:inline-flex">
            {localityName}
          </Badge>
          <Link href="/locality-head/monitoring">
            <Button variant="primary" size="sm">
              Control Center
            </Button>
          </Link>
        </div>
      }
    >
      <LocalityHeadOverviewContent />
    </LocalityHeadShell>
  );
}
