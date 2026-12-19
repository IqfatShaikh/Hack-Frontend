'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  ClipboardList,
  Clock,
  Droplets,
  Gauge,
  MapPin,
  RefreshCw,
  Truck,
  Waves,
  Wrench,
} from 'lucide-react';
import {
  ActivityFeed,
  BentoGaugeCard,
  ChartCard,
  StatCard,
} from '../../components/dashboard/index.js';
import {
  Badge,
  Button,
  Card,
  DataStateView,
  StatusBadge,
} from '../../components/ui/index.js';
import { analyticsService } from '../../features/analytics/analyticsService.js';
import { useCitizenAuth } from '../../features/citizen/CitizenAuthContext.jsx';
import {
  buildIncidentChartSeries,
  formatDateTime,
  isSimulatedSource,
  normalizeCitizenIncident,
  WATER_QUALITY_PARAM_META,
} from '../../features/citizen/citizenFormatters.js';
import { CitizenShell } from '../../features/citizen/CitizenShell.jsx';
import { incidentService } from '../../features/incidents/incidentService.js';
import { sensorService } from '../../features/sensors/sensorService.js';
import {
  createInitialDataState,
  DATA_SOURCE,
  DATA_STATUS,
  toErrorState,
  toLoadingState,
  toSuccessState,
} from '../../lib/dataState.js';

