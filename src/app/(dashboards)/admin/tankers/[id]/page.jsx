'use client';

import { use, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Info } from 'lucide-react';
import { Badge, Button, Card, DataStateView, StatusBadge } from '../../../../../components/ui/index.js';
import { AdminShell } from '../../../../../features/admin/AdminShell.jsx';
import { useAdminAuth } from '../../../../../features/admin/AdminAuthContext.jsx';
import { formatDateTime, normalizeAdminBooking } from '../../../../../features/admin/adminFormatters.js';
import { tankerService } from '../../../../../features/tankers/tankerService.js';
import { getUserErrorMessage } from '../../../../../lib/apiError.js';
import {
  createInitialDataState,
  DATA_SOURCE,
  DATA_STATUS,
  toErrorState,
  toLoadingState,
} from '../../../../../lib/dataState.js';

export default function AdminTankerDetailPage({ params }) {
  const { id } = use(params);
  const { isAuthenticated } = useAdminAuth();
  const [state, setState] = useState(() =>
    createInitialDataState({ booking: null, history: [] })
  );

  const loadBooking = useCallback(async () => {
    setState((prev) => toLoadingState(prev));
    try {
      const [bkRes, histRes] = await Promise.allSettled([
        tankerService.getBookingById(id),
        tankerService.getBookingHistory(id),
      ]);
      if (bkRes.status === 'rejected') {
        throw bkRes.reason;
      }
      const booking = normalizeAdminBooking(bkRes.value?.data?.booking);
      const history =
        histRes.status === 'fulfilled' ? histRes.value?.data?.history || booking?.statusHistory || [] : [];
      setState({
        status: DATA_STATUS.SUCCESS,
        source: DATA_SOURCE.LIVE,
        data: { booking, history },
        error: null,
        lastUpdated: new Date().toISOString(),
      });
    } catch (err) {
      setState((prev) => toErrorState(prev, getUserErrorMessage(err)));
    }
  }, [id]);

  useEffect(() => {
    if (isAuthenticated && id) {
      loadBooking();
    }
  }, [id, isAuthenticated, loadBooking]);

  const booking = state.data?.booking;
  const history = state.data?.history || [];

  return (
    <AdminShell
      activeItemId="tankers"
      title={booking ? `Booking ${booking.bookingCode}` : `Booking #${id}`}
      breadcrumbs={[
        { label: 'Tanker Management', href: '/admin/tankers' },
        { label: booking ? booking.bookingCode : `#${id}` },
      ]}
      headerRightSlot={
        <Link href="/admin/tankers">
          <Button variant="secondary" size="sm">
            <ArrowLeft className="h-4 w-4" />
            All Bookings
          </Button>
        </Link>
      }
    >
      <DataStateView status={state.status} error={state.error} onRetry={loadBooking}>
        {booking && (
          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="p-6 text-xs lg:col-span-7">
              <div className="flex items-center justify-between">
                <span className="font-mono text-sm font-bold text-[#134074]">
                  {booking.bookingCode} • {booking.localityName}
                </span>
                <StatusBadge status={booking.status} />
              </div>
              <h2 className="mt-2 text-lg font-bold text-[#0B1C30]">
                {booking.requestedQuantity.toLocaleString()} L — {booking.citizenName}
              </h2>
              <p className="mt-1 text-[#0B1C30]/80">
                Delivery Address: {booking.location} • Requested: {booking.bookingDate} {booking.requestedTimeFormatted}
              </p>
              {booking.reason && (
                <p className="mt-2 rounded-xl bg-[#F4F8FC] p-3 text-[#0B1C30]">
                  <strong>Reason:</strong> {booking.reason}
                </p>
              )}
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="flex items-center justify-between rounded-xl border border-[#B7C8E1] bg-[#EAF1FF] p-3">
                  <span>Allocated Tanker</span>
                  <Badge variant="mint">{booking.assignedTanker}</Badge>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-[#B7C8E1] bg-[#EAF1FF] p-3">
                  <span>Ground Team Driver</span>
                  <Badge variant="teal">{booking.assignedOfficerName || 'Unassigned'}</Badge>
                </div>
              </div>
              <div className="mt-4 flex items-center gap-2 rounded-xl bg-amber-50 p-3 text-amber-900">
                <Info className="h-4 w-4 shrink-0" />
                <span>Status tracking reflects database workflow records (no live GPS vehicle telemetry).</span>
              </div>
            </Card>

            <Card className="p-6 text-xs lg:col-span-5">
              <h3 className="font-display text-base font-bold text-[#0B1C30]">
                Status Timeline ({history.length})
              </h3>
              <ol className="mt-4 space-y-3 border-l-2 border-[#B7C8E1] pl-4">
                {history.length === 0 ? (
                  <li className="text-[#38485D]">No workflow transitions logged yet.</li>
                ) : (
                  history.map((h) => (
                    <li key={h.id} className="relative">
                      <span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full border-2 border-white bg-[#0B2545]" />
                      <div className="flex items-center gap-2">
                        <StatusBadge status={h.newStatus} />
                        <span className="text-[11px] text-[#0B1C30]/60">
                          {formatDateTime(h.createdAt)}
                        </span>
                      </div>
                      {h.note && <p className="mt-1 text-[#0B1C30]/85">{h.note}</p>}
                    </li>
                  ))
                )}
              </ol>
            </Card>
          </div>
        )}
      </DataStateView>
    </AdminShell>
  );
}
