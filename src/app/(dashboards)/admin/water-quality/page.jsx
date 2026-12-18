'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Droplets, RefreshCw, ShieldAlert } from 'lucide-react';
import { ChartCard } from '../../../../components/dashboard/index.js';
import { Badge, Button, Card, DataStateView, StatusBadge } from '../../../../components/ui/index.js';
import { AdminShell } from '../../../../features/admin/AdminShell.jsx';
import { useAdminAuth } from '../../../../features/admin/AdminAuthContext.jsx';
import { formatDateTime, isSimulatedSource } from '../../../../features/admin/adminFormatters.js';
import { analyticsService } from '../../../../features/analytics/analyticsService.js';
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

const QUALITY_PARAMETERS = ['PH', 'TURBIDITY', 'TDS', 'CHLORINE', 'TEMPERATURE', 'DISSOLVED_OXYGEN'];

export default function AdminWaterQualityPage() {
  const { isAuthenticated } = useAdminAuth();
  const [state, setState] = useState(() =>
    createInitialDataState({ readings: [], alerts: [], localities: [], waterStats: null })
  );
  const [localityFilter, setLocalityFilter] = useState('ALL');
  const [paramFilter, setParamFilter] = useState('ALL');

  const loadQuality = useCallback(async () => {
    setState((prev) => toLoadingState(prev));
    try {
      const [readRes, alertRes, locRes, waterRes] = await Promise.all([
        sensorService.listReadings({ limit: 80 }),
        sensorService.listSensorAlerts({ status: 'ACTIVE' }),
        userService.listLocalities(),
        analyticsService.getAdminWater(),
      ]);
      const readings = (readRes?.data?.readings || []).filter((r) =>
        QUALITY_PARAMETERS.includes(r.parameter)
      );
      setState({
        status: DATA_STATUS.SUCCESS,
        source: DATA_SOURCE.LIVE,
        data: {
          readings,
          alerts: alertRes?.data?.alerts || [],
          localities: locRes?.data?.localities || [],
          waterStats: waterRes?.data || null,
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
      loadQuality();
    }
  }, [isAuthenticated, loadQuality]);

  const readings = state.data?.readings || [];
  const localities = state.data?.localities || [];
  const alerts = state.data?.alerts || [];

  const filtered = useMemo(
    () =>
      readings.filter((r) => {
        if (localityFilter !== 'ALL' && String(r.device?.localityId ?? '') !== String(localityFilter)) {
          return false;
        }
        if (paramFilter !== 'ALL' && r.parameter !== paramFilter) return false;
        return true;
      }),
    [localityFilter, paramFilter, readings]
  );

  const latestByParam = useMemo(() => {
    const map = new Map();
    for (const p of QUALITY_PARAMETERS) {
      const match = filtered.find((r) => r.parameter === p);
      if (match) map.set(p, match);
    }
    return Array.from(map.entries());
  }, [filtered]);

  const chartRows = useMemo(
    () =>
      [...filtered]
        .slice(0, 15)
        .reverse()
        .map((r) => ({
          label: `${r.parameter} ${formatDateTime(r.recordedAt).slice(0, 10)}`,
          value: Number(r.value),
        })),
    [filtered]
  );

  return (
    <AdminShell
      activeItemId="water-quality"
      title="Platform Water Quality Telemetry"
      breadcrumbs={[{ label: 'Water Quality' }]}
      headerRightSlot={
        <Button variant="secondary" size="sm" onClick={loadQuality}>
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </Button>
      }
    >
      <DataStateView status={state.status} error={state.error} onRetry={loadQuality}>
        <Card className="mb-6 border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-900">
          <div className="flex items-start gap-2.5">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <span>
              <strong>Non-Certification Notice:</strong> Basic water-quality indicators (pH, Turbidity, TDS, Chlorine, Dissolved Oxygen, Temperature) support operational screening only and do NOT certify safe drinking water or biological/chemical potability. Each record explicitly preserves its <code>ACTUAL</code> vs <code>SIMULATED</code> origin.
            </span>
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex flex-wrap gap-3">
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
              value={paramFilter}
              onChange={(e) => setParamFilter(e.target.value)}
              className="rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-xs text-[#0B1C30]"
            >
              <option value="ALL">All Quality Parameters</option>
              {QUALITY_PARAMETERS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
        </Card>

        <section className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {latestByParam.map(([param, reading]) => (
            <Card key={param} className="p-5 text-xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-bold text-[#0B1C30]">
                  <Droplets className="h-4 w-4 text-[#134074]" />
                  {param.replace(/_/g, ' ')}
                </div>
                <Badge variant={isSimulatedSource(reading.source) ? 'teal' : 'mint'}>
                  {isSimulatedSource(reading.source) ? 'SIMULATED' : 'ACTUAL'}
                </Badge>
              </div>
              <p className="mt-3 font-display text-2xl font-bold text-[#0B2545]">
                {reading.value} <span className="text-sm font-normal">{reading.unit}</span>
              </p>
              <p className="mt-1 text-[11px] text-[#38485D]">
                {reading.device?.deviceName || `Sensor #${reading.deviceId}`} • {formatDateTime(reading.recordedAt)}
              </p>
            </Card>
          ))}
        </section>

        <ChartCard
          className="mt-6"
          title="Recent Quality Telemetry Series"
          subtitle="Live MySQL readings across quality probes"
          badgeText="TELEMETRY"
          chartType="line"
          data={chartRows}
          dataKey="value"
          xAxisKey="label"
        />

        {alerts.length > 0 && (
          <Card className="mt-6 p-5 text-xs">
            <h3 className="font-display text-sm font-bold text-[#0B1C30]">
              Active Telemetry Alerts ({alerts.length})
            </h3>
            <div className="mt-3 space-y-2">
              {alerts.slice(0, 6).map((a) => (
                <div key={a.id} className="flex items-center justify-between rounded-xl border border-[#DCEAF7] p-2.5">
                  <div>
                    <span className="font-semibold text-[#0B1C30]">{a.message}</span>
                    <p className="text-[11px] text-[#38485D]">{formatDateTime(a.createdAt)}</p>
                  </div>
                  <StatusBadge status={a.severity} />
                </div>
              ))}
            </div>
          </Card>
        )}
      </DataStateView>
    </AdminShell>
  );
}
