'use client';

import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, Gauge, Radio, RefreshCw } from 'lucide-react';
import { StatCard } from '../../../components/dashboard/index.js';
import { Badge, Button, Card, DataStateView, StatusBadge } from '../../../components/ui/index.js';
import { analyticsService } from '../../../features/analytics/analyticsService.js';
import { useCitizenAuth } from '../../../features/citizen/CitizenAuthContext.jsx';
import { formatDateTime, isSimulatedSource } from '../../../features/citizen/citizenFormatters.js';
import { CitizenShell } from '../../../features/citizen/CitizenShell.jsx';
import { sensorService } from '../../../features/sensors/sensorService.js';
import {
  createInitialDataState,
  DATA_SOURCE,
  DATA_STATUS,
  toErrorState,
  toLoadingState,
  toSuccessState,
} from '../../../lib/dataState.js';

function CitizenWaterLevelContent() {
  const { isAuthenticated } = useCitizenAuth();
  const [state, setState] = useState(() =>
    createInitialDataState({ source: DATA_SOURCE.LIVE_API })
  );

  const loadWaterLevel = useCallback(async () => {
    if (!isAuthenticated) return;
    setState((prev) => toLoadingState(prev));
    try {
      const [waterRes, monRes] = await Promise.all([
        analyticsService.getCitizenLocalityWater(),
        sensorService.getMonitoringOverview().catch(() => null),
      ]);
      setState(
        toSuccessState(
          {
            water: waterRes?.data || {},
            monitoring: monRes?.data || {},
          },
          { source: DATA_SOURCE.LIVE_API }
        )
      );
    } catch (err) {
      setState((prev) => toErrorState(err, prev));
    }
  }, [isAuthenticated]);

  useEffect(() => {
    loadWaterLevel();
  }, [loadWaterLevel]);

  const water = state.data?.water || {};
  const monitoring = state.data?.monitoring || {};
  const indicators = water.latestIndicators || [];
  const levelIndicators = indicators.filter((i) => i.parameter === 'WATER_LEVEL');
  const primaryActual = levelIndicators.find((i) => !isSimulatedSource(i.source));
  const primarySimulated = levelIndicators.find((i) => isSimulatedSource(i.source));
  const primary = primaryActual || primarySimulated || null;
  const activeLevelAlerts = (water.activeAlertSummary?.advisories || []).filter(
    (a) => a.parameter === 'WATER_LEVEL'
  );
  const sensors = monitoring.latestReadings || [];
  const healthSummary = monitoring.sensorHealthSummary || { total: 0, online: 0, offline: 0 };

  const numericPct =
    primary && (primary.unit === '%' || primary.unit.toUpperCase() === 'PERCENT')
      ? Math.max(0, Math.min(100, Number(primary.value)))
      : null;

  return (
    <DataStateView
      status={state.status === DATA_STATUS.IDLE ? DATA_STATUS.LOADING : state.status}
      error={state.error}
      loadingVariant="card"
      onRetry={loadWaterLevel}
    >
      <div className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900">
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
          <div>
            <p className="font-bold">
              Water-Level Telemetry Source Distinction — {water.locality?.name || 'Registered Locality'}
            </p>
            <p className="mt-0.5">
              Actual hardware readings (`ACTUAL`/`MQTT`) and simulated readings (`SIMULATED`/`SIMULATOR`)
              are never mixed without source badges. Offline sensors and missing readings are displayed explicitly.
            </p>
          </div>
        </div>
        <Button size="sm" variant="outline" onClick={loadWaterLevel}>
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </Button>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Latest Water Level"
          value={primary ? `${primary.value} ${primary.unit}` : 'Unavailable'}
          subtitle={
            primary
              ? `${primary.source} (${formatDateTime(primary.recordedAt)})`
              : 'No water-level reading recorded'
          }
          icon={Gauge}
        />
        <StatCard
          label="Locality Sensors"
          value={healthSummary.total}
          subtitle={`${healthSummary.online} online • ${healthSummary.offline} offline`}
          icon={Radio}
        />
        <StatCard
          label="Level Alerts"
          value={activeLevelAlerts.length}
          subtitle="Active water-level threshold advisories"
        />
        <Card className="flex flex-col justify-between p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#0B1C30]/65">
              Source Tag
            </span>
            <Badge variant={primaryActual ? 'teal' : 'mint'}>
              {primary
                ? isSimulatedSource(primary.source)
                  ? 'SIMULATED'
                  : 'ACTUAL HARDWARE'
                : 'NO DATA'}
            </Badge>
          </div>
          <div className="mt-2">
            {activeLevelAlerts.length > 0 ? (
              <StatusBadge status={activeLevelAlerts[0].severity} />
            ) : (
              <StatusBadge status={healthSummary.offline > 0 ? 'WARNING' : 'RESOLVED'} label={healthSummary.offline > 0 ? 'Sensor Check' : 'Normal'} />
            )}
            <p className="mt-2 text-xs text-[#0B1C30]/75">
              {water.notice || 'Public locality telemetry summary'}
            </p>
          </div>
        </Card>
      </section>

      <section className="grid gap-6 lg:grid-cols-3">
        <Card className="flex flex-col justify-between p-6">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-[#0B1C30]">
                Reservoir Fill Gauge
              </h2>
              {primary && (
                <Badge variant={isSimulatedSource(primary.source) ? 'mint' : 'teal'}>
                  {isSimulatedSource(primary.source) ? 'SIMULATED' : 'ACTUAL'}
                </Badge>
              )}
            </div>
            <p className="mt-1 text-xs text-[#0B1C30]/70">
              {water.locality?.name || 'Registered Locality'}
            </p>
          </div>

          <div className="my-6 flex items-center justify-center">
            {numericPct !== null ? (
              <div className="relative h-48 w-32 overflow-hidden rounded-2xl border-2 border-[#0B2545] bg-[#EAF1FF]">
                <div
                  className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-[#0B2545] to-[#5B9BD5] transition-all"
                  style={{ height: `${numericPct}%` }}
                />
                <div className="relative z-10 flex h-full flex-col items-center justify-center text-center">
                  <span className="rounded-lg bg-white/90 px-2.5 py-1 font-display text-xl font-bold text-[#0B1C30] shadow-xs">
                    {numericPct}%
                  </span>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-[#B7C8E1] bg-[#F4F8FC] p-6 text-center text-xs text-[#38485D]">
                {primary
                  ? `Latest reading: ${primary.value} ${primary.unit} (non-percentage unit)`
                  : 'No percentage fill reading currently reported.'}
              </div>
            )}
          </div>

          <p className="text-center text-xs text-[#134074]">
            {primary ? `Updated: ${formatDateTime(primary.recordedAt)}` : 'No active reading'}
          </p>
        </Card>

        <Card className="p-6 lg:col-span-2">
          <h3 className="font-display text-base font-bold text-[#0B1C30]">
            Locality Sensor Nodes &amp; Health Status
          </h3>
          {sensors.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-[#B7C8E1] bg-[#F4F8FC] p-5 text-xs text-[#38485D]">
              No sensor devices registered in your locality yet. Note that historical time-series
              telemetry and tank infrastructure metadata require Admin or Locality Head access.
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {sensors.map((sensor) => {
                const lvlActual = (sensor.latestActualReadings || []).find(
                  (r) => r.parameter === 'WATER_LEVEL'
                );
                const lvlSim = (sensor.latestSimulatedReadings || []).find(
                  (r) => r.parameter === 'WATER_LEVEL'
                );
                return (
                  <div
                    key={sensor.assetId}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#B7C8E1] bg-[#F4F8FC] p-4 text-xs"
                  >
                    <div>
                      <p className="font-mono font-bold text-[#134074]">{sensor.assetId}</p>
                      <p className="text-[#38485D]">
                        Last Seen: {sensor.lastSeenAt ? formatDateTime(sensor.lastSeenAt) : 'Never connected'}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {lvlActual && (
                        <Badge variant="teal">
                          ACTUAL: {lvlActual.value} {lvlActual.unit}
                        </Badge>
                      )}
                      {lvlSim && (
                        <Badge variant="mint">
                          SIMULATED: {lvlSim.value} {lvlSim.unit}
                        </Badge>
                      )}
                      <StatusBadge
                        status={sensor.healthState === 'ONLINE' ? 'RESOLVED' : 'WARNING'}
                        label={sensor.healthState}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </section>
    </DataStateView>
  );
}

export default function CitizenWaterLevelPage() {
  return (
    <CitizenShell
      activeItemId="water-level"
      title="Locality Water Level Monitoring"
      breadcrumbs={[{ label: 'Water Level' }]}
      headerRightSlot={<Badge variant="teal">Live Locality Telemetry</Badge>}
    >
      <CitizenWaterLevelContent />
    </CitizenShell>
  );
}
