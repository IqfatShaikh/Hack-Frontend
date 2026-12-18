'use client';

import { use, useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, KeyRound, Play, Save, ShieldAlert } from 'lucide-react';
import { ChartCard } from '../../../../../components/dashboard/index.js';
import { MapCard } from '../../../../../components/maps/index.js';
import { Badge, Button, Card, DataStateView, Modal, StatusBadge } from '../../../../../components/ui/index.js';
import { AdminShell } from '../../../../../features/admin/AdminShell.jsx';
import { useAdminAuth } from '../../../../../features/admin/AdminAuthContext.jsx';
import {
  ADMIN_PARAMETER_ALLOWED_UNITS,
  ADMIN_SENSOR_TYPE_PARAMETERS,
  formatDateTime,
  isSimulatedSource,
  normalizeAdminSensor,
} from '../../../../../features/admin/adminFormatters.js';
import { sensorService } from '../../../../../features/sensors/sensorService.js';
import { getUserErrorMessage } from '../../../../../lib/apiError.js';
import {
  createInitialDataState,
  DATA_SOURCE,
  DATA_STATUS,
  toErrorState,
  toLoadingState,
} from '../../../../../lib/dataState.js';

export default function AdminSensorDetailPage({ params }) {
  const { id } = use(params);
  const { isAuthenticated } = useAdminAuth();

  const [state, setState] = useState(() =>
    createInitialDataState({ sensor: null, readings: [], health: null, alerts: [] })
  );

  const [threshParam, setThreshParam] = useState('WATER_LEVEL');
  const [threshUnit, setThreshUnit] = useState('%');
  const [minWarning, setMinWarning] = useState('');
  const [maxWarning, setMaxWarning] = useState('');
  const [minCritical, setMinCritical] = useState('');
  const [maxCritical, setMaxCritical] = useState('');
  const [rotatedToken, setRotatedToken] = useState('');
  const [simValue, setSimValue] = useState('45');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const loadSensor = useCallback(async () => {
    setState((prev) => toLoadingState(prev));
    try {
      const [senRes, readRes, healthRes, alertRes] = await Promise.allSettled([
        sensorService.getSensorById(id),
        sensorService.getSensorReadings(id, { limit: 30 }),
        sensorService.getSensorHealth(id),
        sensorService.listSensorAlerts({ sensorId: id }),
      ]);
      if (senRes.status === 'rejected') {
        throw senRes.reason;
      }
      const sensor = normalizeAdminSensor(senRes.value?.data?.sensor);
      const allowed = ADMIN_SENSOR_TYPE_PARAMETERS[sensor?.sensorType] || ['WATER_LEVEL'];
      setThreshParam(allowed[0]);
      setThreshUnit((ADMIN_PARAMETER_ALLOWED_UNITS[allowed[0]] || ['%'])[0]);

      setState({
        status: DATA_STATUS.SUCCESS,
        source: DATA_SOURCE.LIVE,
        data: {
          sensor,
          readings: readRes.status === 'fulfilled' ? readRes.value?.data?.readings || [] : [],
          health: healthRes.status === 'fulfilled' ? healthRes.value?.data?.health || null : null,
          alerts: alertRes.status === 'fulfilled' ? alertRes.value?.data?.alerts || [] : [],
        },
        error: null,
        lastUpdated: new Date().toISOString(),
      });
    } catch (err) {
      setState((prev) => toErrorState(prev, getUserErrorMessage(err)));
    }
  }, [id]);

  useEffect(() => {
    if (isAuthenticated && id) {
      loadSensor();
    }
  }, [id, isAuthenticated, loadSensor]);

  const sensor = state.data?.sensor;
  const readings = state.data?.readings || [];
  const alerts = state.data?.alerts || [];

  const chartData = useMemo(
    () =>
      [...readings]
        .slice(0, 15)
        .reverse()
        .map((r) => ({
          label: formatDateTime(r.recordedAt).slice(0, 14),
          value: Number(r.value),
        })),
    [readings]
  );

  const handleSaveThreshold = async (e) => {
    e.preventDefault();
    if (!sensor) return;
    setSaving(true);
    setMessage('');
    setErrorMsg('');
    try {
      await sensorService.upsertThreshold(sensor.id, {
        parameter: threshParam,
        unit: threshUnit,
        minWarning: minWarning !== '' ? Number(minWarning) : null,
        maxWarning: maxWarning !== '' ? Number(maxWarning) : null,
        minCritical: minCritical !== '' ? Number(minCritical) : null,
        maxCritical: maxCritical !== '' ? Number(maxCritical) : null,
      });
      setMessage(`Thresholds saved for ${threshParam}.`);
      await loadSensor();
    } catch (err) {
      setErrorMsg(getUserErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleRotateToken = async () => {
    if (!sensor) return;
    setSaving(true);
    setErrorMsg('');
    try {
      const res = await sensorService.rotateDeviceToken(sensor.id);
      setRotatedToken(res?.data?.deviceToken || '');
      setMessage('Device ingestion token rotated. Save the new token now.');
    } catch (err) {
      setErrorMsg(getUserErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleSimulate = async (e) => {
    e.preventDefault();
    if (!sensor) return;
    setSaving(true);
    setMessage('');
    setErrorMsg('');
    try {
      await sensorService.simulateReading({
        sensorId: sensor.id,
        parameter: threshParam,
        unit: threshUnit,
        value: Number(simValue),
        recordedAt: new Date().toISOString(),
        source: 'SIMULATED',
      });
      setMessage(`Simulated ${threshParam} reading recorded.`);
      await loadSensor();
    } catch (err) {
      setErrorMsg(getUserErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleAckAlert = async (alertId) => {
    setSaving(true);
    try {
      await sensorService.acknowledgeSensorAlert(alertId);
      setMessage(`Alert #${alertId} acknowledged.`);
      await loadSensor();
    } catch (err) {
      setErrorMsg(getUserErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminShell
      activeItemId="sensors"
      title={sensor ? `${sensor.sensorCode} — ${sensor.deviceName}` : `Sensor #${id}`}
      breadcrumbs={[
        { label: 'Sensor Management', href: '/admin/sensors' },
        { label: sensor ? sensor.sensorCode : `#${id}` },
      ]}
      headerRightSlot={
        <Link href="/admin/sensors">
          <Button variant="secondary" size="sm">
            <ArrowLeft className="h-4 w-4" />
            All Sensors
          </Button>
        </Link>
      }
    >
      <DataStateView status={state.status} error={state.error} onRetry={loadSensor}>
        {sensor && (
          <div className="space-y-6">
            {message && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900">
                {message}
              </div>
            )}
            {errorMsg && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-900">
                {errorMsg}
              </div>
            )}

            <div className="grid gap-6 lg:grid-cols-12">
              <div className="space-y-6 lg:col-span-7">
                <Card className="p-6 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-mono font-bold text-[#134074]">
                        {sensor.sensorCode} • {sensor.localityName}
                      </span>
                      <h2 className="mt-1 text-lg font-bold text-[#0B1C30]">
                        {sensor.deviceName} ({sensor.sensorType})
                      </h2>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={sensor.deviceStatus} />
                      <Button variant="outline" size="sm" onClick={handleRotateToken} disabled={saving}>
                        <KeyRound className="h-3.5 w-3.5" />
                        Rotate Token
                      </Button>
                    </div>
                  </div>
                  <div className="mt-4 grid gap-3 rounded-xl bg-[#EAF1FF] p-3 sm:grid-cols-2">
                    <div><strong>Last Seen:</strong> {sensor.lastSeenFormatted}</div>
                    <div><strong>Default Unit:</strong> {sensor.defaultUnit || '—'}</div>
                  </div>
                </Card>

                <ChartCard
                  title="Recent Sensor Readings"
                  subtitle="Stored MySQL telemetry (source tagged per row below)"
                  badgeText="TELEMETRY"
                  chartType="line"
                  data={chartData}
                  dataKey="value"
                  xAxisKey="label"
                />

                {/* Threshold Config + Simulation */}
                <div className="grid gap-6 sm:grid-cols-2">
                  <Card className="p-5 text-xs">
                    <h3 className="font-display text-sm font-bold text-[#0B1C30]">
                      Threshold Rules
                    </h3>
                    <form onSubmit={handleSaveThreshold} className="mt-3 space-y-2.5">
                      <div className="grid grid-cols-2 gap-2">
                        <select
                          value={threshParam}
                          onChange={(e) => {
                            const p = e.target.value;
                            setThreshParam(p);
                            setThreshUnit((ADMIN_PARAMETER_ALLOWED_UNITS[p] || ['%'])[0]);
                          }}
                          className="rounded-xl border border-[#B7C8E1] bg-white px-2.5 py-2 text-[#0B1C30]"
                        >
                          {(ADMIN_SENSOR_TYPE_PARAMETERS[sensor.sensorType] || ['WATER_LEVEL']).map((p) => (
                            <option key={p} value={p}>
                              {p}
                            </option>
                          ))}
                        </select>
                        <select
                          value={threshUnit}
                          onChange={(e) => setThreshUnit(e.target.value)}
                          className="rounded-xl border border-[#B7C8E1] bg-white px-2.5 py-2 text-[#0B1C30]"
                        >
                          {(ADMIN_PARAMETER_ALLOWED_UNITS[threshParam] || ['%']).map((u) => (
                            <option key={u} value={u}>
                              {u}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="number"
                          step="any"
                          placeholder="Min Warning"
                          value={minWarning}
                          onChange={(e) => setMinWarning(e.target.value)}
                          className="rounded-xl border border-[#B7C8E1] px-2.5 py-1.5"
                        />
                        <input
                          type="number"
                          step="any"
                          placeholder="Max Warning"
                          value={maxWarning}
                          onChange={(e) => setMaxWarning(e.target.value)}
                          className="rounded-xl border border-[#B7C8E1] px-2.5 py-1.5"
                        />
                        <input
                          type="number"
                          step="any"
                          placeholder="Min Critical"
                          value={minCritical}
                          onChange={(e) => setMinCritical(e.target.value)}
                          className="rounded-xl border border-[#B7C8E1] px-2.5 py-1.5"
                        />
                        <input
                          type="number"
                          step="any"
                          placeholder="Max Critical"
                          value={maxCritical}
                          onChange={(e) => setMaxCritical(e.target.value)}
                          className="rounded-xl border border-[#B7C8E1] px-2.5 py-1.5"
                        />
                      </div>
                      <Button type="submit" variant="primary" size="sm" disabled={saving}>
                        <Save className="h-3.5 w-3.5" />
                        Save Threshold
                      </Button>
                    </form>
                  </Card>

                  <Card className="p-5 text-xs">
                    <div className="flex items-center justify-between">
                      <h3 className="font-display text-sm font-bold text-[#0B1C30]">
                        Simulate Reading
                      </h3>
                      <Badge variant="teal">SIMULATED</Badge>
                    </div>
                    <form onSubmit={handleSimulate} className="mt-3 space-y-2.5">
                      <p className="text-[#38485D]">
                        Parameter: <strong>{threshParam}</strong> ({threshUnit})
                      </p>
                      <input
                        type="number"
                        step="any"
                        value={simValue}
                        onChange={(e) => setSimValue(e.target.value)}
                        required
                        className="w-full rounded-xl border border-[#B7C8E1] px-3 py-2 text-[#0B1C30]"
                      />
                      <Button type="submit" variant="secondary" size="sm" disabled={saving}>
                        <Play className="h-3.5 w-3.5" />
                        Inject Simulated Reading
                      </Button>
                    </form>
                  </Card>
                </div>
              </div>

              <div className="space-y-6 lg:col-span-5">
                {sensor.latitude && sensor.longitude && (
                  <MapCard
                    title="Sensor Coordinates"
                    markers={[
                      {
                        id: sensor.id,
                        lat: Number(sensor.latitude),
                        lng: Number(sensor.longitude),
                        title: sensor.sensorCode,
                        subtitle: sensor.deviceName,
                        status: sensor.deviceStatus,
                      },
                    ]}
                  />
                )}

                <Card className="p-5 text-xs">
                  <div className="flex items-center gap-2">
                    <ShieldAlert className="h-4 w-4 text-[#134074]" />
                    <h3 className="font-display text-sm font-bold text-[#0B1C30]">
                      Sensor Alerts ({alerts.length})
                    </h3>
                  </div>
                  <div className="mt-3 space-y-2">
                    {alerts.length === 0 ? (
                      <p className="text-[#38485D]">No alerts generated for this sensor.</p>
                    ) : (
                      alerts.map((a) => (
                        <div key={a.id} className="flex items-center justify-between gap-2 rounded-xl border border-[#DCEAF7] p-2.5">
                          <div>
                            <div className="flex items-center gap-2">
                              <StatusBadge status={a.severity} />
                              <StatusBadge status={a.status} />
                            </div>
                            <p className="mt-1 text-[#0B1C30]">{a.message}</p>
                          </div>
                          {a.status === 'ACTIVE' && (
                            <Button variant="secondary" size="sm" onClick={() => handleAckAlert(a.id)} disabled={saving}>
                              Acknowledge
                            </Button>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </Card>

                <Card className="p-5 text-xs">
                  <h3 className="font-display text-sm font-bold text-[#0B1C30]">
                    Latest Reading Feed ({readings.length})
                  </h3>
                  <div className="mt-3 space-y-2">
                    {readings.slice(0, 8).map((r) => (
                      <div key={r.id} className="flex items-center justify-between rounded-xl border border-[#DCEAF7] p-2">
                        <div>
                          <span className="font-semibold text-[#0B1C30]">
                            {r.parameter}: {r.value} {r.unit}
                          </span>
                          <p className="text-[11px] text-[#38485D]">{formatDateTime(r.recordedAt)}</p>
                        </div>
                        <Badge variant={isSimulatedSource(r.source) ? 'teal' : 'mint'}>
                          {isSimulatedSource(r.source) ? 'SIMULATED' : 'ACTUAL'}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </Card>
              </div>
            </div>
          </div>
        )}
      </DataStateView>

      <Modal isOpen={Boolean(rotatedToken)} onClose={() => setRotatedToken('')} title="Rotated Device Token">
        <div className="space-y-3 text-xs text-[#0B1C30]">
          <p>Update your device firmware with this new token immediately:</p>
          <div className="rounded-xl border border-[#B7C8E1] bg-[#F4F8FC] p-3 font-mono break-all">
            {rotatedToken}
          </div>
          <div className="flex justify-end">
            <Button variant="primary" size="sm" onClick={() => setRotatedToken('')}>
              Done
            </Button>
          </div>
        </div>
      </Modal>
    </AdminShell>
  );
}
