'use client';

import { use, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  CalendarClock,
  MapPin,
  RefreshCw,
  ShieldAlert,
  Truck,
} from 'lucide-react';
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
  normalizeLocalityBooking,
} from '../../../../../features/locality-head/localityHeadFormatters.js';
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

function TankerDetailContent({ bookingId }) {
  const { localityId, refreshUnreadCount } = useLocalityHeadAuth();
  const [state, setState] = useState(() =>
    createInitialDataState({ source: DATA_SOURCE.LIVE_API })
  );
  const [tankers, setTankers] = useState([]);
  const [officers, setOfficers] = useState([]);
  const [selectedTankerId, setSelectedTankerId] = useState('');
  const [selectedOfficerId, setSelectedOfficerId] = useState('');
  const [noteInput, setNoteInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const loadBooking = useCallback(async () => {
    setState((prev) => (prev.data ? prev : toLoadingState(prev)));
    try {
      const [detailRes, historyRes, tankersRes, membersRes] = await Promise.all([
        tankerService.getBookingById(bookingId),
        tankerService.getBookingHistory(bookingId).catch(() => ({ data: { history: [] } })),
        tankerService.listTankers().catch(() => ({ data: { tankers: [] } })),
        localityId
          ? userService.getLocalityMembers(localityId).catch(() => ({ data: { users: [] } }))
          : Promise.resolve({ data: { users: [] } }),
      ]);

      const normalized = normalizeLocalityBooking(detailRes?.data?.booking);
      const history = historyRes?.data?.history || [];
      const availableTankers = (tankersRes?.data?.tankers || []).filter(
        (t) => t.availabilityStatus === 'AVAILABLE'
      );
      const gtOfficers = (membersRes?.data?.users || []).filter(
        (m) => m.role === 'GROUND_TEAM' && m.isActive !== false
      );

      setTankers(availableTankers);
      setOfficers(gtOfficers);
      if (availableTankers[0]) setSelectedTankerId(String(availableTankers[0].id));
      if (normalized?.assignedGroundTeamId) {
        setSelectedOfficerId(String(normalized.assignedGroundTeamId));
      }

      setState({
        status: normalized ? DATA_STATUS.SUCCESS : DATA_STATUS.EMPTY,
        source: DATA_SOURCE.LIVE_API,
        error: null,
        data: normalized ? { ...normalized, history } : null,
        lastUpdatedAt: new Date().toISOString(),
      });
    } catch (err) {
      setState((prev) => toErrorState(err, prev));
    }
  }, [bookingId, localityId]);

  useEffect(() => {
    loadBooking();
  }, [loadBooking]);

  const booking = state.data;

  const runAction = async (kind) => {
    if (!booking) return;
    if ((kind === 'REJECT' || kind === 'CANCEL') && noteInput.trim().length < 5) {
      setFeedback({ type: 'error', text: 'Please enter a reason (min 5 characters).' });
      return;
    }

    setSubmitting(true);
    setFeedback({ type: '', text: '' });
    try {
      const n = noteInput.trim();
      if (kind === 'APPROVE') {
        await tankerService.approveBooking(booking.id, n ? { note: n } : {});
      } else if (kind === 'REJECT') {
        await tankerService.rejectBooking(booking.id, { reason: n });
      } else if (kind === 'ASSIGN') {
        await tankerService.assignBooking(booking.id, {
          tankerId: Number(selectedTankerId),
          ...(selectedOfficerId ? { groundTeamId: Number(selectedOfficerId) } : {}),
          ...(n ? { note: n } : {}),
        });
      } else if (kind === 'DISPATCH') {
        await tankerService.dispatchBooking(booking.id, n ? { note: n } : {});
      } else if (kind === 'CANCEL') {
        await tankerService.cancelBooking(booking.id, { reason: n });
      }

      setNoteInput('');
      setFeedback({ type: 'success', text: `Booking ${booking.bookingCode} updated.` });
      await loadBooking();
      await refreshUnreadCount();
    } catch (err) {
      setFeedback({ type: 'error', text: getUserErrorMessage(err) });
    } finally {
      setSubmitting(false);
    }
  };

  if (state.status === DATA_STATUS.ERROR || state.status === DATA_STATUS.UNAUTHORIZED) {
    return (
      <Card className="p-8 text-center">
        <ShieldAlert className="mx-auto h-8 w-8 text-amber-600" />
        <h2 className="mt-3 text-base font-bold text-[#0B1C30]">
          Unable to open Booking #{bookingId}
        </h2>
        <p className="mt-1 text-xs text-[#0B1C30]/70">
          {state.error?.message || 'Booking not found or belongs to another locality.'}
        </p>
        <div className="mt-4">
          <Link href="/locality-head/tankers">
            <Button variant="primary" size="sm">
              Back to Tankers
            </Button>
          </Link>
        </div>
      </Card>
    );
  }

  const hasCoords =
    booking?.latitude != null &&
    booking?.longitude != null &&
    Number.isFinite(Number(booking.latitude)) &&
    Number.isFinite(Number(booking.longitude));

  return (
    <DataStateView
      status={state.status}
      error={state.error}
      onRetry={loadBooking}
      emptyTitle={`Booking #${bookingId} not found`}
    >
      {booking && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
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

            <Card className="p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-mono text-xs font-bold text-[#134074]">
                    {booking.bookingCode} • {booking.citizenName}
                  </span>
                  <h2 className="mt-1 text-lg font-bold text-[#0B1C30]">
                    {booking.requestedQuantity.toLocaleString()} L • {booking.assignedTankerType}
                  </h2>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={booking.status} />
                  <Button variant="outline" size="sm" onClick={loadBooking}>
                    <RefreshCw className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>

              <div className="mt-4 grid gap-3 rounded-xl border border-[#B7C8E1] bg-[#EAF1FF] p-4 text-xs sm:grid-cols-2">
                <div className="flex items-start gap-2">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#134074]" />
                  <div>
                    <p className="font-semibold">Delivery Address</p>
                    <p className="text-[#0B1C30]/80">{booking.location}</p>
                    <p className="text-[11px] text-[#0B1C30]/60">{booking.localityName}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-[#134074]" />
                  <div>
                    <p className="font-semibold">Requested Slot</p>
                    <p className="text-[#0B1C30]/80">
                      {booking.bookingDate} at {booking.requestedTimeFormatted}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-4 text-xs">
                <p className="font-semibold text-[#0B1C30]">Reason</p>
                <p className="mt-1 text-[#0B1C30]/80">{booking.reason}</p>
              </div>
            </Card>

            {hasCoords && (
              <MapCard
                title="Delivery Pin"
                subtitle={booking.location}
                center={[Number(booking.latitude), Number(booking.longitude)]}
                zoom={15}
                height={240}
                markers={[
                  {
                    id: booking.id,
                    title: `${booking.bookingCode} • ${booking.citizenName}`,
                    subtitle: booking.location,
                    latitude: Number(booking.latitude),
                    longitude: Number(booking.longitude),
                    severity: booking.status === 'PENDING' ? 'HIGH' : 'MEDIUM',
                  },
                ]}
              />
            )}

            <Card className="p-6">
              <h3 className="font-display text-base font-bold text-[#0B1C30]">
                Booking Status Timeline
              </h3>
              {(booking.history || []).length === 0 ? (
                <p className="mt-3 text-xs text-[#0B1C30]/65">No history entries yet.</p>
              ) : (
                <ol className="mt-4 space-y-4 border-l-2 border-[#B7C8E1] pl-4">
                  {booking.history.map((step, idx) => (
                    <li key={step.id || `${step.newStatus}-${idx}`} className="relative">
                      <span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full border-2 border-white bg-[#0B2545]" />
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge status={step.newStatus} />
                        <span className="text-[11px] text-[#0B1C30]/60">
                          {formatDateTime(step.createdAt)}
                        </span>
                      </div>
                      {step.note && (
                        <p className="mt-1 text-xs text-[#0B1C30]/85">{step.note}</p>
                      )}
                    </li>
                  ))}
                </ol>
              )}
            </Card>
          </div>

          <Card className="h-fit space-y-4 p-6 lg:col-span-5">
            <div className="flex items-center gap-2">
              <Truck className="h-5 w-5 text-[#134074]" />
              <h3 className="font-display text-base font-bold text-[#0B1C30]">
                Allocation &amp; Workflow Actions
              </h3>
            </div>

            <div className="rounded-xl border border-[#B7C8E1] bg-[#F4F8FC] p-3 text-xs">
              <p>
                <strong>Allocated Tanker:</strong> {booking.assignedTanker}
              </p>
              <p className="mt-1">
                <strong>Assigned Crew:</strong> {booking.assignedOfficerName || 'Not assigned'}
              </p>
            </div>

            {booking.status === 'APPROVED' && !booking.allocatedTankerId && (
              <div className="space-y-2.5">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0B1C30]">
                    Select Available Tanker
                  </label>
                  <select
                    value={selectedTankerId}
                    onChange={(e) => setSelectedTankerId(e.target.value)}
                    className="w-full rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-xs"
                  >
                    <option value="">Choose available tanker...</option>
                    {tankers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.tankerName} ({Number(t.capacity).toLocaleString()} L)
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0B1C30]">
                    Ground Team Crew (Optional)
                  </label>
                  <select
                    value={selectedOfficerId}
                    onChange={(e) => setSelectedOfficerId(e.target.value)}
                    className="w-full rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-xs"
                  >
                    <option value="">None selected</option>
                    {officers.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {(booking.status === 'PENDING' || booking.status === 'APPROVED') && (
              <textarea
                rows={2}
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                placeholder="Note or mandatory rejection/cancellation reason (min 5 chars)..."
                className="w-full rounded-xl border border-[#B7C8E1] px-3 py-2 text-xs"
              />
            )}

            <div className="flex flex-wrap gap-2">
              {booking.status === 'PENDING' && (
                <>
                  <Button
                    size="sm"
                    variant="primary"
                    disabled={submitting}
                    onClick={() => runAction('APPROVE')}
                  >
                    Approve Booking
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={submitting}
                    onClick={() => runAction('REJECT')}
                  >
                    Reject
                  </Button>
                </>
              )}
              {booking.status === 'APPROVED' && !booking.allocatedTankerId && (
                <Button
                  size="sm"
                  variant="primary"
                  disabled={!selectedTankerId || submitting}
                  onClick={() => runAction('ASSIGN')}
                >
                  Allocate Tanker
                </Button>
              )}
              {booking.status === 'APPROVED' && booking.allocatedTankerId && (
                <Button
                  size="sm"
                  variant="primary"
                  disabled={submitting}
                  onClick={() => runAction('DISPATCH')}
                >
                  Dispatch Tanker
                </Button>
              )}
              {(booking.status === 'PENDING' || booking.status === 'APPROVED') && (
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={submitting}
                  onClick={() => runAction('CANCEL')}
                >
                  Cancel Booking
                </Button>
              )}
            </div>
          </Card>
        </div>
      )}
    </DataStateView>
  );
}

export default function LocalityHeadTankerDetailPage({ params }) {
  const { id } = use(params);

  return (
    <LocalityHeadShell
      activeItemId="tankers"
      title={`Booking #${id}`}
      breadcrumbs={[
        { label: 'Tanker Management', href: '/locality-head/tankers' },
        { label: `#${id}` },
      ]}
      headerRightSlot={
        <Link href="/locality-head/tankers">
          <Button variant="secondary" size="sm">
            <ArrowLeft className="h-4 w-4" />
            All Bookings
          </Button>
        </Link>
      }
    >
      <TankerDetailContent bookingId={id} />
    </LocalityHeadShell>
  );
}
