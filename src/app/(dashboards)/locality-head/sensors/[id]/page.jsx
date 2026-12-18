'use client';

import { use, useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Activity, ArrowLeft, Check, Info, Radio, RefreshCw, ShieldAlert } from 'lucide-react';
import { ChartCard } from '../../../../../components/dashboard/index.js';
import { MapCard } from '../../../../../components/maps/index.js';
import {
  Badge,
  Button,
  Card,
  DataStateView,
  StatusBadge,
} from '../../../../../components/ui/index.js';
import { useLocalityHeadAuth } from '../../../../../features/locality-head/LocalityHeadAuthContext.jsx';
import { LocalityHeadShell } from '../../../../../features/locality-head/LocalityHeadShell.jsx';
import {
  formatDateTime,
  isSimulatedSource,
} from '../../../../../features/locality-head/localityHeadFormatters.js';
import { sensorService } from '../../../../../features/sensors/sensorService.js';
import {
  createInitialDataState,
  DATA_SOURCE,
  DATA_STATUS,
  toErrorState,
  toLoadingState,
} from '../../../../../lib/dataState.js';

function SensorDetailContent({ sensorId }) {
  const { localityName } = useLocalityHeadAuth();
  const numericId = Number(sensorId);
  const [state, setState] = useState(() =>
    createInitialDataState({ source: DATA_SOURCE.LIVE_API })
  );
  const [ackBusyId, setAckBusyId] = useState(null);

  const loadSensorDetail = useCallback(async () => {
    if (!Number.isInteger(numericId) || numericId <= 0) {
      setState({
        status: DATA_STATUS.EMPTY,
        source: DATA_SOURCE.LIVE_API,
        data: null,
        error: null,
        lastUpdatedAt: new Date().toISOString(),
      });
      return;
    }

    setState((prev) => (prev.data ? prev : toLoadingState(prev)));
    try {
      const [sensorRes, readingsRes, alertsRes] = await Promise.all([
        sensorService.getSensorById(numericId),
        sensorService.getSensorReadings(numericId, { limit: 24 }).catch(() => ({ data: { readings: [] } })),
        sensorService.listSensorAlerts({ sensorId: numericId, limit: 15 }).catch(() => ({ data: { alerts: [] } })),
      ]);

      const sensor = sensorRes?.data?.sensor || null;
      const readings = readingsRes?.data?.readings || [];
      const alerts = alertsRes?.data?.alerts || [];

      setState({
        status: sensor ? DATA_STATUS.SUCCESS : DATA_STATUS.EMPTY,
        source: DATA_SOURCE.LIVE_API,
        error: null,
        data: sensor ? { sensor, readings, alerts } : null,
        lastUpdatedAt: new Date().toISOString(),
      });
    } catch (err) {
      setState((prev) => toErrorState(err, prev));
    }
  }, [numericId]);

  useEffect(() => {
    loadSensorDetail();
  }, [loadSensorDetail]);

  const sensor = state.data?.sensor || null;
  const readings = useMemo(() => state.data?.readings || [], [state.data?.readings]);
  const alerts = useMemo(() => state.data?.alerts || [], [state.data?.alerts]);

  const latestReading = readings[0] || null;
  const chartData = useMemo(
    () =>
      [...readings]
        .reverse()
        .map((r) => ({
          label: formatDateTime(r.recordedAt).slice(5, 16),
          value: Number(r.value),
        })),
    [readings]
  );

  const handleAcknowledge = async (alertId) => {
    setAckBusyId(alertId);
    try {
      await sensorService.acknowledgeSensorAlert(alertId);
      await loadSensorDetail();
    } finally {
      setAckBusyId(null);
    }
  };

  if (state.status === DATA_STATUS.ERROR || state.status === DATA_STATUS.UNAUTHORIZED) {
    return (
      <Card className="p-8 text-center">
        <ShieldAlert className="mx-auto h-8 w-8 text-amber-600" />
        <h2 className="mt-3 text-base font-bold text-[#0B1C30]">
          Unable to load Sensor #{sensorId}
        </h2>
        <p className="mt-1 text-xs text-[#0B1C30]/70">
          {state.error?.message || 'Sensor belongs to another locality or could not be found.'}
        </p>
        <div className="mt-4">
          <Link href="/locality-head/sensors">
            <Button variant="primary" size="sm">
              Back to Sensors
            </Button>
          </Link>
        </div>
      </Card>
    );
  }

  const hasCoords =
    sensor?.latitude != null &&
    sensor?.longitude != null &&
    Number.isFinite(Number(sensor.latitude)) &&
    Number.isFinite(Number(sensor.longitude));

  return (
    <DataStateView
      status={state.status}
      error={state.error}
      onRetry={loadSensorDetail}
      emptyTitle={`Sensor #${sensorId} not found`}
    >
      {sensor && (
        <>
          <Card className="border-amber-200 bg-amber-50/70 p-4">
            <div className="flex items-start gap-2.5 text-xs text-amber-900">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <span>
                Telemetry source badges explicitly mark readings as <strong>ACTUAL</strong> vs <strong>SIMULATED</strong>. Water-quality measurements monitor network anomalies only and do not certify potable water safety.
              </span>
            </div>
          </Card>

          <div className="grid gap-6 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-7">
              <Card className="p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Radio className="h-5 w-5 text-[#134074]" />
                    <span className="font-mono text-sm font-bold text-[#134074]">
                      {sensor.assetId}
                    </span>
                    {latestReading && (
                      <Badge variant={isSimulatedSource(latestReading.source) ? 'teal' : 'mint'}>
                        {isSimulatedSource(latestReading.source) ? 'SIMULATED' : 'ACTUAL'}
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={sensor.healthState || 'OFFLINE'} />
                    <StatusBadge status={sensor.deviceStatus} />
                    <Button variant="outline" size="sm" onClick={loadSensorDetail}>
                      <RefreshCw className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>

                <h2 className="mt-2 font-display text-lg font-bold text-[#0B1C30]">
                  {sensor.deviceName} — {sensor.locality?.name || localityName}
                </h2>
                <p className="mt-2 font-display text-2xl font-bold text-[#134074]">
                  {latestReading
                    ? `${latestReading.value} ${latestReading.unit} (${latestReading.parameter})`
                    : 'No telemetry recorded yet'}
                </p>
                <p className="mt-1 text-xs text-[#0B1C30]/70">
                  {latestReading
                    ? `Recorded ${formatDateTime(latestReading.recordedAt)}`
                    : 'Awaiting device transmission'}
                </p>

                <div className="mt-4 grid gap-3 rounded-xl border border-[#B7C8E1] bg-[#EAF1FF] p-4 text-xs sm:grid-cols-2">
                  <div>
                    <span className="font-semibold text-[#134074]">Configured Thresholds</span>
                    <p className="mt-0.5 text-[#0B1C30]">
                      {(sensor.thresholds || []).length > 0
                        ? sensor.thresholds
                            .map(
                              (t) =>
                                `${t.parameter} (${t.unit}): warn ${t.minWarning ?? '—'}–${t.maxWarning ?? '—'}, crit ${t.minCritical ?? '—'}–${t.maxCritical ?? '—'}`
                            )
                            .join(' | ')
                        : 'Default safety thresholds'}
                    </p>
                  </div>
                  <div>
                    <span className="font-semibold text-[#134074]">Device Type &amp; Last Seen</span>
                    <p className="mt-0.5 text-[#0B1C30]">
                      {String(sensor.sensorType || '').replace(/_/g, ' ')} •{' '}
                      {sensor.lastSeenAt ? formatDateTime(sensor.lastSeenAt) : 'Never seen'}
                    </p>
                  </div>
                </div>
              </Card>

              <ChartCard
                title={`Historical Readings${latestReading ? ` (${latestReading.unit})` : ''}`}
                subtitle="Latest time-series telemetry persisted in MySQL"
                badgeText={
                  latestReading && isSimulatedSource(latestReading.source)
                    ? 'SIMULATED'
                    : 'ACTUAL / MIXED'
                }
                chartType="line"
                data={chartData}
                xKey="label"
                dataKey="value"
              />

              <Card className="p-6">
                <div className="mb-3 flex items-center gap-2">
                  <Activity className="h-4 w-4 text-[#134074]" />
                  <h3 className="font-display text-base font-bold text-[#0B1C30]">
                    Recent Sensor Alerts
                  </h3>
                </div>
                {alerts.length === 0 ? (
                  <p className="text-xs text-[#0B1C30]/65">
                    No alerts triggered for this sensor.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {alerts.map((al) => (
                      <div
                        key={al.id}
                        className="flex flex-col justify-between gap-2 rounded-xl border border-[#B7C8E1] bg-[#EAF1FF] p-3 text-xs sm:flex-row sm:items-center"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <StatusBadge status={al.severity} />
                            <StatusBadge status={al.status} />
                            <span className="font-semibold text-[#0B1C30]">{al.parameter}</span>
                          </div>
                          <p className="mt-1 text-[#0B1C30]/80">{al.message}</p>
                        </div>
                        {al.status === 'ACTIVE' && (
                          <Button
                            size="sm"
                            variant="secondary"
                            disabled={ackBusyId === al.id}
                            onClick={() => handleAcknowledge(al.id)}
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
            </div>

            <div className="space-y-6 lg:col-span-5">
              <MapCard
                title="Sensor Coordinates"
                subtitle={hasCoords ? sensor.deviceName : 'No GPS coordinates saved'}
                center={hasCoords ? [Number(sensor.latitude), Number(sensor.longitude)] : [12.9716, 77.5946]}
                zoom={hasCoords ? 15 : 12}
                height={300}
                markers={
                  hasCoords
                    ? [
                        {
                          id: sensor.id,
                          title: `${sensor.assetId} • ${sensor.deviceName}`,
                          subtitle: latestReading
                            ? `${latestReading.value} ${latestReading.unit}`
                            : sensor.healthState,
                          latitude: Number(sensor.latitude),
                          longitude: Number(sensor.longitude),
                          type: 'SENSOR',
                        },
                      ]
                    : []
                }
              />
            </div>
          </div>
        </>
      )}
    </DataStateView>
  );
}

export default function LocalityHeadSensorDetailPage({ params }) {
  const { id } = use(params);

  return (
    <LocalityHeadShell
      activeItemId="sensors"
      title={`Sensor #${id}`}
      breadcrumbs={[
        { label: 'Sensor Monitoring', href: '/locality-head/sensors' },
        { label: `#${id}` },
      ]}
      headerRightSlot={
        <Link href="/locality-head/sensors">
          <Button variant="secondary" size="sm">
            <ArrowLeft className="h-4 w-4" />
            All Sensors
          </Button>
        </Link>
      }
    >
      <SensorDetailContent sensorId={id} />
    </LocalityHeadShell>
  );
}
