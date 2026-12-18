'use client';

import { use, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  Radio,
  Save,
  ShieldCheck,
  Truck,
  Users,
} from 'lucide-react';
import { StatCard } from '../../../../../components/dashboard/index.js';
import { Badge, Button, Card, DataStateView, StatusBadge } from '../../../../../components/ui/index.js';
import { AdminShell } from '../../../../../features/admin/AdminShell.jsx';
import { useAdminAuth } from '../../../../../features/admin/AdminAuthContext.jsx';
import {
  normalizeAdminBooking,
  normalizeAdminIncident,
  normalizeAdminLocality,
  normalizeAdminSensor,
  normalizeAdminUser,
} from '../../../../../features/admin/adminFormatters.js';
import { incidentService } from '../../../../../features/incidents/incidentService.js';
import { sensorService } from '../../../../../features/sensors/sensorService.js';
import { tankerService } from '../../../../../features/tankers/tankerService.js';
import { userService } from '../../../../../features/users/userService.js';
import { getUserErrorMessage } from '../../../../../lib/apiError.js';
import {
  createInitialDataState,
  DATA_SOURCE,
  DATA_STATUS,
  toErrorState,
  toLoadingState,
} from '../../../../../lib/dataState.js';

export default function AdminLocalityDetailPage({ params }) {
  const { id } = use(params);
  const { isAuthenticated } = useAdminAuth();

  const [state, setState] = useState(() =>
    createInitialDataState({
      locality: null,
      members: [],
      heads: [],
      incidents: [],
      sensors: [],
      bookings: [],
    })
  );
  const [nameInput, setNameInput] = useState('');
  const [descInput, setDescInput] = useState('');
  const [selectedHeadId, setSelectedHeadId] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const loadLocality = useCallback(async () => {
    setState((prev) => toLoadingState(prev));
    try {
      const [locRes, memRes, headRes, incRes, senRes, bkRes] = await Promise.allSettled([
        userService.getLocalityById(id),
        userService.getLocalityMembers(id),
        userService.listUsers({ role: 'LOCALITY_HEAD' }),
        incidentService.listIncidents({ localityId: id }),
        sensorService.listSensors({ localityId: id }),
        tankerService.listBookings({ localityId: id }),
      ]);

      if (locRes.status === 'rejected') {
        throw locRes.reason;
      }

      const locality = normalizeAdminLocality(locRes.value?.data?.locality);
      setNameInput(locality?.name || '');
      setDescInput(locality?.description || '');
      setSelectedHeadId(locality?.headId ? String(locality.headId) : '');

      setState({
        status: DATA_STATUS.SUCCESS,
        source: DATA_SOURCE.LIVE,
        data: {
          locality,
          members:
            memRes.status === 'fulfilled'
              ? (memRes.value?.data?.members || []).map(normalizeAdminUser)
              : [],
          heads: headRes.status === 'fulfilled' ? headRes.value?.data?.users || [] : [],
          incidents:
            incRes.status === 'fulfilled'
              ? (incRes.value?.data?.incidents || []).map(normalizeAdminIncident)
              : [],
          sensors:
            senRes.status === 'fulfilled'
              ? (senRes.value?.data?.sensors || []).map(normalizeAdminSensor)
              : [],
          bookings:
            bkRes.status === 'fulfilled'
              ? (bkRes.value?.data?.bookings || []).map(normalizeAdminBooking)
              : [],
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
      loadLocality();
    }
  }, [id, isAuthenticated, loadLocality]);

  const data = state.data || {};
  const locality = data.locality;
  const members = data.members || [];
  const heads = data.heads || [];
  const incidents = data.incidents || [];
  const sensors = data.sensors || [];
  const bookings = data.bookings || [];

  const handleSaveDetails = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    setErrorMsg('');
    try {
      await userService.updateLocality(id, {
        name: nameInput.trim(),
        description: descInput.trim(),
      });
      setMessage('Locality information saved.');
      await loadLocality();
    } catch (err) {
      setErrorMsg(getUserErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleAssignHead = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    setErrorMsg('');
    try {
      await userService.assignLocalityHead(id, selectedHeadId ? Number(selectedHeadId) : null);
      setMessage('Locality Head assignment updated.');
      await loadLocality();
    } catch (err) {
      setErrorMsg(getUserErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminShell
      activeItemId="localities"
      title={locality ? `Locality • ${locality.name}` : `Locality #${id}`}
      breadcrumbs={[
        { label: 'Locality Management', href: '/admin/localities' },
        { label: locality?.name || `#${id}` },
      ]}
      headerRightSlot={
        <Link href="/admin/localities">
          <Button variant="secondary" size="sm">
            <ArrowLeft className="h-4 w-4" />
            All Localities
          </Button>
        </Link>
      }
    >
      <DataStateView status={state.status} error={state.error} onRetry={loadLocality}>
        {locality && (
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

            <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <StatCard label="Locality Members" value={members.length} icon={Users} />
              <StatCard label="Incidents" value={incidents.length} icon={AlertTriangle} />
              <StatCard label="IoT Sensors" value={sensors.length} icon={Radio} />
              <StatCard label="Tanker Bookings" value={bookings.length} icon={Truck} />
            </section>

            <div className="grid gap-6 lg:grid-cols-12">
              <Card className="p-6 lg:col-span-6">
                <h3 className="font-display text-sm font-bold text-[#0B1C30]">
                  Locality Details
                </h3>
                <form onSubmit={handleSaveDetails} className="mt-4 space-y-3 text-xs">
                  <div>
                    <label className="mb-1 block font-semibold text-[#0B1C30]">Name</label>
                    <input
                      type="text"
                      value={nameInput}
                      onChange={(e) => setNameInput(e.target.value)}
                      required
                      className="w-full rounded-xl border border-[#B7C8E1] px-3 py-2 text-[#0B1C30]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-[#0B1C30]">Description</label>
                    <textarea
                      rows={3}
                      value={descInput}
                      onChange={(e) => setDescInput(e.target.value)}
                      className="w-full rounded-xl border border-[#B7C8E1] px-3 py-2 text-[#0B1C30]"
                    />
                  </div>
                  <Button type="submit" variant="primary" size="sm" disabled={saving}>
                    <Save className="h-4 w-4" />
                    {saving ? 'Saving...' : 'Update Locality'}
                  </Button>
                </form>
              </Card>

              <Card className="p-6 lg:col-span-6">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-sm font-bold text-[#0B1C30]">
                    Assigned Locality Head
                  </h3>
                  <Badge variant={locality.headId ? 'mint' : 'slate'}>
                    {locality.headId ? 'Assigned' : 'Unassigned'}
                  </Badge>
                </div>
                {locality.headId && (
                  <div className="mt-3 rounded-xl border border-[#DCEAF7] bg-[#F4F8FC] p-3 text-xs">
                    <p className="font-bold text-[#0B1C30]">{locality.headName}</p>
                    {locality.headEmail && <p className="text-[#38485D]">{locality.headEmail}</p>}
                  </div>
                )}
                <form onSubmit={handleAssignHead} className="mt-4 space-y-3 text-xs">
                  <div>
                    <label className="mb-1 block font-semibold text-[#0B1C30]">
                      Reassign Locality Head
                    </label>
                    <select
                      value={selectedHeadId}
                      onChange={(e) => setSelectedHeadId(e.target.value)}
                      className="w-full rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-[#0B1C30]"
                    >
                      <option value="">Unassign Head</option>
                      {heads.map((h) => (
                        <option key={h.id} value={h.id}>
                          {h.name} ({h.email})
                        </option>
                      ))}
                    </select>
                  </div>
                  <Button type="submit" variant="secondary" size="sm" disabled={saving}>
                    <ShieldCheck className="h-4 w-4" />
                    Save Head Assignment
                  </Button>
                </form>
              </Card>
            </div>

            {/* Members + Recent Incidents */}
            <div className="grid gap-6 lg:grid-cols-2">
              <Card className="p-5">
                <h3 className="font-display text-sm font-bold text-[#0B1C30]">
                  Locality Staff &amp; Citizens ({members.length})
                </h3>
                <div className="mt-3 space-y-2 text-xs">
                  {members.length === 0 ? (
                    <p className="text-[#38485D]">No users currently assigned to this locality.</p>
                  ) : (
                    members.slice(0, 10).map((m) => (
                      <Link
                        key={m.id}
                        href={`/admin/users/${m.id}`}
                        className="flex items-center justify-between rounded-xl border border-[#DCEAF7] p-2.5 hover:bg-[#F4F8FC]"
                      >
                        <div>
                          <p className="font-semibold text-[#0B1C30]">{m.name}</p>
                          <p className="text-[11px] text-[#38485D]">{m.email}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant="mint">{m.role}</Badge>
                          <StatusBadge status={m.statusLabel} />
                        </div>
                      </Link>
                    ))
                  )}
                </div>
              </Card>

              <Card className="p-5">
                <h3 className="font-display text-sm font-bold text-[#0B1C30]">
                  Locality Incidents ({incidents.length})
                </h3>
                <div className="mt-3 space-y-2 text-xs">
                  {incidents.length === 0 ? (
                    <p className="text-[#38485D]">No incidents reported in this locality.</p>
                  ) : (
                    incidents.slice(0, 10).map((inc) => (
                      <Link
                        key={inc.id}
                        href={`/admin/incidents/${inc.id}`}
                        className="flex items-center justify-between rounded-xl border border-[#DCEAF7] p-2.5 hover:bg-[#F4F8FC]"
                      >
                        <div>
                          <p className="font-mono font-bold text-[#0B2545]">{inc.incidentCode}</p>
                          <p className="text-[#0B1C30]">{inc.categoryLabel}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <StatusBadge status={inc.priority} />
                          <StatusBadge status={inc.status} />
                        </div>
                      </Link>
                    ))
                  )}
                </div>
              </Card>
            </div>
          </div>
        )}
      </DataStateView>
    </AdminShell>
  );
}
