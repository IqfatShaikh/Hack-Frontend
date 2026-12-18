'use client';

import { use, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  CalendarClock,
  Info,
  MapPin,
  Truck,
  UserCheck,
  XCircle,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  DataStateView,
  StatusBadge,
} from '../../../../components/ui/index.js';
import { useCitizenAuth } from '../../../../features/citizen/CitizenAuthContext.jsx';
import {
  formatDateShort,
  formatDateTime,
  formatTimeValue,
} from '../../../../features/citizen/citizenFormatters.js';
import { CitizenShell } from '../../../../features/citizen/CitizenShell.jsx';
import { tankerService } from '../../../../features/tankers/tankerService.js';
import { getUserErrorMessage } from '../../../../lib/apiError.js';
import {
  createInitialDataState,
  DATA_SOURCE,
  DATA_STATUS,
  toErrorState,
  toLoadingState,
  toSuccessState,
} from '../../../../lib/dataState.js';

function CitizenTankerBookingDetailContent({ bookingId }) {
  const { isAuthenticated } = useCitizenAuth();
  const [state, setState] = useState(() =>
    createInitialDataState({ source: DATA_SOURCE.LIVE_API })
  );
  const [cancelReason, setCancelReason] = useState('');
  const [cancelError, setCancelError] = useState('');
  const [cancelling, setCancelling] = useState(false);

  const loadBooking = useCallback(async () => {
    if (!isAuthenticated || !Number.isInteger(bookingId) || bookingId <= 0) return;
    setState((prev) => toLoadingState(prev));
    try {
      const res = await tankerService.getBookingById(bookingId);
      setState(toSuccessState(res?.data?.booking || null, { source: DATA_SOURCE.LIVE_API }));
    } catch (err) {
      setState((prev) => toErrorState(err, prev));
    }
  }, [bookingId, isAuthenticated]);

  useEffect(() => {
    loadBooking();
  }, [loadBooking]);

  const handleCancelBooking = async (e) => {
    e.preventDefault();
    if (cancelling) return;
    if (!cancelReason.trim() || cancelReason.trim().length < 5) {
      setCancelError('Provide a cancellation reason (minimum 5 characters).');
      return;
    }
    setCancelError('');
    setCancelling(true);
    try {
      await tankerService.cancelBooking(bookingId, { reason: cancelReason.trim() });
      setCancelReason('');
      await loadBooking();
    } catch (err) {
      setCancelError(getUserErrorMessage(err));
    } finally {
      setCancelling(false);
    }
  };

  const booking = state.data;
  const canCancel = booking && ['PENDING', 'APPROVED', 'DISPATCHED'].includes(booking.status);

  return (
    <DataStateView
      status={state.status === DATA_STATUS.IDLE ? DATA_STATUS.LOADING : state.status}
      error={state.error}
      loadingVariant="card"
      emptyTitle={`Tanker booking #${bookingId} not found`}
      emptyDescription="The booking does not exist or is outside your citizen account scope."
      onRetry={loadBooking}
    >
      {booking && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <Card className="p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-mono text-xs font-bold text-[#134074]">
                    {booking.bookingReference}
                  </span>
                  <h2 className="mt-1 text-lg font-bold text-[#0B1C30]">
                    {Number(booking.quantity).toLocaleString()} L •{' '}
                    {booking.allocatedTanker?.tankerType || 'Water Tanker'}
                  </h2>
                </div>
                <StatusBadge status={booking.status} />
              </div>

              <div className="mt-4 grid gap-3 rounded-xl border border-[#B7C8E1] bg-[#EAF1FF] p-4 text-xs text-[#0B1C30] sm:grid-cols-2">
                <div className="flex items-start gap-2">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#134074]" />
                  <div>
                    <p className="font-semibold">Delivery Address</p>
                    <p className="text-[#0B1C30]/75">{booking.deliveryAddress}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-[#134074]" />
                  <div>
                    <p className="font-semibold">Requested Window</p>
                    <p className="text-[#0B1C30]/75">
                      {formatDateShort(booking.requestedDate)} at{' '}
                      {formatTimeValue(booking.requestedTime)}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-4">
                <p className="text-xs font-semibold text-[#0B1C30]">Citizen Reason</p>
                <p className="mt-1 text-xs text-[#0B1C30]/75">{booking.reason}</p>
              </div>
            </Card>

            <Card className="p-6">
              <h3 className="text-sm font-bold text-[#0B1C30]">Status Milestone History</h3>
              <p className="mt-0.5 text-xs text-[#0B1C30]/65">
                Recorded workflow transitions (status milestones only, no live GPS telemetry)
              </p>

              {Array.isArray(booking.statusHistory) && booking.statusHistory.length > 0 ? (
                <ol className="mt-4 space-y-4 border-l-2 border-[#B7C8E1] pl-4">
                  {booking.statusHistory.map((step) => (
                    <li key={step.id} className="relative">
                      <span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full border-2 border-white bg-[#0B2545]" />
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge status={step.newStatus} />
                        <span className="text-[11px] font-medium text-[#0B1C30]/60">
                          {formatDateTime(step.createdAt)}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#0B1C30]/80">
                        {step.note || `Updated to ${step.newStatus}`}
                      </p>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="mt-3 text-xs text-[#38485D]">No milestone history recorded yet.</p>
              )}
            </Card>
          </div>

          <div className="space-y-6 lg:col-span-5">
            <Card className="p-6">
              <h3 className="text-sm font-bold text-[#0B1C30]">Allocation Summary</h3>
              <div className="mt-4 space-y-3 text-xs">
                <div className="flex items-center justify-between rounded-xl border border-[#B7C8E1] p-3">
                  <span className="flex items-center gap-2 text-[#0B1C30]/75">
                    <Truck className="h-4 w-4 text-[#134074]" />
                    Allocated Tanker
                  </span>
                  <Badge variant="mint">
                    {booking.allocatedTanker?.tankerName || 'Pending Allocation'}
                  </Badge>
                </div>

                <div className="flex items-center justify-between rounded-xl border border-[#B7C8E1] p-3">
                  <span className="flex items-center gap-2 text-[#0B1C30]/75">
                    <UserCheck className="h-4 w-4 text-[#134074]" />
                    Assigned Ground Team
                  </span>
                  <span className="font-semibold text-[#0B1C30]">
                    {booking.assignedGroundTeam?.name || 'Pending Assignment'}
                  </span>
                </div>
              </div>

              <div className="mt-4 flex items-start gap-2 rounded-xl bg-[#EAF1FF] p-3 text-[11px] text-[#0B1C30]/80">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#134074]" />
                <span>
                  Tanker arrival is communicated through status updates (`APPROVED`, `DISPATCHED`, `DELIVERED`) rather than live map GPS coordinates.
                </span>
              </div>
            </Card>

            {canCancel && (
              <Card className="p-6">
                <h3 className="text-sm font-bold text-[#0B1C30]">Cancel Booking</h3>
                <form onSubmit={handleCancelBooking} className="mt-3 space-y-3">
                  {cancelError && (
                    <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                      {cancelError}
                    </div>
                  )}
                  <input
                    type="text"
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    placeholder="Reason for cancellation (min 5 chars)..."
                    className="w-full rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-xs text-[#0B1C30]"
                  />
                  <Button type="submit" variant="outline" size="sm" disabled={cancelling}>
                    <XCircle className="h-4 w-4" />
                    {cancelling ? 'Cancelling...' : 'Cancel Booking'}
                  </Button>
                </form>
              </Card>
            )}
          </div>
        </div>
      )}
    </DataStateView>
  );
}

export default function CitizenTankerBookingDetailPage({ params }) {
  const { id } = use(params);
  const bookingId = Number(id);

  return (
    <CitizenShell
      activeItemId="tanker-booking"
      title={`Booking #${id}`}
      breadcrumbs={[
        { label: 'Tanker Booking', href: '/citizen/tanker-booking' },
        { label: `#${id}` },
      ]}
      headerRightSlot={
        <Link href="/citizen/tanker-booking">
          <Button variant="secondary" size="sm">
            <ArrowLeft className="h-4 w-4" />
            Back to Bookings
          </Button>
        </Link>
      }
    >
      <CitizenTankerBookingDetailContent bookingId={bookingId} />
    </CitizenShell>
  );
}
