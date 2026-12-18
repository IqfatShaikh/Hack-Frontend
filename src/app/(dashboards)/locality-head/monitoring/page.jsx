'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  AlertTriangle,
  Check,
  ClipboardCheck,
  Droplets,
  Gauge,
  List,
  Map as MapIcon,
  Radio,
  RefreshCw,
  ShieldAlert,
  WifiOff,
} from 'lucide-react';
import { ActivityFeed, StatCard } from '../../../../components/dashboard/index.js';
import { MapCard } from '../../../../components/maps/index.js';
import {
  Badge,
  Button,
  Card,
  DataStateView,
  StatusBadge,
} from '../../../../components/ui/index.js';
import { analyticsService } from '../../../../features/analytics/analyticsService.js';
import { incidentService } from '../../../../features/incidents/incidentService.js';
import { useLocalityHeadAuth } from '../../../../features/locality-head/LocalityHeadAuthContext.jsx';
import { LocalityHeadShell } from '../../../../features/locality-head/LocalityHeadShell.jsx';
import {
  classifySensorAlertSeverity,
  formatDateTime,
  isSimulatedSource,
  normalizeLocalityIncident,
} from '../../../../features/locality-head/localityHeadFormatters.js';
import { sensorService } from '../../../../features/sensors/sensorService.js';
import {
  createInitialDataState,
  DATA_SOURCE,
  DATA_STATUS,
  toErrorState,
  toLoadingState,
} from '../../../../lib/dataState.js';

const WATER_QUALITY_PARAMS = ['PH', 'TURBIDITY', 'TDS', 'CHLORINE', 'TEMPERATURE', 'DISSOLVED_OXYGEN'];

