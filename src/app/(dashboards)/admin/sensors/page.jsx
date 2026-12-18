'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Eye, Info, KeyRound, Play, Plus, Radio, RefreshCw, ShieldAlert } from 'lucide-react';
import { StatCard } from '../../../../components/dashboard/index.js';
import { Badge, Button, Card, DataStateView, Modal, SearchBar, StatusBadge } from '../../../../components/ui/index.js';
import { AdminShell } from '../../../../features/admin/AdminShell.jsx';
import { useAdminAuth } from '../../../../features/admin/AdminAuthContext.jsx';
import {
  ADMIN_PARAMETER_ALLOWED_UNITS,
  ADMIN_SENSOR_TYPE_PARAMETERS,
  classifySensorAlertSeverity,
  normalizeAdminSensor,
} from '../../../../features/admin/adminFormatters.js';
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

export default function AdminSensorsPage() {
  const { isAuthenticated } = useAdminAuth();
  const [state, setState] = useState(() =>
    createInitialDataState({ sensors: [], alerts: [], localities: [], summary: null })
  );

  const [search, setSearch] = useState('');
  const [localityFilter, setLocalityFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [showRegister, setShowRegister] = useState(false);
  const [issuedTokenInfo, setIssuedTokenInfo] = useState(null);
  const [simSensor, setSimSensor] = useState(null);
  const [simParam, setSimParam] = useState('WATER_LEVEL');
  const [simUnit, setSimUnit] = useState('%');
  const [simValue, setSimValue] = useState('42');

  const [form, setForm] = useState({
    deviceName: '',
    assetId: '',
    localityId: '',
    sensorType: 'WATER_LEVEL',
    latitude: '12.9716',
    longitude: '77.5946',
    defaultUnit: '%',
    tankHeightCm: '',
    tankCapacityLiters: '',
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const loadData = useCallback(async () => {
    setState((prev) => toLoadingState(prev));
    try {
      const [senRes, alertRes, locRes, sumRes] = await Promise.all([
        sensorService.listSensors(),
        sensorService.listSensorAlerts({ status: 'ACTIVE' }),
        userService.listLocalities(),
        sensorService.getSensorHealthSummary(),
      ]);
      const sensors = (senRes?.data?.sensors || []).map(normalizeAdminSensor);
      const alerts = alertRes?.data?.alerts || [];
      setState({
        status: DATA_STATUS.SUCCESS,
        source: DATA_SOURCE.LIVE,
        data: {
          sensors,
          alerts,
          localities: locRes?.data?.localities || [],
          summary: sumRes?.data?.summary || null,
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
      loadData();
    }
  }, [isAuthenticated, loadData]);

  const sensors = state.data?.sensors || [];
  const alerts = state.data?.alerts || [];
  const localities = state.data?.localities || [];
  const summary = state.data?.summary || {};

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sensors.filter((s) => {
      if (localityFilter !== 'ALL' && String(s.localityId) !== String(localityFilter)) return false;
      if (typeFilter !== 'ALL' && s.sensorType !== typeFilter) return false;
      if (statusFilter !== 'ALL' && s.deviceStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        s.sensorCode.toLowerCase().includes(q) ||
        s.deviceName.toLowerCase().includes(q) ||
        s.localityName.toLowerCase().includes(q)
      );
    });
  }, [localityFilter, search, sensors, statusFilter, typeFilter]);

  const handleRegisterSensor = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    setErrorMsg('');
    try {
      const res = await sensorService.createSensor({
        deviceName: form.deviceName.trim(),
        assetId: form.assetId.trim(),
        localityId: Number(form.localityId),
        sensorType: form.sensorType,
        latitude: Number(form.latitude),
        longitude: Number(form.longitude),
        ...(form.defaultUnit.trim() ? { defaultUnit: form.defaultUnit.trim() } : {}),
        ...(form.tankHeightCm ? { tankHeightCm: Number(form.tankHeightCm) } : {}),
        ...(form.tankCapacityLiters ? { tankCapacityLiters: Number(form.tankCapacityLiters) } : {}),
      });
      setShowRegister(false);
      setIssuedTokenInfo({
        assetId: res?.data?.sensor?.assetId || form.assetId,
        deviceToken:
          res?.data?.deviceCredentials?.deviceToken || res?.data?.deviceToken || '',
      });
      setForm({
        deviceName: '',
        assetId: '',
        localityId: '',
        sensorType: 'WATER_LEVEL',
        latitude: '12.9716',
        longitude: '77.5946',
        defaultUnit: '%',
        tankHeightCm: '',
        tankCapacityLiters: '',
      });
      setMessage('IoT sensor registered in MySQL.');
      await loadData();
    } catch (err) {
      setErrorMsg(getUserErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleSensorStatus = async (sensor, nextStatus) => {
    setSaving(true);
    setMessage('');
    setErrorMsg('');
    try {
      await sensorService.updateSensorStatus(sensor.id, nextStatus);
      setMessage(`Sensor ${sensor.sensorCode} updated to ${nextStatus}.`);
      await loadData();
    } catch (err) {
      setErrorMsg(getUserErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const openSimulateModal = (sensor) => {
    const allowedParams = ADMIN_SENSOR_TYPE_PARAMETERS[sensor.sensorType] || ['WATER_LEVEL'];
    const p = allowedParams[0];
    const u = (ADMIN_PARAMETER_ALLOWED_UNITS[p] || ['%'])[0];
    setSimSensor(sensor);
    setSimParam(p);
    setSimUnit(u);
    setSimValue('55');
  };

  const handleSimulateSubmit = async (e) => {
    e.preventDefault();
    if (!simSensor) return;
    setSaving(true);
    setMessage('');
    setErrorMsg('');
    try {
      await sensorService.simulateReading({
        sensorId: simSensor.id,
        parameter: simParam,
        unit: simUnit,
        value: Number(simValue),
        recordedAt: new Date().toISOString(),
        source: 'SIMULATED',
      });
      setSimSensor(null);
      setMessage(`Simulated ${simParam} reading recorded for ${simSensor.sensorCode}.`);
      await loadData();
    } catch (err) {
      setErrorMsg(getUserErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminShell
      activeItemId="sensors"
      title="Global IoT Sensor Registry"
      breadcrumbs={[{ label: 'Sensor Management' }]}
      headerRightSlot={
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={loadData}>
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              setErrorMsg('');
              setShowRegister(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Register Sensor
          </Button>
        </div>
      }
    >
      <DataStateView status={state.status} error={state.error} onRetry={loadData}>
        {message && (
          <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900">
            {message}
          </div>
        )}
        {errorMsg && (
          <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-900">
            {errorMsg}
          </div>
        )}

        <Card className="mb-6 border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-900">
          <div className="flex items-start gap-2.5">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <span>
              <strong>ACTUAL vs SIMULATED Telemetry:</strong> Hardware sensors authenticate with device tokens over HTTP ingest, while Admin test injections are permanently tagged <Badge variant="teal">SIMULATED</Badge> in MySQL.
            </span>
          </div>
        </Card>

        <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard label="Total Sensors" value={sensors.length} icon={Radio} />
          <StatCard label="Online Health" value={Number(summary.online ?? 0)} icon={Radio} />
          <StatCard label="Offline Health" value={Number(summary.offline ?? 0)} icon={ShieldAlert} />
          <StatCard label="Active Alerts" value={alerts.length} icon={ShieldAlert} />
        </section>

        <Card className="mt-6 p-4">
          <div className="grid gap-3 md:grid-cols-4">
            <SearchBar
              value={search}
              onChange={setSearch}
              placeholder="Search Asset ID, device name, or locality..."
            />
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
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-xs text-[#0B1C30]"
            >
              <option value="ALL">All Sensor Types</option>
              <option value="WATER_FLOW">WATER_FLOW</option>
              <option value="WATER_LEVEL">WATER_LEVEL</option>
              <option value="WATER_QUALITY">WATER_QUALITY</option>
              <option value="MULTI_PARAMETER">MULTI_PARAMETER</option>
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-xs text-[#0B1C30]"
            >
              <option value="ALL">All Device Statuses</option>
              <option value="ACTIVE">ACTIVE</option>
              <option value="MAINTENANCE">MAINTENANCE</option>
              <option value="INACTIVE">INACTIVE</option>
            </select>
          </div>
        </Card>

        <section className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((s) => {
            const severity = classifySensorAlertSeverity(s, alerts);
            return (
              <Card key={s.id} className="p-5 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono font-bold text-[#134074]">{s.sensorCode}</span>
                    <h3 className="mt-0.5 text-sm font-bold text-[#0B1C30]">{s.deviceName}</h3>
                    <p className="text-[11px] text-[#38485D]">{s.localityName}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <StatusBadge status={s.deviceStatus} />
                    <StatusBadge status={severity} />
                  </div>
                </div>

                <div className="mt-3 rounded-xl bg-[#F4F8FC] p-2.5 text-[11px] text-[#38485D]">
                  <p><strong>Type:</strong> {s.sensorType}</p>
                  <p><strong>Last Heartbeat:</strong> {s.lastSeenFormatted}</p>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <Link href={`/admin/sensors/${s.id}`}>
                    <Button variant="primary" size="sm">
                      <Eye className="h-3.5 w-3.5" />
                      Configure &amp; Telemetry
                    </Button>
                  </Link>
                  <Button variant="secondary" size="sm" onClick={() => openSimulateModal(s)}>
                    <Play className="h-3.5 w-3.5" />
                    Simulate
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={saving}
                    onClick={() =>
                      handleToggleSensorStatus(
                        s,
                        s.deviceStatus === 'ACTIVE' ? 'MAINTENANCE' : 'ACTIVE'
                      )
                    }
                  >
                    {s.deviceStatus === 'ACTIVE' ? 'Maintenance' : 'Activate'}
                  </Button>
                </div>
              </Card>
            );
          })}
        </section>
      </DataStateView>

      {/* Register Sensor Modal */}
      <Modal isOpen={showRegister} onClose={() => setShowRegister(false)} title="Register IoT Sensor Device">
        <form onSubmit={handleRegisterSensor} className="space-y-3 text-xs">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-semibold text-[#0B1C30]">Device Name</label>
              <input
                type="text"
                value={form.deviceName}
                onChange={(e) => setForm((p) => ({ ...p, deviceName: e.target.value }))}
                required
                placeholder="North Zone Reservoir Probe"
                className="w-full rounded-xl border border-[#B7C8E1] px-3 py-2 text-[#0B1C30]"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold text-[#0B1C30]">Asset ID</label>
              <input
                type="text"
                value={form.assetId}
                onChange={(e) => setForm((p) => ({ ...p, assetId: e.target.value }))}
                required
                placeholder="AQX-SENS-NZ-01"
                className="w-full rounded-xl border border-[#B7C8E1] px-3 py-2 text-[#0B1C30]"
              />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-semibold text-[#0B1C30]">Locality</label>
              <select
                value={form.localityId}
                onChange={(e) => setForm((p) => ({ ...p, localityId: e.target.value }))}
                required
                className="w-full rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-[#0B1C30]"
              >
                <option value="">Select Locality...</option>
                {localities.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block font-semibold text-[#0B1C30]">Sensor Type</label>
              <select
                value={form.sensorType}
                onChange={(e) => setForm((p) => ({ ...p, sensorType: e.target.value }))}
                className="w-full rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-[#0B1C30]"
              >
                <option value="WATER_LEVEL">WATER_LEVEL</option>
                <option value="WATER_QUALITY">WATER_QUALITY</option>
                <option value="WATER_FLOW">WATER_FLOW</option>
                <option value="MULTI_PARAMETER">MULTI_PARAMETER</option>
              </select>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block font-semibold text-[#0B1C30]">Latitude</label>
              <input
                type="number"
                step="any"
                value={form.latitude}
                onChange={(e) => setForm((p) => ({ ...p, latitude: e.target.value }))}
                required
                className="w-full rounded-xl border border-[#B7C8E1] px-3 py-2 text-[#0B1C30]"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold text-[#0B1C30]">Longitude</label>
              <input
                type="number"
                step="any"
                value={form.longitude}
                onChange={(e) => setForm((p) => ({ ...p, longitude: e.target.value }))}
                required
                className="w-full rounded-xl border border-[#B7C8E1] px-3 py-2 text-[#0B1C30]"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold text-[#0B1C30]">Default Unit</label>
              <input
                type="text"
                value={form.defaultUnit}
                onChange={(e) => setForm((p) => ({ ...p, defaultUnit: e.target.value }))}
                className="w-full rounded-xl border border-[#B7C8E1] px-3 py-2 text-[#0B1C30]"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" size="sm" onClick={() => setShowRegister(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" disabled={saving}>
              {saving ? 'Registering...' : 'Register Device'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* One-time Device Token Display Modal */}
      <Modal
        isOpen={Boolean(issuedTokenInfo)}
        onClose={() => setIssuedTokenInfo(null)}
        title="Device Token Generated (Shown Once)"
      >
        {issuedTokenInfo && (
          <div className="space-y-3 text-xs text-[#0B1C30]">
            <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-amber-900">
              <KeyRound className="mt-0.5 h-4 w-4 shrink-0" />
              <span>Copy and provision this token to your ESP32 / IoT hardware now. Only its SHA-256 hash is stored in MySQL.</span>
            </div>
            <div className="rounded-xl border border-[#B7C8E1] bg-[#F4F8FC] p-3 font-mono text-xs break-all">
              <p><strong>Asset:</strong> {issuedTokenInfo.assetId}</p>
              <p className="mt-1"><strong>Token:</strong> {issuedTokenInfo.deviceToken}</p>
            </div>
            <div className="flex justify-end">
              <Button variant="primary" size="sm" onClick={() => setIssuedTokenInfo(null)}>
                I Have Copied the Token
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Simulate Reading Modal */}
      <Modal
        isOpen={Boolean(simSensor)}
        onClose={() => setSimSensor(null)}
        title={`Simulate Reading • ${simSensor?.sensorCode || ''}`}
      >
        <form onSubmit={handleSimulateSubmit} className="space-y-3 text-xs">
          <Badge variant="teal">Tagged SIMULATED in Database</Badge>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-semibold text-[#0B1C30]">Parameter</label>
              <select
                value={simParam}
                onChange={(e) => {
                  const p = e.target.value;
                  setSimParam(p);
                  setSimUnit((ADMIN_PARAMETER_ALLOWED_UNITS[p] || ['%'])[0]);
                }}
                className="w-full rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-[#0B1C30]"
              >
                {(ADMIN_SENSOR_TYPE_PARAMETERS[simSensor?.sensorType] || ['WATER_LEVEL']).map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block font-semibold text-[#0B1C30]">Unit</label>
              <select
                value={simUnit}
                onChange={(e) => setSimUnit(e.target.value)}
                className="w-full rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-[#0B1C30]"
              >
                {(ADMIN_PARAMETER_ALLOWED_UNITS[simParam] || ['%']).map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block font-semibold text-[#0B1C30]">Value</label>
            <input
              type="number"
              step="any"
              value={simValue}
              onChange={(e) => setSimValue(e.target.value)}
              required
              className="w-full rounded-xl border border-[#B7C8E1] px-3 py-2 text-[#0B1C30]"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" size="sm" onClick={() => setSimSensor(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" disabled={saving}>
              {saving ? 'Injecting...' : 'Send Simulated Reading'}
            </Button>
          </div>
        </form>
      </Modal>
    </AdminShell>
  );
}
