'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Gauge, Info, RefreshCw } from 'lucide-react';
import { ChartCard } from '../../../../components/dashboard/index.js';
import { Badge, Button, Card, DataStateView, StatusBadge } from '../../../../components/ui/index.js';
import { AdminShell } from '../../../../features/admin/AdminShell.jsx';
import { useAdminAuth } from '../../../../features/admin/AdminAuthContext.jsx';
import { formatDateTime, isSimulatedSource, normalizeAdminSensor } from '../../../../features/admin/adminFormatters.js';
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

export default function AdminWaterLevelPage() {
  const { isAuthenticated } = useAdminAuth();
  const [state, setState] = useState(() =>
    createInitialDataState({ readings: [], sensors: [], localities: [] })
  );
  const [localityFilter, setLocalityFilter] = useState('ALL');

  const loadLevels = useCallback(async () => {
    setState((prev) => toLoadingState(prev));
    try {
      const [readRes, senRes, locRes] = await Promise.all([
        sensorService.listReadings({ parameter: 'WATER_LEVEL', limit: 60 }),
        sensorService.listSensors({ sensorType: 'WATER_LEVEL' }),
        userService.listLocalities(),
      ]);
      setState({
        status: DATA_STATUS.SUCCESS,
        source: DATA_SOURCE.LIVE,
        data: {
          readings: readRes?.data?.readings || [],
          sensors: (senRes?.data?.sensors || []).map(normalizeAdminSensor),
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
      loadLevels();
    }
  }, [isAuthenticated, loadLevels]);

  const readings = state.data?.readings || [];
  const sensors = state.data?.sensors || [];
  const localities = state.data?.localities || [];

  const filteredReadings = useMemo(
    () =>
      readings.filter((r) =>
        localityFilter === 'ALL' ? true : String(r.device?.localityId ?? '') === String(localityFilter)
      ),
    [localityFilter, readings]
  );

  const chartData = useMemo(
    () =>
      [...filteredReadings]
        .slice(0, 15)
        .reverse()
        .map((r) => ({
          label: formatDateTime(r.recordedAt).slice(0, 14),
          level: Number(r.value),
        })),
    [filteredReadings]
  );

  return (
    <AdminShell
      activeItemId="water-level"
      title="Platform Water Level & Reservoir Monitoring"
      breadcrumbs={[{ label: 'Water Level' }]}
      headerRightSlot={
        <Button variant="secondary" size="sm" onClick={loadLevels}>
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </Button>
      }
    >
      <DataStateView status={state.status} error={state.error} onRetry={loadLevels}>
        <Card className="mb-6 border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-900">
          <div className="flex items-start gap-2.5">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <span>
              Water-level readings display exact tank metadata and reading origin (<Badge variant="mint">ACTUAL</Badge> or <Badge variant="teal">SIMULATED</Badge>).
            </span>
          </div>
        </Card>

        <Card className="p-4">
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
        </Card>

        <section className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {sensors.map((s) => {
            const latest = readings.find((r) => Number(r.deviceId) === Number(s.id));
            return (
              <Card key={s.id} className="p-5 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono font-bold text-[#134074]">{s.sensorCode}</span>
                    <h3 className="mt-0.5 text-sm font-bold text-[#0B1C30]">{s.deviceName}</h3>
                    <p className="text-[#38485D]">{s.localityName}</p>
                  </div>
                  <StatusBadge status={s.deviceStatus} />
                </div>
                <div className="mt-3 flex items-baseline justify-between">
                  <p className="font-display text-2xl font-bold text-[#0B2545]">
                    {latest ? `${latest.value} ${latest.unit}` : 'No reading yet'}
                  </p>
                  {latest && (
                    <Badge variant={isSimulatedSource(latest.source) ? 'teal' : 'mint'}>
                      {isSimulatedSource(latest.source) ? 'SIMULATED' : 'ACTUAL'}
                    </Badge>
                  )}
                </div>
                {s.tankCapacityLiters && (
                  <p className="mt-2 flex items-center gap-1.5 text-[11px] text-[#38485D]">
                    <Gauge className="h-3.5 w-3.5" />
                    Tank Capacity: {Number(s.tankCapacityLiters).toLocaleString()} L
                  </p>
                )}
              </Card>
            );
          })}
        </section>

        <ChartCard
          className="mt-6"
          title="Water Level History"
          subtitle="Recent WATER_LEVEL readings stored in MySQL"
          badgeText="TELEMETRY"
          chartType="area"
          data={chartData}
          dataKey="level"
          xAxisKey="label"
        />
      </DataStateView>
    </AdminShell>
  );
}
