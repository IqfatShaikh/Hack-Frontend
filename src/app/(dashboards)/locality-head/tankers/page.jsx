'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  ClipboardList,
  Clock,
  Info,
  RefreshCw,
  Truck,
  XCircle,
} from 'lucide-react';
import { StatCard } from '../../../../components/dashboard/index.js';
import {
  Badge,
  Button,
  Card,
  DataStateView,
  Modal,
  SearchBar,
  StatusBadge,
} from '../../../../components/ui/index.js';
import { useLocalityHeadAuth } from '../../../../features/locality-head/LocalityHeadAuthContext.jsx';
import { LocalityHeadShell } from '../../../../features/locality-head/LocalityHeadShell.jsx';
import { normalizeLocalityBooking } from '../../../../features/locality-head/localityHeadFormatters.js';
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

function TankerManagementContent() {
  const { localityId, localityName, refreshUnreadCount } = useLocalityHeadAuth();
  const [state, setState] = useState(() =>
    createInitialDataState({ source: DATA_SOURCE.LIVE_API })
  );
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [modalAction, setModalAction] = useState(null); // { type: 'APPROVE' | 'REJECT' | 'ASSIGN' | 'DISPATCH' | 'CANCEL', booking }
  const [selectedTankerId, setSelectedTankerId] = useState('');
  const [selectedGroundTeamId, setSelectedGroundTeamId] = useState('');
  const [actionNote, setActionNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const loadTankerData = useCallback(async () => {
    setState((prev) => (prev.data ? prev : toLoadingState(prev)));
    try {
      const [bookingsRes, tankersRes, membersRes] = await Promise.all([
        tankerService.listBookings(),
        tankerService.listTankers(),
        localityId
          ? userService.getLocalityMembers(localityId).catch(() => ({ data: { users: [] } }))
          : Promise.resolve({ data: { users: [] } }),
      ]);

      const bookings = (bookingsRes?.data?.bookings || [])
        .map(normalizeLocalityBooking)
        .filter(Boolean);
      const tankers = tankersRes?.data?.tankers || [];
      const officers = (membersRes?.data?.users || []).filter(
        (m) => m.role === 'GROUND_TEAM' && m.isActive !== false
      );

      setState({
        status: DATA_STATUS.SUCCESS,
        source: DATA_SOURCE.LIVE_API,
        error: null,
        data: { bookings, tankers, officers },
        lastUpdatedAt: new Date().toISOString(),
      });
    } catch (err) {
      setState((prev) => toErrorState(err, prev));
    }
  }, [localityId]);

  useEffect(() => {
    loadTankerData();
  }, [loadTankerData]);

  const bookings = useMemo(() => state.data?.bookings || [], [state.data?.bookings]);
  const tankers = useMemo(() => state.data?.tankers || [], [state.data?.tankers]);
  const officers = useMemo(() => state.data?.officers || [], [state.data?.officers]);

  const totalRequests = bookings.length;
  const pendingRequests = bookings.filter((b) => b.status === 'PENDING').length;
  const approvedRequests = bookings.filter(
    (b) => b.status === 'APPROVED' || b.status === 'DISPATCHED'
  ).length;
  const completedDeliveries = bookings.filter((b) => b.status === 'DELIVERED').length;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bookings.filter((b) => {
      if (statusFilter !== 'ALL' && b.status !== statusFilter) {
        return false;
      }
      if (!q) {
        return true;
      }
      return (
        b.bookingCode.toLowerCase().includes(q) ||
        b.citizenName.toLowerCase().includes(q) ||
        b.location.toLowerCase().includes(q) ||
        b.assignedTanker.toLowerCase().includes(q)
      );
    });
  }, [bookings, search, statusFilter]);

  const openActionModal = (type, booking) => {
    setModalAction({ type, booking });
    setActionNote('');
    const availTanker = tankers.find((t) => t.availabilityStatus === 'AVAILABLE') || tankers[0];
    setSelectedTankerId(availTanker ? String(availTanker.id) : '');
    setSelectedGroundTeamId(
      booking.assignedGroundTeamId ? String(booking.assignedGroundTeamId) : ''
    );
  };

  const confirmModalAction = async (e) => {
    e.preventDefault();
    if (!modalAction) return;
    const { type, booking } = modalAction;

    if ((type === 'REJECT' || type === 'CANCEL') && actionNote.trim().length < 5) {
      setFeedback({
        type: 'error',
        text: 'Please enter a reason of at least 5 characters.',
      });
      return;
    }

    if (type === 'ASSIGN' && !selectedTankerId) {
      setFeedback({ type: 'error', text: 'Please select an available tanker resource.' });
      return;
    }

    setSubmitting(true);
    setFeedback({ type: '', text: '' });
    try {
      const noteVal = actionNote.trim();
      if (type === 'APPROVE') {
        await tankerService.approveBooking(booking.id, noteVal ? { note: noteVal } : {});
      } else if (type === 'REJECT') {
        await tankerService.rejectBooking(booking.id, { reason: noteVal });
      } else if (type === 'ASSIGN') {
        await tankerService.assignBooking(booking.id, {
          tankerId: Number(selectedTankerId),
          ...(selectedGroundTeamId ? { groundTeamId: Number(selectedGroundTeamId) } : {}),
          ...(noteVal ? { note: noteVal } : {}),
        });
      } else if (type === 'DISPATCH') {
        await tankerService.dispatchBooking(booking.id, noteVal ? { note: noteVal } : {});
      } else if (type === 'CANCEL') {
        await tankerService.cancelBooking(booking.id, { reason: noteVal });
      }

      setModalAction(null);
      setFeedback({
        type: 'success',
        text: `${booking.bookingCode} updated successfully.`,
      });
      await loadTankerData();
      await refreshUnreadCount();
    } catch (err) {
      setFeedback({ type: 'error', text: getUserErrorMessage(err) });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DataStateView status={state.status} error={state.error} onRetry={loadTankerData}>
      <Card className="border-[#B7C8E1] bg-[#EAF1FF] p-4">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div className="flex items-start gap-2.5 text-xs text-[#0B1C30]">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#134074]" />
            <span>
              Live Tanker Booking &amp; Fleet Operations for <strong>{localityName}</strong>. Approvals, fleet allocations, and dispatches use atomic MySQL transactions. Delivery confirmation (`DELIVERED`) is executed exclusively by the assigned Ground Team member.
            </span>
          </div>
          <Button variant="outline" size="sm" onClick={loadTankerData} className="shrink-0">
            <RefreshCw className="h-3.5 w-3.5" />
            Sync Fleet
          </Button>
        </div>
      </Card>

      {feedback.text && (
        <Card
          className={`p-3.5 text-xs font-medium ${
            feedback.type === 'error'
              ? 'border-rose-200 bg-rose-50 text-rose-800'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800'
          }`}
        >
          {feedback.text}
        </Card>
      )}

      {/* KPIs */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total Bookings" value={totalRequests} subtitle="Locality requests" icon={ClipboardList} />
        <StatCard label="Pending Review" value={pendingRequests} subtitle="Awaiting decision" icon={Clock} />
        <StatCard label="Approved / Dispatched" value={approvedRequests} subtitle="Scheduled or en route" icon={Truck} />
        <StatCard label="Delivered" value={completedDeliveries} subtitle="Ground-team confirmed" icon={CheckCircle2} />
      </section>

      {/* Locality Fleet Overview */}
      <Card className="p-5">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="font-display text-sm font-bold text-[#0B1C30]">
              Locality Tanker Fleet ({tankers.length})
            </h2>
            <p className="text-xs text-[#0B1C30]/65">
              Fleet units registered in {localityName} (Fleet editing is Admin-only)
            </p>
          </div>
        </div>
        {tankers.length === 0 ? (
          <p className="text-xs text-[#0B1C30]/65">No tankers assigned to this locality yet.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {tankers.map((t) => (
              <div
                key={t.id}
                className="rounded-xl border border-[#B7C8E1] bg-[#F4F8FC] p-3.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-bold text-[#134074]">{t.tankerName}</span>
                  <StatusBadge status={t.availabilityStatus} />
                </div>
                <p className="mt-1.5 font-semibold text-[#0B1C30]">
                  {Number(t.capacity || 0).toLocaleString()} L • {t.tankerType}
                </p>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Filter Bar */}
      <Card className="p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="Search booking code, citizen, address, or tanker..."
            className="w-full sm:max-w-md"
          />

          <select
            aria-label="Filter bookings by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-xs font-medium text-[#0B1C30]"
          >
            <option value="ALL">All Booking Statuses</option>
            <option value="PENDING">Pending</option>
            <option value="APPROVED">Approved</option>
            <option value="DISPATCHED">Dispatched</option>
            <option value="DELIVERED">Delivered</option>
            <option value="REJECTED">Rejected</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </div>
      </Card>

      {/* Bookings Table */}
      <Card className="p-5">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#B7C8E1]/60 text-[11px] font-bold uppercase tracking-wider text-[#134074]">
                <th className="py-2.5 pr-4">Booking</th>
                <th className="py-2.5 pr-4">Citizen &amp; Location</th>
                <th className="py-2.5 pr-4">Qty &amp; Type</th>
                <th className="py-2.5 pr-4">Slot</th>
                <th className="py-2.5 pr-4">Allocated Tanker</th>
                <th className="py-2.5 pr-4">Status</th>
                <th className="py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#B7C8E1]/60">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-6 text-center text-xs text-[#0B1C30]/60">
                    No tanker bookings match your filter.
                  </td>
                </tr>
              ) : (
                filtered.map((b) => (
                  <tr key={b.id} className="hover:bg-[#EAF1FF]">
                    <td className="py-3 pr-4 font-mono font-bold text-[#134074]">
                      <Link href={`/locality-head/tankers/${b.id}`} className="underline">
                        {b.bookingCode}
                      </Link>
                    </td>
                    <td className="py-3 pr-4">
                      <span className="block font-semibold text-[#0B1C30]">
                        {b.citizenName}
                      </span>
                      <span className="text-[11px] text-[#0B1C30]/65">{b.location}</span>
                    </td>
                    <td className="py-3 pr-4">
                      <span className="font-semibold text-[#0B1C30]">
                        {b.requestedQuantity.toLocaleString()} L
                      </span>
                      <span className="block text-[11px] text-[#0B1C30]/65">
                        {b.tankerType || 'POTABLE'}
                      </span>
                    </td>
                    <td className="py-3 pr-4 text-[#0B1C30]/75">
                      {b.bookingDate} {b.requestedTimeFormatted}
                    </td>
                    <td className="py-3 pr-4 font-medium text-[#0B1C30]">
                      {b.assignedTanker}
                    </td>
                    <td className="py-3 pr-4">
                      <StatusBadge status={b.status} />
                    </td>
                    <td className="py-3 text-right">
                      <div className="flex justify-end gap-1.5">
                        {b.status === 'PENDING' && (
                          <>
                            <Button
                              size="sm"
                              variant="primary"
                              onClick={() => openActionModal('APPROVE', b)}
                            >
                              Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => openActionModal('REJECT', b)}
                            >
                              <XCircle className="h-3.5 w-3.5" />
                            </Button>
                          </>
                        )}
                        {b.status === 'APPROVED' && !b.allocatedTankerId && (
                          <Button
                            size="sm"
                            variant="primary"
                            onClick={() => openActionModal('ASSIGN', b)}
                          >
                            Assign Tanker
                          </Button>
                        )}
                        {b.status === 'APPROVED' && b.allocatedTankerId && (
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => openActionModal('DISPATCH', b)}
                          >
                            Dispatch
                          </Button>
                        )}
                        <Link href={`/locality-head/tankers/${b.id}`}>
                          <Button size="sm" variant="ghost">
                            Details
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

      {/* Action Modal */}
      <Modal
        isOpen={Boolean(modalAction)}
        onClose={() => setModalAction(null)}
        title={
          modalAction
            ? `${modalAction.type} — ${modalAction.booking.bookingCode}`
            : ''
        }
        subtitle={
          modalAction
            ? `${modalAction.booking.citizenName} • ${modalAction.booking.requestedQuantity.toLocaleString()} L`
            : ''
        }
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setModalAction(null)}>
              Close
            </Button>
            <Button
              type="submit"
              form="lh-tanker-modal-form"
              variant="primary"
              size="sm"
              disabled={submitting}
            >
              {submitting ? 'Processing...' : 'Confirm Action'}
            </Button>
          </div>
        }
      >
        {modalAction && (
          <form id="lh-tanker-modal-form" onSubmit={confirmModalAction} className="space-y-3 text-xs">
            {modalAction.type === 'ASSIGN' && (
              <>
                <div>
                  <label className="mb-1 block font-semibold text-[#0B1C30]">
                    Select Available Tanker Resource
                  </label>
                  <select
                    required
                    value={selectedTankerId}
                    onChange={(e) => setSelectedTankerId(e.target.value)}
                    className="w-full rounded-xl border border-[#B7C8E1] px-3 py-2 text-xs text-[#0B1C30]"
                  >
                    <option value="">Choose tanker...</option>
                    {tankers
                      .filter((t) => t.availabilityStatus === 'AVAILABLE')
                      .map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.tankerName} ({Number(t.capacity).toLocaleString()} L • {t.tankerType})
                        </option>
                      ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block font-semibold text-[#0B1C30]">
                    Assign Ground Team Officer (Optional)
                  </label>
                  <select
                    value={selectedGroundTeamId}
                    onChange={(e) => setSelectedGroundTeamId(e.target.value)}
                    className="w-full rounded-xl border border-[#B7C8E1] px-3 py-2 text-xs text-[#0B1C30]"
                  >
                    <option value="">No Ground Team driver assigned yet</option>
                    {officers.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.name} ({o.phone || o.email})
                      </option>
                    ))}
                  </select>
                </div>
              </>
            )}

            <div>
              <label className="mb-1 block font-semibold text-[#0B1C30]">
                {modalAction.type === 'REJECT' || modalAction.type === 'CANCEL'
                  ? 'Reason (Required, min 5 characters)'
                  : 'Operational Note (Optional)'}
              </label>
              <textarea
                rows={3}
                value={actionNote}
                onChange={(e) => setActionNote(e.target.value)}
                placeholder="Add booking note or reason..."
                className="w-full rounded-xl border border-[#B7C8E1] px-3 py-2 text-xs text-[#0B1C30]"
              />
            </div>
          </form>
        )}
      </Modal>
    </DataStateView>
  );
}

export default function LocalityHeadTankersPage() {
  const { localityName } = useLocalityHeadAuth();

  return (
    <LocalityHeadShell
      activeItemId="tankers"
      title="Tanker Management"
      breadcrumbs={[{ label: 'Tanker Management' }]}
      headerRightSlot={<Badge variant="mint">{localityName}</Badge>}
    >
      <TankerManagementContent />
    </LocalityHeadShell>
  );
}
