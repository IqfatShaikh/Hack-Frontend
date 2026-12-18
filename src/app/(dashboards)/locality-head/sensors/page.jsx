'use client';

import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Info, Radio, RefreshCw } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  DataStateView,
  LoadingSkeleton,
  SearchBar,
  StatusBadge,
} from '../../../../components/ui/index.js';
import { useLocalityHeadAuth } from '../../../../features/locality-head/LocalityHeadAuthContext.jsx';
import { LocalityHeadShell } from '../../../../features/locality-head/LocalityHeadShell.jsx';
import {
  classifySensorAlertSeverity,
  formatDateTime,
  isSimulatedSource,
} from '../../../../features/locality-head/localityHeadFormatters.js';
import { sensorService } from '../../../../features/sensors/sensorService.js';
import {
  createInitialDataState,
  DATA_SOURCE,
  DATA_STATUS,
  toErrorState,
  toLoadingState,
} from '../../../../lib/dataState.js';

const CATEGORY_TABS = [
  { value: 'ALL', label: 'All Types' },
  { value: 'WATER_QUALITY', label: 'Water Quality' },
  { value: 'WATER_FLOW', label: 'Water Flow' },
  { value: 'WATER_LEVEL', label: 'Water Level' },
  { value: 'MULTI_PARAMETER', label: 'Multi-Parameter' },
];

const STATUS_FILTERS = [
  { value: 'ALL', label: 'All Sensors' },
  { value: 'ONLINE', label: 'Online' },
  { value: 'OFFLINE', label: 'Offline' },
  { value: 'WARNING', label: 'Warning' },
  { value: 'CRITICAL', label: 'Critical' },
];

