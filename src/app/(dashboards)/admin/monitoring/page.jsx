'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Activity, AlertTriangle, CheckCircle2, Info, Radio, RefreshCw, ShieldAlert } from 'lucide-react';
import { ActivityFeed, StatCard } from '../../../../components/dashboard/index.js';
import { MapCard } from '../../../../components/maps/index.js';
import { Badge, Button, Card, DataStateView, StatusBadge } from '../../../../components/ui/index.js';
import { AdminShell } from '../../../../features/admin/AdminShell.jsx';
import { useAdminAuth } from '../../../../features/admin/AdminAuthContext.jsx';
import {
  formatDateTime,
  isSimulatedSource,
  normalizeAdminIncident,
  normalizeAdminSensor,
} from '../../../../features/admin/adminFormatters.js';
import { incidentService } from '../../../../features/incidents/incidentService.js';
import { sensorService } from '../../../../features/sensors/sensorService.js';
import { userService } from '../../../../features/users/userService.js';
import { getUserErrorMessage } from '../../../../lib/apiError.js';
import {
  createInitialDataState,
  DATA_SOURCE,
  DATA_STATUS,
  toErrorState,
  toLoadingState,
} from '../../../../lib/dataState.js';

export default function AdminMonitoringCentrePage() {
  const { isAuthenticated } = useAdminAuth();
  const [state, setState] = useState(() =>
    createInitialDataState({
      overview: null,
      sensors: [],
      alerts: [],
      activity: [],
      incidents: [],
      localities: [],
    })
  );

  const [localityFilter, setLocalityFilter] = useState('ALL');
  const [severityFilter, setSeverityFilter] = useState('ALL');
  const [sensorStatusFilter, setSensorStatusFilter] = useState('ALL');
  const [savingId, setSavingId] = useState(null);
  const [actionMessage, setActionMessage] = useState('');

  const loadMonitoring = useCallback(async () => {
    setState((prev) => toLoadingState(prev));
    try {
      const [ovRes, senRes, alertRes, actRes, incRes, locRes] = await Promise.all([
        sensorService.getMonitoringOverview(),
        sensorService.getMonitoringLatestSensors(),
        sensorService.getMonitoringActiveAlerts(),
        sensorService.getMonitoringActivity({ limit: 15 }),
        incidentService.listIncidents({ limit: 50 }),
        userService.listLocalities(),
      ]);

      setState({
        status: DATA_STATUS.SUCCESS,
        source: DATA_SOURCE.LIVE,
        data: {
          overview: ovRes?.data?.overview || null,
          sensors: (senRes?.data?.sensors || []).map(normalizeAdminSensor),
          alerts: alertRes?.data?.alerts || [],
          activity: actRes?.data?.activity || [],
          incidents: (incRes?.data?.incidents || []).map(normalizeAdminIncident),
          localities: locRes?.data?.localities || [],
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
      loadMonitoring();
    }
  }, [isAuthenticated, loadMonitoring]);

  const data = state.data || {};
  const overview = data.overview || {};
  const sensors = data.sensors || [];
  const alerts = data.alerts || [];
  const incidents = data.incidents || [];
  const localities = data.localities || [];
  const activity = data.activity || [];

  const markers = useMemo(() => {
    const incPins = incidents
      .filter((i) => {
        if (!i.latitude || !i.longitude) return false;
        if (localityFilter !== 'ALL' && String(i.localityId) !== String(localityFilter)) return false;
        if (severityFilter !== 'ALL' && i.priority !== severityFilter) return false;
        return !['RESOLVED', 'REJECTED'].includes(i.status);
      })
      .map((i) => ({
        id: `adm-inc-${i.id}`,
        title: `${i.incidentCode} • ${i.localityName}`,
        subtitle: `${i.categoryLabel} (${i.priority})`,
        latitude: Number(i.latitude),
        longitude: Number(i.longitude),
        severity: i.priority,
      }));

    const senPins = sensors
      .filter((s) => {
        if (!s.latitude || !s.longitude) return false;
        if (localityFilter !== 'ALL' && String(s.localityId) !== String(localityFilter)) return false;
        if (sensorStatusFilter !== 'ALL' && s.deviceStatus !== sensorStatusFilter) return false;
        return true;
      })
      .map((s) => ({
        id: `adm-sen-${s.id}`,
        title: `${s.sensorCode} • ${s.deviceName}`,
        subtitle: `${s.sensorType} (${s.deviceStatus})`,
        latitude: Number(s.latitude),
        longitude: Number(s.longitude),
        type: 'SENSOR',
      }));

    return [...incPins, ...senPins];
  }, [incidents, localityFilter, sensorStatusFilter, sensors, severityFilter]);

  const activityItems = useMemo(
    () =>
      activity.map((item, idx) => ({
        id: item.id || `mon-${idx}`,
        title: item.title || item.message || item.eventType || 'Telemetry Update',
        description: item.description || item.localityName || 'Monitoring Centre',
        time: formatDateTime(item.createdAt || item.recordedAt || item.timestamp),
        status: item.severity || item.status || 'INFO',
      })),
    [activity]
  );

  const handleAcknowledge = async (alertId) => {
    setSavingId(alertId);
    setActionMessage('');
    try {
      await sensorService.acknowledgeSensorAlert(alertId);
      setActionMessage(`Alert #${alertId} acknowledged.`);
      await loadMonitoring();
    } catch {
      // ignore inline
    } finally {
      setSavingId(null);
    }
  };

  return (
    <AdminShell
      activeItemId="monitoring"
      title="Platform Monitoring Centre"
      breadcrumbs={[{ label: 'Monitoring Centre' }]}
      headerRightSlot={
        <div className="flex items-center gap-2">
          <Badge variant="mint">Multi-Locality • Live Feed</Badge>
          <Button variant="secondary" size="sm" onClick={loadMonitoring}>
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </Button>
        </div>
      }
    >
      <DataStateView status={state.status} error={state.error} onRetry={loadMonitoring}>
        {actionMessage && (
          <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900">
            {actionMessage}
          </div>
        )}

        <Card className="mb-6 border-[#B7C8E1] bg-[#EAF1FF] p-3.5 text-xs text-[#0B1C30]">
          <div className="flex items-center gap-2">
            <Info className="h-4 w-4 shrink-0 text-[#134074]" />
            <span>
              Unified geospatial view of live open incidents and IoT sensors across all registered localities. Individual telemetry rows explicitly display ACTUAL vs SIMULATED origin.
            </span>
          </div>
        </Card>

        <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard label="Online Sensors" value={Number(overview.onlineSensors ?? sensors.length)} icon={Radio} />
          <StatCard label="Active Alerts" value={alerts.length} icon={ShieldAlert} />
          <StatCard label="Open Incidents" value={incidents.filter((i) => !['RESOLVED', 'REJECTED'].includes(i.status)).length} icon={AlertTriangle} />
          <StatCard label="Monitoring Events" value={activity.length} icon={Activity} />
        </section>

        <Card className="mt-6 p-4">
          <div className="grid gap-3 md:grid-cols-3">
            <select
              value={localityFilter}
              onChange={(e) => setLocalityFilter(e.target.value)}
              className="rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-xs text-[#0B1C30]"
            >
              <option value="ALL">All Localities</option>
              {localities.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              className="rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-xs text-[#0B1C30]"
            >
              <option value="ALL">All Incident Priorities</option>
              <option value="CRITICAL">CRITICAL</option>
              <option value="HIGH">HIGH</option>
              <option value="MEDIUM">MEDIUM</option>
              <option value="LOW">LOW</option>
            </select>
            <select
              value={sensorStatusFilter}
              onChange={(e) => setSensorStatusFilter(e.target.value)}
              className="rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-xs text-[#0B1C30]"
            >
              <option value="ALL">All Sensor States</option>
              <option value="ACTIVE">ACTIVE</option>
              <option value="MAINTENANCE">MAINTENANCE</option>
              <option value="INACTIVE">INACTIVE</option>
            </select>
          </div>
        </Card>

        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <MapCard title="Platform Geospatial Overlay" markers={markers} />

            <Card className="p-5 text-xs">
              <h3 className="font-display text-sm font-bold text-[#0B1C30]">
                Active Sensor Alerts ({alerts.length})
              </h3>
              <div className="mt-3 space-y-2.5">
                {alerts.length === 0 ? (
                  <p className="text-[#38485D]">No active threshold alerts across platform sensors.</p>
                ) : (
                  alerts.slice(0, 8).map((a) => (
                    <div
                      key={a.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#DCEAF7] p-3"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <StatusBadge status={a.severity} />
                          <span className="font-mono font-bold text-[#0B2545]">
                            {a.device?.assetId || `SNS-${a.deviceId}`}
                          </span>
                        </div>
                        <p className="mt-1 text-[#0B1C30]">{a.message}</p>
                      </div>
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={savingId === a.id}
                        onClick={() => handleAcknowledge(a.id)}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {savingId === a.id ? 'Saving...' : 'Acknowledge'}
                      </Button>
                    </div>
                  ))
                )}
              </div>
            </Card>
          </div>

          <div className="space-y-6 lg:col-span-5">
            <ActivityFeed title="Latest Platform Activity" items={activityItems} />

            <Card className="p-5 text-xs">
              <h3 className="font-display text-sm font-bold text-[#0B1C30]">
                Latest Sensor Readings
              </h3>
              <div className="mt-3 space-y-2">
                {sensors.slice(0, 6).map((s) => {
                  const latest = s.readings?.[0] || s.latestReading;
                  return (
                    <Link
                      key={s.id}
                      href={`/admin/sensors/${s.id}`}
                      className="flex items-center justify-between rounded-xl border border-[#DCEAF7] p-2.5 hover:bg-[#F4F8FC]"
                    >
                      <div>
                        <p className="font-mono font-bold text-[#0B2545]">{s.sensorCode}</p>
                        <p className="text-[11px] text-[#38485D]">{s.localityName}</p>
                      </div>
                      {latest ? (
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-[#0B1C30]">
                            {latest.value} {latest.unit}
                          </span>
                          <Badge variant={isSimulatedSource(latest.source) ? 'teal' : 'mint'}>
                            {isSimulatedSource(latest.source) ? 'SIMULATED' : 'ACTUAL'}
                          </Badge>
                        </div>
                      ) : (
                        <Badge variant="slate">No Reading</Badge>
                      )}
                    </Link>
                  );
                })}
              </div>
            </Card>
          </div>
        </div>
      </DataStateView>
    </AdminShell>
  );
}
