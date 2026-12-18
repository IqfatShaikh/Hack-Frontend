'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Droplets,
  Info,
  MapPin,
  Truck,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  DataStateView,
  Modal,
  StatusBadge,
} from '../../../components/ui/index.js';
import { useCitizenAuth } from '../../../features/citizen/CitizenAuthContext.jsx';
import { formatDateShort, formatTimeValue } from '../../../features/citizen/citizenFormatters.js';
import { CitizenShell } from '../../../features/citizen/CitizenShell.jsx';
import { tankerService } from '../../../features/tankers/tankerService.js';
import { getUserErrorMessage } from '../../../lib/apiError.js';
import {
  createInitialDataState,
  DATA_SOURCE,
  DATA_STATUS,
  toErrorState,
  toLoadingState,
  toSuccessState,
} from '../../../lib/dataState.js';

const LOCATION_PRESETS = [
  {
    label: '100 Feet Road, Indiranagar Zone 4',
    address: '82, 100 Feet Road, Indiranagar Zone 4',
    lat: 12.9768,
    lng: 77.6419,
  },
  {
    label: 'CMH Road Community Point',
    address: 'CMH Road, Indiranagar Zone 4',
    lat: 12.9799,
    lng: 77.6382,
  },
];

function CitizenTankerBookingContent() {
  const { isAuthenticated, user } = useCitizenAuth();
  const [state, setState] = useState(() =>
    createInitialDataState({ data: { availableTankers: [], bookings: [] }, source: DATA_SOURCE.LIVE_API })
  );
  const [tankerType, setTankerType] = useState('POTABLE');
  const [quantity, setQuantity] = useState('5000');
  const [deliveryAddress, setDeliveryAddress] = useState(LOCATION_PRESETS[0].address);
  const [coords, setCoords] = useState({
    lat: LOCATION_PRESETS[0].lat,
    lng: LOCATION_PRESETS[0].lng,
  });
  const [requestedDate, setRequestedDate] = useState(() => {
    const tomorrow = new Date(Date.now() + 86400000);
    return tomorrow.toISOString().slice(0, 10);
  });
  const [requestedTime, setRequestedTime] = useState('10:00');
  const [reason, setReason] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [createdBooking, setCreatedBooking] = useState(null);

  const loadTankerData = useCallback(async () => {
    if (!isAuthenticated) return;
    setState((prev) => toLoadingState(prev));
    try {
      const [availRes, bookingsRes] = await Promise.all([
        tankerService.checkAvailability(user?.localityId ? { localityId: user.localityId } : {}),
        tankerService.listBookings(),
      ]);
      setState(
        toSuccessState(
          {
            availableTankers: availRes?.data?.tankers || [],
            bookings: bookingsRes?.data?.bookings || [],
          },
          { source: DATA_SOURCE.LIVE_API }
        )
      );
    } catch (err) {
      setState((prev) => toErrorState(err, prev));
    }
  }, [isAuthenticated, user?.localityId]);

  useEffect(() => {
    loadTankerData();
  }, [loadTankerData]);

  const availableTankers = state.data?.availableTankers || [];
  const bookings = state.data?.bookings || [];
  const maxAvailableCapacity =
    availableTankers.length > 0
      ? Math.max(...availableTankers.map((t) => Number(t.capacity || 0)))
      : null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setFormError('');

    const numericQty = Number(quantity);
    if (!deliveryAddress.trim() || deliveryAddress.trim().length < 5) {
      setFormError('Delivery address must be at least 5 characters.');
      return;
    }
    if (!Number.isFinite(numericQty) || numericQty <= 0) {
      setFormError('Requested water quantity must be greater than 0 litres.');
      return;
    }
    if (maxAvailableCapacity !== null && numericQty > maxAvailableCapacity) {
      setFormError(
        `Requested quantity exceeds largest available tanker capacity (${maxAvailableCapacity.toLocaleString()} L).`
      );
      return;
    }
    if (!requestedDate || !requestedTime) {
      setFormError('Please specify both requested delivery date and time.');
      return;
    }
    if (!reason.trim() || reason.trim().length < 5) {
      setFormError('Please enter a brief booking reason (at least 5 characters).');
      return;
    }

    setSubmitting(true);
    try {
      const res = await tankerService.createBooking({
        ...(user?.localityId ? { localityId: user.localityId } : {}),
        tankerType,
        quantity: numericQty,
        deliveryAddress: deliveryAddress.trim(),
        latitude: Number(coords.lat),
        longitude: Number(coords.lng),
        requestedDate,
        requestedTime,
        reason: reason.trim(),
      });
      const booking = res?.data?.booking;
      setCreatedBooking(booking);
      setConfirmOpen(true);
      setReason('');
      await loadTankerData();
    } catch (err) {
      setFormError(getUserErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const viewStatus =
    state.status === DATA_STATUS.IDLE
      ? DATA_STATUS.LOADING
      : state.status === DATA_STATUS.EMPTY
        ? DATA_STATUS.SUCCESS
        : state.status;

  return (
    <DataStateView
      status={viewStatus}
      error={state.error}
      loadingVariant="card"
      onRetry={loadTankerData}
    >
      {/* Available Tanker Cards */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-[#0B1C30]">
              Available Tanker Fleet — {user?.locality?.name || 'Your Locality'}
            </h2>
            <p className="text-xs text-[#0B1C30]/65">
              Live availability from MySQL fleet records
            </p>
          </div>
          <Badge variant="mint">{availableTankers.length} Available Now</Badge>
        </div>

        {availableTankers.length === 0 ? (
          <Card className="border-dashed border-[#B7C8E1] bg-[#F4F8FC] p-5 text-xs text-[#38485D]">
            No tankers are currently marked AVAILABLE in your locality. You can still submit a
            booking request to queue for the next available allocation.
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-3">
            {availableTankers.map((tanker) => (
              <Card key={tanker.id} className="p-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-xs font-bold text-[#134074]">
                      {tanker.tankerName}
                    </span>
                    <h3 className="mt-1 text-base font-bold text-[#0B1C30]">
                      {Number(tanker.capacity).toLocaleString()} L Capacity
                    </h3>
                  </div>
                  <StatusBadge status={tanker.availabilityStatus} />
                </div>

                <div className="mt-3 space-y-1.5 text-xs text-[#0B1C30]/80">
                  <div className="flex items-center justify-between">
                    <span>Type</span>
                    <Badge variant="teal">{tanker.tankerType}</Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Locality</span>
                    <span className="font-medium">{tanker.locality?.name || 'Assigned Zone'}</span>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Booking Request Form */}
        <Card className="p-6 lg:col-span-5">
          <div className="mb-4 flex items-center gap-2">
            <Truck className="h-5 w-5 text-[#134074]" />
            <div>
              <h2 className="text-base font-bold text-[#0B1C30]">Request Water Tanker</h2>
              <p className="text-xs text-[#0B1C30]/65">
                Submits a live booking request to Locality Head review
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {formError && (
              <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#0B1C30]">
                  Tanker Type
                </label>
                <select
                  value={tankerType}
                  onChange={(e) => setTankerType(e.target.value)}
                  className="w-full rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-xs font-medium text-[#0B1C30]"
                >
                  <option value="POTABLE">Potable Drinking Water</option>
                  <option value="NON_POTABLE">Non-Potable Utility</option>
                  <option value="EMERGENCY">Emergency Relief</option>
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#0B1C30]">
                  Quantity (Litres)
                </label>
                <input
                  type="number"
                  min="500"
                  step="500"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="w-full rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-xs text-[#0B1C30]"
                />
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="text-xs font-semibold text-[#0B1C30]">
                  Delivery Address *
                </label>
                <span className="font-mono text-[11px] text-[#134074]">
                  {coords.lat}, {coords.lng}
                </span>
              </div>
              <div className="mb-2 flex flex-wrap gap-1.5">
                {LOCATION_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setDeliveryAddress(preset.address);
                      setCoords({ lat: preset.lat, lng: preset.lng });
                    }}
                    className="rounded-lg border border-[#B7C8E1] bg-[#EAF1FF] px-2.5 py-1 text-[11px] font-medium text-[#134074]"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={deliveryAddress}
                onChange={(e) => setDeliveryAddress(e.target.value)}
                className="w-full rounded-xl border border-[#B7C8E1] bg-white px-3.5 py-2.5 text-xs text-[#0B1C30]"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#0B1C30]">
                  Requested Date
                </label>
                <input
                  type="date"
                  value={requestedDate}
                  onChange={(e) => setRequestedDate(e.target.value)}
                  className="w-full rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-xs text-[#0B1C30]"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#0B1C30]">
                  Requested Time
                </label>
                <input
                  type="time"
                  value={requestedTime}
                  onChange={(e) => setRequestedTime(e.target.value)}
                  className="w-full rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-xs text-[#0B1C30]"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#0B1C30]">
                Reason for Request *
              </label>
              <textarea
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Describe pipeline interruption, maintenance outage, or household urgency..."
                className="w-full rounded-xl border border-[#B7C8E1] bg-white px-3.5 py-2 text-xs text-[#0B1C30]"
              />
            </div>

            <div className="flex items-start gap-2 rounded-xl border border-[#B7C8E1] bg-[#EAF1FF] p-3 text-[11px] text-[#0B1C30]/80">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#134074]" />
              <span>
                Status milestones (PENDING, APPROVED, DISPATCHED, DELIVERED) are updated by staff; live vehicle GPS telemetry is not provided.
              </span>
            </div>

            <Button type="submit" variant="primary" className="w-full" disabled={submitting}>
              <Droplets className="h-4 w-4" />
              {submitting ? 'Submitting Booking...' : 'Submit Booking Request'}
            </Button>
          </form>
        </Card>

        {/* Booking History */}
        <Card className="p-6 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[#0B1C30]">My Tanker Booking History</h2>
              <p className="text-xs text-[#0B1C30]/65">
                Live bookings belonging to your citizen account
              </p>
            </div>
            <Badge variant="ink">{bookings.length} Records</Badge>
          </div>

          {bookings.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#B7C8E1] bg-[#F4F8FC] p-6 text-center text-xs text-[#38485D]">
              You have not placed any water tanker bookings yet.
            </div>
          ) : (
            <div className="space-y-3">
              {bookings.map((booking) => (
                <div
                  key={booking.id}
                  className="rounded-xl border border-[#B7C8E1] bg-white p-4 transition hover:border-[#B7C8E1] hover:bg-[#EAF1FF]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[#134074]">
                        {booking.bookingReference}
                      </span>
                      <Badge variant="mint">
                        {Number(booking.quantity).toLocaleString()} L
                      </Badge>
                    </div>
                    <StatusBadge status={booking.status} />
                  </div>

                  <div className="mt-2 grid gap-2 text-xs text-[#0B1C30]/75 sm:grid-cols-2">
                    <p className="flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-[#134074]" />
                      <span className="truncate">{booking.deliveryAddress}</span>
                    </p>
                    <p className="flex items-center gap-1.5">
                      <CalendarClock className="h-3.5 w-3.5 text-[#134074]" />
                      {formatDateShort(booking.requestedDate)} at {formatTimeValue(booking.requestedTime)}
                    </p>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#B7C8E1]/60 pt-2.5 text-xs">
                    <span className="text-[#0B1C30]/65">
                      Tanker: {booking.allocatedTanker?.tankerName || 'Pending allocation'}
                    </span>
                    <Link href={`/citizen/tanker-booking/${booking.id}`}>
                      <Button variant="secondary" size="sm">
                        View Booking Details
                      </Button>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <Modal
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Tanker Booking Submitted"
        subtitle="Saved in AQUANEX MySQL database"
        footer={
          <div className="flex flex-wrap justify-end gap-2">
            {createdBooking && (
              <Link href={`/citizen/tanker-booking/${createdBooking.id}`}>
                <Button variant="secondary" size="sm">
                  View Booking #{createdBooking.id}
                </Button>
              </Link>
            )}
            <Button variant="primary" size="sm" onClick={() => setConfirmOpen(false)}>
              Done
            </Button>
          </div>
        }
      >
        {createdBooking && (
          <div className="space-y-3 text-xs text-[#0B1C30]">
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-emerald-800">
              <CheckCircle2 className="h-5 w-5 shrink-0" />
              <span>
                Booking <strong>{createdBooking.bookingReference}</strong> recorded with{' '}
                <strong>{createdBooking.status}</strong> status.
              </span>
            </div>
            <p><strong>Quantity:</strong> {Number(createdBooking.quantity).toLocaleString()} L</p>
            <p><strong>Delivery Address:</strong> {createdBooking.deliveryAddress}</p>
            <p>
              <strong>Requested Window:</strong>{' '}
              {formatDateShort(createdBooking.requestedDate)} at{' '}
              {formatTimeValue(createdBooking.requestedTime)}
            </p>
          </div>
        )}
      </Modal>
    </DataStateView>
  );
}

export default function CitizenTankerBookingPage() {
  return (
    <CitizenShell
      activeItemId="tanker-booking"
      title="Water Tanker Booking"
      breadcrumbs={[{ label: 'Tanker Booking' }]}
      headerRightSlot={<Badge variant="mint">Live Fleet &amp; Bookings</Badge>}
    >
      <CitizenTankerBookingContent />
    </CitizenShell>
  );
}