function SensorsInner() {
  const searchParams = useSearchParams();
  const initialFilter = searchParams.get('filter') || 'ALL';
  const { localityName } = useLocalityHeadAuth();

  const [state, setState] = useState(() =>
    createInitialDataState({ source: DATA_SOURCE.LIVE_API })
  );
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState(
    ['ALL', 'ONLINE', 'OFFLINE', 'WARNING', 'CRITICAL'].includes(initialFilter)
      ? initialFilter
      : 'ALL'
  );
  const [search, setSearch] = useState('');

  const loadSensors = useCallback(async () => {
    setState((prev) => (prev.data ? prev : toLoadingState(prev)));
    try {
      const [sensorsRes, latestRes, alertsRes] = await Promise.all([
        sensorService.listSensors(),
        sensorService.getMonitoringLatestSensors().catch(() => ({ data: { sensors: [] } })),
        sensorService.listSensorAlerts({ limit: 50 }).catch(() => ({ data: { alerts: [] } })),
      ]);

      const rawSensors = sensorsRes?.data?.sensors || [];
      const latestMap = new Map();
      for (const item of latestRes?.data?.sensors || []) {
        latestMap.set(item.id, item.latestReadings || []);
      }
      const activeAlerts = (alertsRes?.data?.alerts || []).filter(
        (a) => a.status === 'ACTIVE' || a.status === 'ACKNOWLEDGED'
      );

      const enriched = rawSensors.map((sensor) => {
        const readings = latestMap.get(sensor.id) || [];
        const primary = readings[0] || null;
        const alertSeverity = classifySensorAlertSeverity(sensor, activeAlerts);
        return {
          ...sensor,
          readings,
          primaryReading: primary,
          alertSeverity,
          hasSimulated: readings.some((r) => isSimulatedSource(r.source)),
        };
      });

      setState({
        status: DATA_STATUS.SUCCESS,
        source: DATA_SOURCE.LIVE_API,
        error: null,
        data: enriched,
        lastUpdatedAt: new Date().toISOString(),
      });
    } catch (err) {
      setState((prev) => toErrorState(err, prev));
    }
  }, []);

  useEffect(() => {
    loadSensors();
  }, [loadSensors]);

  const sensors = useMemo(() => state.data || [], [state.data]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sensors.filter((s) => {
      if (categoryFilter !== 'ALL' && s.sensorType !== categoryFilter) {
        return false;
      }
      if (statusFilter === 'ONLINE' && s.healthState !== 'ONLINE') {
        return false;
      }
      if (statusFilter === 'OFFLINE' && s.healthState !== 'OFFLINE' && s.healthState !== 'NEVER_CONNECTED') {
        return false;
      }
      if (statusFilter === 'WARNING' && s.alertSeverity !== 'WARNING') {
        return false;
      }
      if (statusFilter === 'CRITICAL' && s.alertSeverity !== 'CRITICAL') {
        return false;
      }
      if (!q) {
        return true;
      }
      return (
        String(s.assetId || '').toLowerCase().includes(q) ||
        String(s.deviceName || '').toLowerCase().includes(q) ||
        String(s.sensorType || '').toLowerCase().includes(q)
      );
    });
  }, [categoryFilter, search, sensors, statusFilter]);

  return (
    <DataStateView status={state.status} error={state.error} onRetry={loadSensors}>
      <Card className="border-amber-200 bg-amber-50/70 p-4">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div className="flex items-start gap-2.5 text-xs text-amber-900">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <span>
              Live sensor registry for <strong>{localityName}</strong>. Actual hardware telemetry (`ACTUAL` / `MQTT`) is badged distinctly from simulator inputs (`SIMULATED`). Basic sensor indicators do not constitute drinking-water safety certification.
            </span>
          </div>
          <Button variant="outline" size="sm" onClick={loadSensors} className="shrink-0">
            <RefreshCw className="h-3.5 w-3.5" />
            Sync Sensors
          </Button>
        </div>
      </Card>

      <Card className="p-4">
        <div className="space-y-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <SearchBar
              value={search}
              onChange={setSearch}
              placeholder="Search Asset ID or device name..."
              className="w-full sm:max-w-md"
            />
            <div className="flex flex-wrap gap-1.5">
              {STATUS_FILTERS.map((f) => (
                <button
                  key={f.value}
                  type="button"
                  onClick={() => setStatusFilter(f.value)}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                    statusFilter === f.value
                      ? 'border-[#0B2545] bg-[#0B2545] text-white'
                      : 'border-[#B7C8E1] bg-white text-[#0B1C30] hover:bg-[#EAF1FF]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-2 border-t border-[#B7C8E1]/60 pt-3">
            {CATEGORY_TABS.map((tab) => (
              <button
                key={tab.value}
                type="button"
                onClick={() => setCategoryFilter(tab.value)}
                className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                  categoryFilter === tab.value
                    ? 'bg-[#0B2545] text-white'
                    : 'bg-[#EAF1FF] text-[#134074]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {filtered.length === 0 ? (
        <Card className="p-8 text-center text-xs text-[#0B1C30]/65">
          {sensors.length === 0
            ? `No IoT sensors registered under ${localityName} yet.`
            : 'No sensors match your active category or alert filter.'}
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((sensor) => (
            <Card key={sensor.id} className="flex flex-col justify-between p-5">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Radio className="h-4 w-4 text-[#134074]" />
                    <span className="font-mono text-xs font-bold text-[#134074]">
                      {sensor.assetId}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {sensor.primaryReading && (
                      <Badge variant={sensor.hasSimulated ? 'teal' : 'mint'}>
                        {sensor.hasSimulated ? 'SIMULATED' : 'ACTUAL'}
                      </Badge>
                    )}
                    <StatusBadge status={sensor.healthState || 'OFFLINE'} />
                  </div>
                </div>

                <h3 className="mt-2 text-sm font-bold text-[#0B1C30]">
                  {sensor.deviceName}
                </h3>
                <p className="mt-0.5 text-xs text-[#0B1C30]/75">
                  {String(sensor.sensorType || '').replace(/_/g, ' ')} • {sensor.locality?.name || localityName}
                </p>

                <div className="mt-3 rounded-xl border border-[#B7C8E1] bg-[#EAF1FF] p-3">
                  <p className="text-[11px] text-[#0B1C30]/65">Latest Telemetry</p>
                  {sensor.primaryReading ? (
                    <p className="mt-0.5 font-display text-lg font-bold text-[#134074]">
                      {sensor.primaryReading.value} {sensor.primaryReading.unit}
                      <span className="ml-2 text-xs font-semibold text-[#0B1C30]">
                        ({sensor.primaryReading.parameter})
                      </span>
                    </p>
                  ) : (
                    <p className="mt-0.5 text-xs font-medium text-[#0B1C30]/65">
                      No readings ingested yet
                    </p>
                  )}
                  <p className="mt-1 text-[10px] text-[#0B1C30]/60">
                    {sensor.lastSeenAt
                      ? `Last seen: ${formatDateTime(sensor.lastSeenAt)}`
                      : 'Awaiting first heartbeat'}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#B7C8E1]/60 pt-3">
                <StatusBadge status={sensor.alertSeverity} />
                <Link href={`/locality-head/sensors/${sensor.id}`}>
                  <Button variant="secondary" size="sm">
                    View Details
                  </Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </DataStateView>
  );
}

export default function LocalityHeadSensorsPage() {
  return (
    <LocalityHeadShell
      activeItemId="sensors"
      title="Sensor Monitoring"
      breadcrumbs={[{ label: 'Sensor Monitoring' }]}
      headerRightSlot={<Badge variant="teal">Live Telemetry Scope</Badge>}
    >
      <Suspense fallback={<LoadingSkeleton variant="card" />}>
        <SensorsInner />
      </Suspense>
    </LocalityHeadShell>
  );
}