function MonitoringDashboardContent() {
  const { localityName } = useLocalityHeadAuth();
  const [state, setState] = useState(() =>
    createInitialDataState({ source: DATA_SOURCE.LIVE_API })
  );
  const [viewMode, setViewMode] = useState('MAP');
  const [incidentTypeFilter, setIncidentTypeFilter] = useState('ALL');
  const [alertStatusFilter, setAlertStatusFilter] = useState('ALL');
  const [ackBusyId, setAckBusyId] = useState(null);

  const loadMonitoring = useCallback(async () => {
    setState((prev) => (prev.data ? prev : toLoadingState(prev)));
    try {
      const [sensorsRes, latestRes, alertsRes, waterRes, incidentsRes] =
        await Promise.all([
          sensorService.listSensors(),
          sensorService.getMonitoringLatestSensors(),
          sensorService.getMonitoringActiveAlerts(),
          analyticsService.getLocalityWater().catch(() => null),
          incidentService.listIncidents({ limit: 50 }),
        ]);

      const rawSensors = sensorsRes?.data?.sensors || [];
      const latestMap = new Map();
      for (const s of latestRes?.data?.sensors || []) {
        latestMap.set(s.id, s.latestReadings || []);
      }
      const activeAlerts = alertsRes?.data?.alerts || [];
      const sensors = rawSensors.map((s) => {
        const readings = latestMap.get(s.id) || [];
        return {
          ...s,
          readings,
          primaryReading: readings[0] || null,
          alertSeverity: classifySensorAlertSeverity(s, activeAlerts),
        };
      });

      const incidents = (incidentsRes?.data?.incidents || [])
        .map(normalizeLocalityIncident)
        .filter(Boolean);

      setState({
        status: DATA_STATUS.SUCCESS,
        source: DATA_SOURCE.LIVE_API,
        error: null,
        data: {
          sensors,
          activeAlerts,
          waterMonitoring: waterRes?.data?.waterMonitoring || {},
          incidents,
        },
        lastUpdatedAt: new Date().toISOString(),
      });
    } catch (err) {
      setState((prev) => toErrorState(err, prev));
    }
  }, []);

  useEffect(() => {
    loadMonitoring();
  }, [loadMonitoring]);

  const data = state.data;
  const sensors = useMemo(() => data?.sensors || [], [data?.sensors]);
  const activeAlerts = useMemo(() => data?.activeAlerts || [], [data?.activeAlerts]);
  const incidents = useMemo(() => data?.incidents || [], [data?.incidents]);

  const activeIncidentsCount = incidents.filter(
    (i) => !['RESOLVED', 'CLOSED', 'REJECTED', 'DUPLICATE'].includes(i.status)
  ).length;
  const criticalAlertsCount = activeAlerts.filter((a) => a.severity === 'CRITICAL').length;
  const onlineSensorsCount = sensors.filter((s) => s.healthState === 'ONLINE').length;
  const offlineSensorsCount = sensors.filter(
    (s) => s.healthState === 'OFFLINE' || s.healthState === 'NEVER_CONNECTED'
  ).length;
  const waterLevelAlertsCount = activeAlerts.filter(
    (a) => a.parameter === 'WATER_LEVEL'
  ).length;
  const pendingVerificationsCount = incidents.filter(
    (i) => i.status === 'AWAITING_VERIFICATION'
  ).length;

  const filteredIncidents = useMemo(
    () =>
      incidents.filter((inc) => {
        if (['RESOLVED', 'CLOSED', 'REJECTED', 'DUPLICATE'].includes(inc.status)) {
          return false;
        }
        if (incidentTypeFilter !== 'ALL' && inc.category !== incidentTypeFilter) {
          return false;
        }
        if (alertStatusFilter === 'CRITICAL' && inc.priority !== 'CRITICAL') {
          return false;
        }
        if (alertStatusFilter === 'WARNING' && inc.priority !== 'HIGH') {
          return false;
        }
        return true;
      }),
    [alertStatusFilter, incidentTypeFilter, incidents]
  );

  const filteredSensors = useMemo(
    () =>
      sensors.filter((s) => {
        if (alertStatusFilter === 'CRITICAL' && s.alertSeverity !== 'CRITICAL') {
          return false;
        }
        if (alertStatusFilter === 'WARNING' && s.alertSeverity !== 'WARNING') {
          return false;
        }
        if (alertStatusFilter === 'ONLINE' && s.healthState !== 'ONLINE') {
          return false;
        }
        if (
          alertStatusFilter === 'OFFLINE' &&
          s.healthState !== 'OFFLINE' &&
          s.healthState !== 'NEVER_CONNECTED'
        ) {
          return false;
        }
        return true;
      }),
    [alertStatusFilter, sensors]
  );

  const combinedMarkers = useMemo(
    () => [
      ...filteredIncidents
        .filter((i) => i.latitude != null && i.longitude != null)
        .map((inc) => ({
          id: `mon-inc-${inc.id}`,
          title: `${inc.incidentCode} • ${inc.categoryLabel}`,
          subtitle: `${inc.address} (${inc.priority})`,
          latitude: Number(inc.latitude),
          longitude: Number(inc.longitude),
          severity: inc.priority,
        })),
      ...filteredSensors
        .filter((s) => s.latitude != null && s.longitude != null)
        .map((s) => ({
          id: `mon-sen-${s.id}`,
          title: `${s.assetId} • ${s.deviceName}`,
          subtitle: s.primaryReading
            ? `${s.primaryReading.value} ${s.primaryReading.unit} (${isSimulatedSource(s.primaryReading.source) ? 'SIMULATED' : 'ACTUAL'})`
            : s.healthState,
          latitude: Number(s.latitude),
          longitude: Number(s.longitude),
          type: s.alertSeverity === 'CRITICAL' ? 'CRITICAL' : 'SENSOR',
        })),
    ],
    [filteredIncidents, filteredSensors]
  );

  const qualityIndicators = useMemo(() => {
    const out = [];
    for (const s of sensors) {
      for (const r of s.readings || []) {
        if (WATER_QUALITY_PARAMS.includes(r.parameter)) {
          out.push({ sensor: s, reading: r });
        }
      }
    }
    return out;
  }, [sensors]);

  const levelIndicators = useMemo(() => {
    const out = [];
    for (const s of sensors) {
      const levelReading = (s.readings || []).find((r) => r.parameter === 'WATER_LEVEL');
      if (s.sensorType === 'WATER_LEVEL' || levelReading) {
        out.push({ sensor: s, reading: levelReading || null });
      }
    }
    return out;
  }, [sensors]);

  const handleAcknowledge = async (alertId) => {
    setAckBusyId(alertId);
    try {
      await sensorService.acknowledgeSensorAlert(alertId);
      await loadMonitoring();
    } finally {
      setAckBusyId(null);
    }
  };

  const activityItems = useMemo(
    () =>
      activeAlerts.slice(0, 5).map((al) => ({
        id: `mon-al-${al.id}`,
        title: `${al.device?.assetId || al.sensor?.assetId || `SEN-${al.deviceId ?? al.sensorId}`} • ${al.parameter}`,
        description: al.message,
        timestamp: formatDateTime(al.firstDetectedAt),
        status: al.severity,
      })),
    [activeAlerts]
  );

  const mapCenter = combinedMarkers[0]
    ? [combinedMarkers[0].latitude, combinedMarkers[0].longitude]
    : [12.9768, 77.6412];

  return (
    <DataStateView status={state.status} error={state.error} onRetry={loadMonitoring}>
      {/* KPIs */}
      <section className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
        <StatCard label="Active Incidents" value={activeIncidentsCount} subtitle="Open in locality" icon={AlertTriangle} />
        <StatCard label="Critical Alerts" value={criticalAlertsCount} subtitle="IoT threshold critical" icon={ShieldAlert} />
        <StatCard label="Sensors Online" value={onlineSensorsCount} subtitle="Active telemetry" icon={Radio} />
        <StatCard label="Offline Sensors" value={offlineSensorsCount} subtitle="Needs heartbeat" icon={WifiOff} />
        <StatCard label="Level Alerts" value={waterLevelAlertsCount} subtitle="Water level warnings" icon={Gauge} />
        <StatCard label="Pending Verify" value={pendingVerificationsCount} subtitle="Awaiting approval" icon={ClipboardCheck} />
      </section>

      {/* Filters + Toggle */}
      <Card className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter incident category"
              value={incidentTypeFilter}
              onChange={(e) => setIncidentTypeFilter(e.target.value)}
              className="rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-xs font-medium text-[#0B1C30]"
            >
              <option value="ALL">All Incident Types</option>
              <option value="WATER_LEAKAGE">Water Leakage</option>
              <option value="DAMAGED_PIPELINE">Damaged Pipeline</option>
              <option value="SUSPECTED_CONTAMINATION">Water Contamination</option>
              <option value="FLOODING">Overflow / Flooding</option>
            </select>
            <select
              aria-label="Filter alert status"
              value={alertStatusFilter}
              onChange={(e) => setAlertStatusFilter(e.target.value)}
              className="rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-xs font-medium text-[#0B1C30]"
            >
              <option value="ALL">All Sensor &amp; Alert States</option>
              <option value="CRITICAL">Critical</option>
              <option value="WARNING">Warning</option>
              <option value="ONLINE">Online Sensors</option>
              <option value="OFFLINE">Offline Sensors</option>
            </select>
            <Button variant="outline" size="sm" onClick={loadMonitoring}>
              <RefreshCw className="h-3.5 w-3.5" />
            </Button>
          </div>

          <div className="flex items-center gap-1.5 rounded-xl border border-[#B7C8E1] bg-[#F4F8FC] p-1">
            <button
              type="button"
              onClick={() => setViewMode('MAP')}
              className={`flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                viewMode === 'MAP' ? 'bg-[#0B2545] text-white' : 'text-[#0B1C30]'
              }`}
            >
              <MapIcon className="h-3.5 w-3.5" />
              Map
            </button>
            <button
              type="button"
              onClick={() => setViewMode('LIST')}
              className={`flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                viewMode === 'LIST' ? 'bg-[#0B2545] text-white' : 'text-[#0B1C30]'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              List
            </button>
          </div>
        </div>
      </Card>

      {viewMode === 'MAP' ? (
        <MapCard
          title={`Unified Monitoring Map — ${localityName}`}
          subtitle="Live OpenStreetMap pins combining active incidents and IoT telemetry nodes"
          center={mapCenter}
          zoom={13}
          height={360}
          markers={combinedMarkers}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          <Card className="p-5">
            <h3 className="font-display text-sm font-bold text-[#0B1C30]">
              Active Locality Incidents ({filteredIncidents.length})
            </h3>
            <div className="mt-3 space-y-2">
              {filteredIncidents.slice(0, 6).map((inc) => (
                <Link
                  key={inc.id}
                  href={`/locality-head/incidents/${inc.id}`}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[#B7C8E1] p-3 text-xs hover:bg-[#EAF1FF]"
                >
                  <div>
                    <p className="font-bold text-[#134074]">
                      {inc.incidentCode} • {inc.categoryLabel}
                    </p>
                    <p className="text-[#0B1C30]/75">{inc.address}</p>
                  </div>
                  <StatusBadge status={inc.priority} />
                </Link>
              ))}
            </div>
          </Card>

          <Card className="p-5">
            <h3 className="font-display text-sm font-bold text-[#0B1C30]">
              Sensors ({filteredSensors.length})
            </h3>
            <div className="mt-3 space-y-2">
              {filteredSensors.slice(0, 6).map((s) => (
                <Link
                  key={s.id}
                  href={`/locality-head/sensors/${s.id}`}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[#B7C8E1] p-3 text-xs hover:bg-[#EAF1FF]"
                >
                  <div>
                    <p className="font-bold text-[#134074]">
                      {s.assetId} • {s.deviceName}
                    </p>
                    <p className="text-[#0B1C30]/75">
                      {s.primaryReading ? `${s.primaryReading.value} ${s.primaryReading.unit}` : 'No reading'}
                    </p>
                  </div>
                  <StatusBadge status={s.healthState || 'OFFLINE'} />
                </Link>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* Water Quality & Water Level Cards */}
      <section className="grid gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Droplets className="h-5 w-5 text-[#134074]" />
              <h3 className="font-display text-base font-bold text-[#0B1C30]">
                Water Quality Indicators
              </h3>
            </div>
            <Badge variant="teal">Non-Certification Telemetry</Badge>
          </div>
          <p className="mb-3 text-[11px] text-[#0B1C30]/70">
            Basic sensor indicators track anomalies only and do not certify potable water safety.
          </p>
          {qualityIndicators.length === 0 ? (
            <p className="text-xs text-[#0B1C30]/65">No water-quality readings ingested yet.</p>
          ) : (
            <div className="space-y-2">
              {qualityIndicators.slice(0, 6).map(({ sensor, reading }, idx) => (
                <div
                  key={`${sensor.id}-${reading.parameter}-${idx}`}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[#B7C8E1] bg-[#F4F8FC] p-3 text-xs"
                >
                  <div>
                    <p className="font-bold text-[#0B1C30]">
                      {reading.parameter} ({sensor.assetId})
                    </p>
                    <p className="text-[11px] text-[#0B1C30]/65">
                      {formatDateTime(reading.recordedAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-[#134074]">
                      {reading.value} {reading.unit}
                    </span>
                    <Badge variant={isSimulatedSource(reading.source) ? 'teal' : 'mint'}>
                      {isSimulatedSource(reading.source) ? 'SIMULATED' : 'ACTUAL'}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Gauge className="h-5 w-5 text-[#134074]" />
              <h3 className="font-display text-base font-bold text-[#0B1C30]">
                Water Level Monitoring
              </h3>
            </div>
            <Badge variant="mint">{levelIndicators.length} Nodes</Badge>
          </div>
          {levelIndicators.length === 0 ? (
            <p className="text-xs text-[#0B1C30]/65">No water-level nodes registered in {localityName}.</p>
          ) : (
            <div className="space-y-2">
              {levelIndicators.map(({ sensor, reading }) => (
                <Link
                  key={sensor.id}
                  href={`/locality-head/sensors/${sensor.id}`}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[#B7C8E1] bg-[#F4F8FC] p-3 text-xs hover:bg-[#EAF1FF]"
                >
                  <div>
                    <p className="font-bold text-[#0B1C30]">
                      {sensor.deviceName} ({sensor.assetId})
                    </p>
                    <p className="text-[11px] text-[#0B1C30]/65">
                      {reading ? formatDateTime(reading.recordedAt) : 'No level reading'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {reading && (
                      <>
                        <span className="font-mono font-bold text-[#134074]">
                          {reading.value} {reading.unit}
                        </span>
                        <Badge variant={isSimulatedSource(reading.source) ? 'teal' : 'mint'}>
                          {isSimulatedSource(reading.source) ? 'SIMULATED' : 'ACTUAL'}
                        </Badge>
                      </>
                    )}
                    <StatusBadge status={sensor.healthState || 'OFFLINE'} />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </Card>
      </section>

      {/* Active Alerts & Activity Feed */}
      <section className="grid gap-6 lg:grid-cols-12">
        <Card className="p-5 lg:col-span-7">
          <div className="mb-3 flex items-center gap-2">
            <Activity className="h-5 w-5 text-[#134074]" />
            <h3 className="font-display text-base font-bold text-[#0B1C30]">
              Active Anomaly &amp; Threshold Alerts ({activeAlerts.length})
            </h3>
          </div>
          {activeAlerts.length === 0 ? (
            <p className="text-xs text-[#0B1C30]/65">No active IoT threshold alerts right now.</p>
          ) : (
            <div className="space-y-2.5">
              {activeAlerts.map((al) => (
                <div
                  key={al.id}
                  className="flex flex-col justify-between gap-2 rounded-xl border border-[#B7C8E1] bg-[#EAF1FF] p-3.5 text-xs sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={al.severity} />
                      <StatusBadge status={al.status} />
                      <span className="font-mono font-bold text-[#134074]">
                        {al.device?.assetId || al.sensor?.assetId || `SEN-${al.deviceId ?? al.sensorId}`} • {al.parameter}
                      </span>
                    </div>
                    <p className="mt-1 text-[#0B1C30]/85">{al.message}</p>
                  </div>
                  {al.status === 'ACTIVE' && (
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={ackBusyId === al.id}
                      onClick={() => handleAcknowledge(al.id)}
                      className="shrink-0"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Acknowledge
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>

        <ActivityFeed
          title="Recent Telemetry Alerts"
          subtitle="Real-time alert log from locality sensors"
          items={activityItems}
          className="lg:col-span-5"
        />
      </section>
    </DataStateView>
  );
}

export default function LocalityHeadMonitoringPage() {
  const { localityName } = useLocalityHeadAuth();

  return (
    <LocalityHeadShell
      activeItemId="monitoring"
      title="Monitoring Dashboard"
      breadcrumbs={[{ label: 'Monitoring Dashboard' }]}
      headerRightSlot={<Badge variant="mint">{localityName}</Badge>}
    >
      <MonitoringDashboardContent />
    </LocalityHeadShell>
  );
}