function CitizenOverviewContent() {
  const { isAuthenticated, user, refreshUnreadCount } = useCitizenAuth();
  const [state, setState] = useState(() =>
    createInitialDataState({ source: DATA_SOURCE.LIVE_API })
  );

  const loadOverview = useCallback(async () => {
    if (!isAuthenticated) return;
    setState((prev) => toLoadingState(prev));
    try {
      const [overviewRes, incidentsRes, waterRes, monitoringRes] = await Promise.allSettled([
        analyticsService.getCitizenOverview(),
        incidentService.listIncidents({ limit: 15 }),
        analyticsService.getCitizenLocalityWater(),
        sensorService.getMonitoringOverview(),
      ]);

      if (overviewRes.status === 'rejected' && incidentsRes.status === 'rejected') {
        throw overviewRes.reason;
      }

      const overview = overviewRes.status === 'fulfilled' ? overviewRes.value?.data || {} : {};
      const incidents =
        incidentsRes.status === 'fulfilled'
          ? (incidentsRes.value?.data?.incidents || []).map(normalizeCitizenIncident)
          : [];

      refreshUnreadCount();

      const basePayload = {
        overview,
        incidents,
        latestIncident: incidents[0] || null,
        waterSummary: waterRes.status === 'fulfilled' ? waterRes.value?.data || null : null,
        monitoringSummary:
          monitoringRes.status === 'fulfilled' ? monitoringRes.value?.data || null : null,
        nearbyReports: [],
      };

      setState(toSuccessState(basePayload, { source: DATA_SOURCE.LIVE_API }));

      const latestIncidentId = incidents[0]?.id;
      const centerLat = Number(incidents[0]?.latitude);
      const centerLng = Number(incidents[0]?.longitude);
      const hasCoords =
        Number.isFinite(centerLat) &&
        Number.isFinite(centerLng) &&
        (centerLat !== 0 || centerLng !== 0);

      if (latestIncidentId || hasCoords) {
        const [latestDetail, nearbyRes] = await Promise.all([
          latestIncidentId
            ? incidentService.getIncidentById(latestIncidentId).catch(() => null)
            : Promise.resolve(null),
          hasCoords
            ? incidentService
                .getNearbyIncidents({ latitude: centerLat, longitude: centerLng, radiusKm: 10, limit: 3 })
                .catch(() => null)
            : Promise.resolve(null),
        ]);

        setState((prev) =>
          toSuccessState(
            {
              ...(prev.data || basePayload),
              latestIncident: latestDetail?.data?.incident || incidents[0] || null,
              nearbyReports: nearbyRes?.data?.incidents || [],
            },
            { source: DATA_SOURCE.LIVE_API }
          )
        );
      }
    } catch (err) {
      setState((prev) => toErrorState(err, prev));
    }
  }, [isAuthenticated, refreshUnreadCount]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const payload = state.data;
  const incidents = payload?.incidents || [];
  const overview = payload?.overview || {};
  const incSummary = overview.summary?.incidents || { total: 0, pending: 0, inProgress: 0, resolved: 0 };
  const bookingSummary = overview.summary?.tankerBookings || { total: 0, pending: 0, delivered: 0 };
  const unreadNotifications = overview.summary?.unreadNotificationCount ?? 0;
  const recentNotifications = overview.recentActivity?.notifications || [];
  const latestIncident = payload?.latestIncident;
  const { monthlySeries, categorySeries } = buildIncidentChartSeries(incidents);

  const waterIndicators = payload?.waterSummary?.latestIndicators || [];
  const qualityIndicators = waterIndicators.filter((ind) =>
    Object.prototype.hasOwnProperty.call(WATER_QUALITY_PARAM_META, ind.parameter)
  );
  const waterLevelIndicator = waterIndicators.find((ind) => ind.parameter === 'WATER_LEVEL') || null;
  const localityLabel =
    payload?.waterSummary?.locality?.name ||
    user?.locality?.name ||
    'Locality Unassigned';
  const resolutionRate =
    incSummary.total > 0 ? Math.round((incSummary.resolved / incSummary.total) * 100) : 0;

  return (
    <DataStateView
      status={state.status === DATA_STATUS.IDLE ? DATA_STATUS.LOADING : state.status}
      error={state.error}
      loadingVariant="card"
      onRetry={loadOverview}
    >
      {/* Top 4 KPI Bento Strip */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Reports"
          value={incSummary.total}
          trend="MySQL Live"
          trendDirection="neutral"
          tone="teal"
          subtitle="All submitted water complaints"
          icon={ClipboardList}
        />
        <StatCard
          label="Active Complaints"
          value={incSummary.pending + incSummary.inProgress}
          trend={`${incSummary.inProgress} in field`}
          trendDirection="neutral"
          tone="sky"
          subtitle="Submitted, under review, or active"
          icon={Clock}
        />
        <StatCard
          label="Resolved Complaints"
          value={incSummary.resolved}
          trend="Verified"
          trendDirection="up"
          tone="navy"
          subtitle="Resolved or closed reports"
          icon={CheckCircle2}
        />
        <StatCard
          label="Active Alerts"
          value={unreadNotifications}
          trend={`${bookingSummary.pending} tanker(s)`}
          trendDirection="neutral"
          tone="coral"
          subtitle="Unread status & water alerts"
          icon={Bell}
        />
      </section>

      {/* Primary 12-Col Bento Mosaic (Gauge + Stacked Charts + Navy Trend Highlight & Quick Actions) */}
      <section className="grid gap-5 lg:grid-cols-12">
        <BentoGaugeCard
          className="lg:col-span-4"
          title="Complaint Resolution Rate"
          subtitle={`${localityLabel} account resolution ratio`}
          badgeText="Live DB"
          percentage={resolutionRate}
          centerLabel="Resolved"
          leftLabel="Active Queue"
          leftValue={incSummary.pending + incSummary.inProgress}
          rightLabel="Tanker Bookings"
          rightValue={bookingSummary.total}
          footerActionLabel="Report New Leakage"
          footerActionHref="/citizen/report-issue?category=WATER_LEAKAGE"
        />

        <div className="flex flex-col gap-5 lg:col-span-4">
          <ChartCard
            title="Incident Categories"
            subtitle="Your reported water categories"
            badgeText="Live"
            chartType="bar"
            height={175}
            data={categorySeries.length > 0 ? categorySeries : [{ category: 'None', count: 0 }]}
            xKey="category"
            dataKey="count"
          />
          <ChartCard
            title="Submitted vs Resolved"
            subtitle="Monthly complaint volume"
            chartType="area"
            height={165}
            data={monthlySeries.length > 0 ? monthlySeries : [{ month: 'Now', submitted: 0, resolved: 0 }]}
            xKey="month"
            dataKey="submitted"
            secondaryDataKey="resolved"
          />
        </div>

        <div className="flex flex-col gap-5 lg:col-span-4">
          <ChartCard
            variant="navy"
            title="Complaint Trajectory"
            subtitle="Monthly complaint & resolution curve"
            badgeText={localityLabel}
            chartType="line"
            height={195}
            data={monthlySeries.length > 0 ? monthlySeries : [{ month: 'Now', submitted: 0, resolved: 0 }]}
            xKey="month"
            dataKey="submitted"
            secondaryDataKey="resolved"
          />

          <Card className="flex flex-1 flex-col justify-between p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-sm font-bold text-[#0B2545]">Quick Actions</h2>
              <Button size="sm" variant="secondary" onClick={loadOverview}>
                <RefreshCw className="h-3.5 w-3.5" />
                Refresh
              </Button>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Link href="/citizen/report-issue?category=DAMAGED_PIPELINE">
                <Button variant="secondary" size="sm" className="w-full justify-start">
                  <Wrench className="h-3.5 w-3.5 text-[#134074]" />
                  Pipe Damage
                </Button>
              </Link>
              <Link href="/citizen/report-issue?category=FLOODING">
                <Button variant="secondary" size="sm" className="w-full justify-start">
                  <Waves className="h-3.5 w-3.5 text-[#134074]" />
                  Flooding
                </Button>
              </Link>
              <Link href="/citizen/tanker-booking" className="col-span-2">
                <Button variant="primary" size="sm" className="w-full justify-center">
                  <Truck className="h-3.5 w-3.5" />
                  Book Water Tanker
                </Button>
              </Link>
            </div>
          </Card>
        </div>
      </section>

      {/* Complaint Status Tracking + Recent Notifications */}
      <section className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2 p-5">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold text-[#0B1C30]">
                Recent Complaints &amp; Tracking
              </h2>
              <p className="text-xs text-[#0B1C30]/70">
                {latestIncident
                  ? `Live milestone view for Complaint #${latestIncident.id}`
                  : 'No complaints submitted under your account yet'}
              </p>
            </div>
            <Link
              href="/citizen/my-complaints"
              className="text-xs font-semibold text-[#134074] hover:underline"
            >
              View All →
            </Link>
          </div>

          {latestIncident ? (
            <>
              <div className="mb-5 rounded-xl border border-[#B7C8E1] bg-[#EAF1FF] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#134074]">
                    Active Tracking: #{latestIncident.id} — {latestIncident.address}
                  </span>
                  <StatusBadge status={latestIncident.status} />
                </div>
                {Array.isArray(latestIncident.statusHistory) && latestIncident.statusHistory.length > 0 ? (
                  <div className="mt-3 grid gap-2 sm:grid-cols-4">
                    {latestIncident.statusHistory.slice(-4).map((step) => (
                      <div
                        key={step.id}
                        className="rounded-lg border border-[#B7C8E1] bg-white px-3 py-2 text-xs"
                      >
                        <StatusBadge status={step.newStatus} />
                        <p className="mt-1 text-[11px] font-medium text-[#0B1C30]">
                          {step.changer?.name || 'System'}
                        </p>
                        <p className="text-[10px] text-[#0B1C30]/65">
                          {formatDateTime(step.createdAt)}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-2 text-xs text-[#38485D]">
                    Submitted on {formatDateTime(latestIncident.createdAt)}
                  </p>
                )}
              </div>

              <div className="space-y-2.5">
                {incidents.slice(0, 3).map((comp) => (
                  <Link
                    key={comp.id}
                    href={`/citizen/my-complaints/${comp.id}`}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#B7C8E1]/60 bg-white p-3 transition hover:border-[#B7C8E1] hover:bg-[#EAF1FF]"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#0B1C30]">
                        #{comp.id} • {comp.categoryLabel}
                      </p>
                      <p className="truncate text-xs text-[#0B1C30]/70">{comp.address}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={comp.priority} />
                      <StatusBadge status={comp.status} />
                    </div>
                  </Link>
                ))}
              </div>
            </>
          ) : (
            <div className="rounded-xl border border-dashed border-[#B7C8E1] bg-[#F4F8FC] p-6 text-center text-xs text-[#38485D]">
              You have not submitted any complaints yet. Use Quick Actions above to report an issue.
            </div>
          )}
        </Card>

        {/* Recent Notifications */}
        <ActivityFeed
          title="Recent Notifications"
          subtitle="Updates on your reports, tankers & alerts"
          items={recentNotifications.slice(0, 4).map((n) => ({
            id: n.id,
            title: n.title,
            description: n.message,
            timestamp: formatDateTime(n.createdAt),
            status: n.isRead ? 'RESOLVED' : 'ACTIVE',
          }))}
          emptyMessage="No notifications received yet."
        />
      </section>

      {/* Water Quality, Water Level & Nearby Incidents */}
      <section className="grid gap-6 lg:grid-cols-3">
        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-[#0B1C30]">
              Water Quality Indicators
            </h2>
            <Badge variant="teal">
              {qualityIndicators.some((i) => !isSimulatedSource(i.source))
                ? 'Live Telemetry'
                : qualityIndicators.length > 0
                  ? 'SIMULATED'
                  : 'No Telemetry'}
            </Badge>
          </div>
          <p className="mb-3 text-[11px] text-[#0B1C30]/70">
            Advisory monitoring indicators only; does not certify drinking-water potability.
          </p>
          {qualityIndicators.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#B7C8E1] bg-[#F4F8FC] p-4 text-xs text-[#38485D]">
              No water-quality sensor readings recorded for {localityLabel} yet.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5">
              {qualityIndicators.slice(0, 4).map((metric) => (
                <div
                  key={`${metric.parameter}-${metric.source}`}
                  className="rounded-xl border border-[#B7C8E1]/60 bg-[#EAF1FF] p-3"
                >
                  <div className="flex items-center justify-between gap-1">
                    <p className="text-[11px] font-semibold text-[#134074]">
                      {WATER_QUALITY_PARAM_META[metric.parameter]?.label || metric.parameter}
                    </p>
                    <span className="text-[9px] font-bold uppercase text-[#134074]">
                      {isSimulatedSource(metric.source) ? 'SIM' : 'ACTUAL'}
                    </span>
                  </div>
                  <p className="mt-1 font-display text-lg font-bold text-[#0B1C30]">
                    {metric.value} <span className="text-xs font-normal">{metric.unit}</span>
                  </p>
                </div>
              ))}
            </div>
          )}
          <Link
            href="/citizen/water-quality"
            className="mt-4 inline-block text-xs font-semibold text-[#134074] hover:underline"
          >
            Inspect Full Quality Metrics →
          </Link>
        </Card>

        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-[#0B1C30]">
              Locality Water Level
            </h2>
            {waterLevelIndicator && (
              <Badge variant={isSimulatedSource(waterLevelIndicator.source) ? 'teal' : 'mint'}>
                {isSimulatedSource(waterLevelIndicator.source) ? 'SIMULATED' : 'ACTUAL'}
              </Badge>
            )}
          </div>
          {waterLevelIndicator ? (
            <div className="mt-4 flex items-center gap-4">
              <div className="flex h-20 w-20 shrink-0 flex-col items-center justify-center rounded-2xl border-2 border-[#B7C8E1] bg-[#EAF1FF]">
                <Gauge className="h-5 w-5 text-[#134074]" />
                <span className="font-display text-lg font-bold text-[#0B1C30]">
                  {waterLevelIndicator.value}
                  {waterLevelIndicator.unit}
                </span>
              </div>
              <div className="space-y-1 text-xs">
                <p className="font-semibold text-[#0B1C30]">{localityLabel}</p>
                <p className="text-[#0B1C30]/80">Source: {waterLevelIndicator.source}</p>
                <p className="text-[11px] text-[#134074]">
                  {formatDateTime(waterLevelIndicator.recordedAt)}
                </p>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-[#B7C8E1] bg-[#F4F8FC] p-4 text-xs text-[#38485D]">
              No active water-level reading available for {localityLabel}.
            </div>
          )}
          <Link
            href="/citizen/water-level"
            className="mt-5 inline-block text-xs font-semibold text-[#134074] hover:underline"
          >
            View Level Details →
          </Link>
        </Card>

        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-[#0B1C30]">
              Nearby Water Incidents
            </h2>
            <Link
              href="/citizen/nearby-reports"
              className="text-xs font-semibold text-[#134074] hover:underline"
            >
              Open Map →
            </Link>
          </div>
          {payload?.nearbyReports?.length > 0 ? (
            <div className="space-y-2.5">
              {payload.nearbyReports.slice(0, 3).map((rep) => (
                <div
                  key={rep.id}
                  className="flex items-start justify-between gap-2 rounded-xl border border-[#B7C8E1]/60 p-2.5 text-xs"
                >
                  <div className="flex items-start gap-2">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#134074]" />
                    <div>
                      <p className="font-semibold text-[#0B1C30]">
                        {rep.category.replace(/_/g, ' ')}
                      </p>
                      <p className="text-[#0B1C30]/70">
                        {rep.address} ({rep.distanceKm} km)
                      </p>
                    </div>
                  </div>
                  <StatusBadge status={rep.status} />
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-[#B7C8E1] bg-[#F4F8FC] p-4 text-xs text-[#38485D]">
              Open Nearby Reports to query sanitized locality incidents around your selected coordinates.
            </div>
          )}
          <div className="mt-3 flex items-center gap-1.5 text-[11px] text-[#0B1C30]/65">
            <AlertTriangle className="h-3.5 w-3.5 text-[#134074]" />
            <span>Sanitized public locality reports (private PII excluded)</span>
          </div>
        </Card>
      </section>
    </DataStateView>
  );
}

export default function CitizenOverviewPage() {
  return (
    <CitizenShell
      activeItemId="overview"
      title="Citizen Water Portal — Overview"
      breadcrumbs={[{ label: 'Overview' }]}
      headerRightSlot={<Badge variant="mint">Live MySQL Data</Badge>}
    >
      <CitizenOverviewContent />
    </CitizenShell>
  );
}
