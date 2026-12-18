'use client';

import { useCallback, useEffect, useState } from 'react';
import { Bell, CheckCheck, Eye } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  DataStateView,
  Modal,
  SearchBar,
} from '../../../components/ui/index.js';
import { useCitizenAuth } from '../../../features/citizen/CitizenAuthContext.jsx';
import { formatDateTime } from '../../../features/citizen/citizenFormatters.js';
import { CitizenShell } from '../../../features/citizen/CitizenShell.jsx';
import { notificationService } from '../../../features/notifications/notificationService.js';
import {
  createInitialDataState,
  DATA_SOURCE,
  DATA_STATUS,
  toErrorState,
  toLoadingState,
  toSuccessState,
} from '../../../lib/dataState.js';

function CitizenNotificationsContent() {
  const { isAuthenticated, refreshUnreadCount } = useCitizenAuth();
  const [search, setSearch] = useState('');
  const [eventFilter, setEventFilter] = useState('ALL');
  const [readFilter, setReadFilter] = useState('ALL');
  const [selectedNotification, setSelectedNotification] = useState(null);
  const [state, setState] = useState(() =>
    createInitialDataState({ data: [], source: DATA_SOURCE.LIVE_API })
  );

  const loadNotifications = useCallback(async () => {
    if (!isAuthenticated) return;
    setState((prev) => toLoadingState(prev));
    try {
      const res = await notificationService.listNotifications({
        ...(eventFilter !== 'ALL' ? { type: eventFilter } : {}),
        ...(readFilter === 'UNREAD' ? { isRead: false } : readFilter === 'READ' ? { isRead: true } : {}),
        ...(search.trim() ? { search: search.trim() } : {}),
        limit: 50,
      });
      const list = res?.data?.notifications || [];
      setState(toSuccessState(list, { source: DATA_SOURCE.LIVE_API }));
      await refreshUnreadCount();
    } catch (err) {
      setState((prev) => toErrorState(err, prev));
    }
  }, [eventFilter, isAuthenticated, readFilter, refreshUnreadCount, search]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const notifications = Array.isArray(state.data) ? state.data : [];
  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const markOneRead = async (item) => {
    if (!item.isRead) {
      await notificationService.markRead(item.id).catch(() => {});
      setState((prev) => ({
        ...prev,
        data: (prev.data || []).map((n) => (n.id === item.id ? { ...n, isRead: true } : n)),
      }));
      await refreshUnreadCount();
    }
  };

  const markAllRead = async () => {
    await notificationService.markAllRead().catch(() => {});
    setState((prev) => ({
      ...prev,
      data: (prev.data || []).map((n) => ({ ...n, isRead: true })),
    }));
    await refreshUnreadCount();
  };

  const viewStatus =
    state.status === DATA_STATUS.IDLE
      ? DATA_STATUS.LOADING
      : state.status === DATA_STATUS.EMPTY
        ? DATA_STATUS.SUCCESS
        : state.status;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Badge variant={unreadCount > 0 ? 'teal' : 'mint'}>{unreadCount} Unread</Badge>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={unreadCount === 0}
          onClick={markAllRead}
        >
          <CheckCheck className="h-4 w-4" />
          Mark All Read
        </Button>
      </div>

      <Card className="p-4">
        <div className="grid gap-3 md:grid-cols-4">
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="Search notification title or message..."
            className="md:col-span-2"
          />

          <select
            aria-label="Filter notifications by event type"
            value={eventFilter}
            onChange={(e) => setEventFilter(e.target.value)}
            className="rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-xs font-medium text-[#0B1C30]"
          >
            <option value="ALL">All Event Types</option>
            <option value="INCIDENT_REPORTED">Incident Reported</option>
            <option value="INCIDENT_STATUS_CHANGED">Incident Updates</option>
            <option value="ASSIGNMENT_CREATED">Assignment Created</option>
            <option value="TANKER_BOOKED">Tanker Booked</option>
            <option value="TANKER_DISPATCHED">Tanker Dispatched</option>
            <option value="TANKER_DELIVERED">Tanker Delivered</option>
            <option value="SENSOR_ALERT">Sensor Advisories</option>
            <option value="SYSTEM">System Notices</option>
          </select>

          <select
            aria-label="Filter notifications by read status"
            value={readFilter}
            onChange={(e) => setReadFilter(e.target.value)}
            className="rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-xs font-medium text-[#0B1C30]"
          >
            <option value="ALL">All Read States</option>
            <option value="UNREAD">Unread Only</option>
            <option value="READ">Read Only</option>
          </select>
        </div>
      </Card>

      <DataStateView
        status={viewStatus}
        error={state.error}
        loadingVariant="table"
        loadingRows={4}
        onRetry={loadNotifications}
      >
        <Card className="p-5">
          {notifications.length === 0 ? (
            <div className="py-10 text-center">
              <Bell className="mx-auto h-8 w-8 text-[#134074]/50" />
              <p className="mt-2 text-sm font-semibold text-[#0B1C30]">
                No matching notifications
              </p>
              <p className="mt-1 text-xs text-[#0B1C30]/65">
                Adjust filters or check back when complaint or tanker status changes arrive.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {notifications.map((item) => (
                <div
                  key={item.id}
                  className={`flex flex-col justify-between gap-3 rounded-xl border p-4 transition sm:flex-row sm:items-center ${
                    item.isRead
                      ? 'border-[#B7C8E1] bg-white'
                      : 'border-[#B7C8E1] bg-[#EAF1FF]'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {!item.isRead && (
                        <span
                          aria-label="Unread notification"
                          className="h-2.5 w-2.5 rounded-full bg-[#0B2545]"
                        />
                      )}
                      <h3 className="text-sm font-bold text-[#0B1C30]">{item.title}</h3>
                      <Badge variant={item.isRead ? 'mint' : 'teal'}>
                        {item.eventType.replace(/_/g, ' ')}
                      </Badge>
                    </div>
                    <p className="text-xs text-[#0B1C30]/80">{item.message}</p>
                    <p className="text-[11px] text-[#0B1C30]/55">
                      {formatDateTime(item.createdAt)}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {!item.isRead && (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => markOneRead(item)}
                      >
                        Mark Read
                      </Button>
                    )}
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={async () => {
                        await markOneRead(item);
                        setSelectedNotification({ ...item, isRead: true });
                      }}
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Details
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </DataStateView>

      <Modal
        isOpen={Boolean(selectedNotification)}
        onClose={() => setSelectedNotification(null)}
        title={selectedNotification?.title || 'Notification Details'}
        subtitle={
          selectedNotification
            ? `${selectedNotification.eventType.replace(/_/g, ' ')} • ${formatDateTime(selectedNotification.createdAt)}`
            : ''
        }
        footer={
          <div className="flex justify-end">
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={() => setSelectedNotification(null)}
            >
              Close
            </Button>
          </div>
        }
      >
        {selectedNotification && (
          <div className="space-y-3 text-xs text-[#0B1C30]">
            <div className="rounded-xl border border-[#B7C8E1] bg-[#EAF1FF] p-4">
              {selectedNotification.message}
            </div>
            <p className="text-[11px] text-[#0B1C30]/65">
              Read status synced with AQUANEX notification service.
            </p>
          </div>
        )}
      </Modal>
    </>
  );
}

export default function CitizenNotificationsPage() {
  return (
    <CitizenShell
      activeItemId="notifications"
      title="Notifications"
      breadcrumbs={[{ label: 'Notifications' }]}
    >
      <CitizenNotificationsContent />
    </CitizenShell>
  );
}
