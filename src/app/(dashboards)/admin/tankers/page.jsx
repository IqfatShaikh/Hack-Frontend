'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Eye, Plus, RefreshCw, Truck } from 'lucide-react';
import { StatCard } from '../../../../components/dashboard/index.js';
import { Badge, Button, Card, DataStateView, Modal, SearchBar, StatusBadge } from '../../../../components/ui/index.js';
import { AdminShell } from '../../../../features/admin/AdminShell.jsx';
import { useAdminAuth } from '../../../../features/admin/AdminAuthContext.jsx';
import { normalizeAdminBooking } from '../../../../features/admin/adminFormatters.js';
import { tankerService } from '../../../../features/tankers/tankerService.js';
import { userService } from '../../../../features/users/userService.js';
import { getUserErrorMessage } from '../../../../lib/apiError.js';
import {
  createInitialDataState,
  DATA_SOURCE,
  DATA_STATUS,
  toErrorState,
  toLoadingState,
} from '../../../../lib/dataState.js';

export default function AdminTankersPage() {
  const { isAuthenticated } = useAdminAuth();
  const [state, setState] = useState(() =>
    createInitialDataState({ tankers: [], bookings: [], localities: [], officers: [] })
  );

  const [tab, setTab] = useState('bookings'); // 'bookings' | 'fleet'
  const [search, setSearch] = useState('');
  const [localityFilter, setLocalityFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [showCreateTanker, setShowCreateTanker] = useState(false);
  const [tankerForm, setTankerForm] = useState({
    tankerName: '',
    capacity: '10000',
    tankerType: 'POTABLE',
    localityId: '',
  });
  const [assignModalBooking, setAssignModalBooking] = useState(null);
  const [selectedTankerId, setSelectedTankerId] = useState('');
  const [selectedOfficerId, setSelectedOfficerId] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const loadData = useCallback(async () => {
    setState((prev) => toLoadingState(prev));
    try {
      const [tRes, bRes, lRes, gtRes] = await Promise.all([
        tankerService.listTankers(),
        tankerService.listBookings(),
        userService.listLocalities(),
        userService.listUsers({ role: 'GROUND_TEAM' }),
      ]);
      const tankers = tRes?.data?.tankers || [];
      const bookings = (bRes?.data?.bookings || []).map(normalizeAdminBooking);
      setState({
        status: DATA_STATUS.SUCCESS,
        source: DATA_SOURCE.LIVE,
        data: {
          tankers,
          bookings,
          localities: lRes?.data?.localities || [],
          officers: gtRes?.data?.users || [],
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

  const tankers = state.data?.tankers || [];
  const bookings = state.data?.bookings || [];
  const localities = state.data?.localities || [];
  const officers = state.data?.officers || [];

  const filteredBookings = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bookings.filter((b) => {
      if (localityFilter !== 'ALL' && String(b.localityId) !== String(localityFilter)) return false;
      if (statusFilter !== 'ALL' && b.status !== statusFilter) return false;
      if (!q) return true;
      return (
        b.bookingCode.toLowerCase().includes(q) ||
        b.citizenName.toLowerCase().includes(q) ||
        b.location.toLowerCase().includes(q) ||
        b.localityName.toLowerCase().includes(q)
      );
    });
  }, [bookings, localityFilter, search, statusFilter]);

  const handleCreateTanker = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    setErrorMsg('');
    try {
      await tankerService.createTanker({
        tankerName: tankerForm.tankerName.trim(),
        capacity: Number(tankerForm.capacity),
        tankerType: tankerForm.tankerType,
        localityId: Number(tankerForm.localityId),
      });
      setShowCreateTanker(false);
      setTankerForm({ tankerName: '', capacity: '10000', tankerType: 'POTABLE', localityId: '' });
      setMessage('Tanker resource registered in MySQL.');
      await loadData();
    } catch (err) {
      setErrorMsg(getUserErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleBookingAction = async (booking, action) => {
    setSaving(true);
    setMessage('');
    setErrorMsg('');
    try {
      if (action === 'APPROVE') await tankerService.approveBooking(booking.id, {});
      if (action === 'DISPATCH') await tankerService.dispatchBooking(booking.id, {});
      if (action === 'REJECT') {
        await tankerService.rejectBooking(booking.id, { reason: 'Rejected by Platform Admin' });
      }
      if (action === 'CANCEL') {
        await tankerService.cancelBooking(booking.id, { reason: 'Cancelled by Platform Admin' });
      }
      setMessage(`Booking ${booking.bookingCode} updated (${action}).`);
      await loadData();
    } catch (err) {
      setErrorMsg(getUserErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    if (!assignModalBooking) return;
    setSaving(true);
    setMessage('');
    setErrorMsg('');
    try {
      const payload = {};
      if (selectedTankerId) payload.tankerId = Number(selectedTankerId);
      if (selectedOfficerId) payload.groundTeamId = Number(selectedOfficerId);
      await tankerService.assignBooking(assignModalBooking.id, payload);
      setAssignModalBooking(null);
      setMessage(`Allocation saved for ${assignModalBooking.bookingCode}.`);
      await loadData();
    } catch (err) {
      setErrorMsg(getUserErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleTankerStatusToggle = async (tanker, nextStatus) => {
    setSaving(true);
    setErrorMsg('');
    try {
      await tankerService.updateTankerStatus(tanker.id, { availabilityStatus: nextStatus });
      setMessage(`Tanker ${tanker.tankerName} set to ${nextStatus}.`);
      await loadData();
    } catch (err) {
      setErrorMsg(getUserErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminShell
      activeItemId="tankers"
      title="Global Tanker Fleet & Bookings"
      breadcrumbs={[{ label: 'Tanker Management' }]}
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
              setShowCreateTanker(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Register Tanker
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

        <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard label="Fleet Tankers" value={tankers.length} icon={Truck} />
          <StatCard
            label="Available Tankers"
            value={tankers.filter((t) => t.availabilityStatus === 'AVAILABLE').length}
            icon={CheckCircle2}
          />
          <StatCard label="Total Bookings" value={bookings.length} icon={Truck} />
          <StatCard
            label="Pending Approval"
            value={bookings.filter((b) => b.status === 'PENDING').length}
            icon={Truck}
          />
        </section>

        <div className="mt-6 flex gap-2">
          <button
            type="button"
            onClick={() => setTab('bookings')}
            className={`rounded-xl px-4 py-2 text-xs font-semibold ${
              tab === 'bookings'
                ? 'bg-[#0B2545] text-white'
                : 'border border-[#B7C8E1] bg-white text-[#0B1C30]'
            }`}
          >
            Citizen Bookings ({bookings.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('fleet')}
            className={`rounded-xl px-4 py-2 text-xs font-semibold ${
              tab === 'fleet'
                ? 'bg-[#0B2545] text-white'
                : 'border border-[#B7C8E1] bg-white text-[#0B1C30]'
            }`}
          >
            Tanker Fleet ({tankers.length})
          </button>
        </div>

        {tab === 'bookings' ? (
          <>
            <Card className="mt-4 p-4">
              <div className="grid gap-3 md:grid-cols-4">
                <SearchBar
                  value={search}
                  onChange={setSearch}
                  placeholder="Search booking code, citizen, address..."
                  className="md:col-span-2"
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
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-xs text-[#0B1C30]"
                >
                  <option value="ALL">All Statuses</option>
                  <option value="PENDING">PENDING</option>
                  <option value="APPROVED">APPROVED</option>
                  <option value="DISPATCHED">DISPATCHED</option>
                  <option value="DELIVERED">DELIVERED</option>
                  <option value="CANCELLED">CANCELLED</option>
                  <option value="REJECTED">REJECTED</option>
                </select>
              </div>
            </Card>

            <Card className="mt-4 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#B7C8E1] bg-[#EAF1FF] text-[11px] uppercase tracking-wider text-[#134074]">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Booking</th>
                      <th className="px-4 py-3 font-semibold">Citizen &amp; Locality</th>
                      <th className="px-4 py-3 font-semibold">Quantity</th>
                      <th className="px-4 py-3 font-semibold">Allocated Tanker / Driver</th>
                      <th className="px-4 py-3 font-semibold">Status</th>
                      <th className="px-4 py-3 text-right font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DCEAF7]">
                    {filteredBookings.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-4 py-8 text-center text-[#38485D]">
                          No bookings found.
                        </td>
                      </tr>
                    ) : (
                      filteredBookings.map((b) => (
                        <tr key={b.id} className="hover:bg-[#F4F8FC]">
                          <td className="px-4 py-3 font-mono font-bold text-[#0B2545]">
                            {b.bookingCode}
                            <p className="font-sans text-[11px] font-normal text-[#38485D]">
                              {b.bookingDate}
                            </p>
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-[#0B1C30]">{b.citizenName}</p>
                            <p className="text-[11px] text-[#38485D]">
                              {b.localityName} • {b.location}
                            </p>
                          </td>
                          <td className="px-4 py-3 font-semibold text-[#0B1C30]">
                            {b.requestedQuantity.toLocaleString()} L
                          </td>
                          <td className="px-4 py-3 text-[#0B1C30]">
                            <p>{b.assignedTanker}</p>
                            {b.assignedOfficerName && (
                              <p className="text-[11px] text-[#38485D]">Driver: {b.assignedOfficerName}</p>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <StatusBadge status={b.status} />
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex flex-wrap justify-end gap-1.5">
                              {b.status === 'PENDING' && (
                                <Button
                                  variant="primary"
                                  size="sm"
                                  disabled={saving}
                                  onClick={() => handleBookingAction(b, 'APPROVE')}
                                >
                                  Approve
                                </Button>
                              )}
                              {['PENDING', 'APPROVED'].includes(b.status) && (
                                <Button
                                  variant="secondary"
                                  size="sm"
                                  onClick={() => {
                                    setAssignModalBooking(b);
                                    setSelectedTankerId(b.allocatedTankerId ? String(b.allocatedTankerId) : '');
                                    setSelectedOfficerId(b.assignedGroundTeamId ? String(b.assignedGroundTeamId) : '');
                                  }}
                                >
                                  Allocate
                                </Button>
                              )}
                              {b.status === 'APPROVED' && b.allocatedTankerId && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  disabled={saving}
                                  onClick={() => handleBookingAction(b, 'DISPATCH')}
                                >
                                  Dispatch
                                </Button>
                              )}
                              <Link href={`/admin/tankers/${b.id}`}>
                                <Button variant="secondary" size="sm">
                                  <Eye className="h-3.5 w-3.5" />
                                </Button>
                              </Link>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </Card>
          </>
        ) : (
          <section className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {tankers.map((t) => (
              <Card key={t.id} className="p-5 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Badge variant="mint">{t.tankerType}</Badge>
                    <h3 className="mt-1.5 text-sm font-bold text-[#0B1C30]">{t.tankerName}</h3>
                    <p className="text-[#38485D]">{t.locality?.name || `Locality #${t.localityId}`}</p>
                  </div>
                  <StatusBadge status={t.availabilityStatus} />
                </div>
                <p className="mt-3 font-mono font-bold text-[#134074]">
                  Capacity: {Number(t.capacity).toLocaleString()} L
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {t.availabilityStatus !== 'AVAILABLE' && t.availabilityStatus !== 'DISPATCHED' && (
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={saving}
                      onClick={() => handleTankerStatusToggle(t, 'AVAILABLE')}
                    >
                      Set Available
                    </Button>
                  )}
                  {t.availabilityStatus === 'AVAILABLE' && (
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={saving}
                      onClick={() => handleTankerStatusToggle(t, 'MAINTENANCE')}
                    >
                      Set Maintenance
                    </Button>
                  )}
                </div>
              </Card>
            ))}
          </section>
        )}
      </DataStateView>

      {/* Register Tanker Modal */}
      <Modal isOpen={showCreateTanker} onClose={() => setShowCreateTanker(false)} title="Register Fleet Tanker">
        <form onSubmit={handleCreateTanker} className="space-y-3 text-xs">
          <div>
            <label className="mb-1 block font-semibold text-[#0B1C30]">Tanker Name / Registration</label>
            <input
              type="text"
              value={tankerForm.tankerName}
              onChange={(e) => setTankerForm((p) => ({ ...p, tankerName: e.target.value }))}
              required
              placeholder="e.g. AQX-TNK-NORTH-04"
              className="w-full rounded-xl border border-[#B7C8E1] px-3 py-2 text-[#0B1C30]"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-semibold text-[#0B1C30]">Capacity (Liters)</label>
              <input
                type="number"
                min="100"
                value={tankerForm.capacity}
                onChange={(e) => setTankerForm((p) => ({ ...p, capacity: e.target.value }))}
                required
                className="w-full rounded-xl border border-[#B7C8E1] px-3 py-2 text-[#0B1C30]"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold text-[#0B1C30]">Type</label>
              <select
                value={tankerForm.tankerType}
                onChange={(e) => setTankerForm((p) => ({ ...p, tankerType: e.target.value }))}
                className="w-full rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-[#0B1C30]"
              >
                <option value="POTABLE">POTABLE</option>
                <option value="NON_POTABLE">NON_POTABLE</option>
                <option value="EMERGENCY">EMERGENCY</option>
                <option value="INDUSTRIAL">INDUSTRIAL</option>
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block font-semibold text-[#0B1C30]">Locality</label>
            <select
              value={tankerForm.localityId}
              onChange={(e) => setTankerForm((p) => ({ ...p, localityId: e.target.value }))}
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
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" size="sm" onClick={() => setShowCreateTanker(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" disabled={saving}>
              {saving ? 'Registering...' : 'Register Tanker'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Allocate Tanker / Ground Team Modal */}
      <Modal
        isOpen={Boolean(assignModalBooking)}
        onClose={() => setAssignModalBooking(null)}
        title={`Allocate Tanker • ${assignModalBooking?.bookingCode || ''}`}
      >
        <form onSubmit={handleAssignSubmit} className="space-y-3 text-xs">
          <div>
            <label className="mb-1 block font-semibold text-[#0B1C30]">Available Tanker</label>
            <select
              value={selectedTankerId}
              onChange={(e) => setSelectedTankerId(e.target.value)}
              className="w-full rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-[#0B1C30]"
            >
              <option value="">Select Tanker...</option>
              {tankers
                .filter((t) => t.availabilityStatus === 'AVAILABLE' || Number(t.id) === Number(selectedTankerId))
                .map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.tankerName} ({Number(t.capacity).toLocaleString()} L • {t.locality?.name || `#${t.localityId}`})
                  </option>
                ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block font-semibold text-[#0B1C30]">Ground Team Driver</label>
            <select
              value={selectedOfficerId}
              onChange={(e) => setSelectedOfficerId(e.target.value)}
              className="w-full rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-[#0B1C30]"
            >
              <option value="">Select Ground Team Officer...</option>
              {officers
                .filter((o) => o.isActive !== false)
                .map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name} ({o.locality?.name || `#${o.localityId}`})
                  </option>
                ))}
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" size="sm" onClick={() => setAssignModalBooking(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" disabled={saving}>
              {saving ? 'Saving...' : 'Save Allocation'}
            </Button>
          </div>
        </form>
      </Modal>
    </AdminShell>
  );
}
