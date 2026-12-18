'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Archive, Bell, CheckCheck, ExternalLink, Eye, RefreshCw } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  DataStateView,
  Modal,
  SearchBar,
} from '../../../../components/ui/index.js';
import { useLocalityHeadAuth } from '../../../../features/locality-head/LocalityHeadAuthContext.jsx';
import { LocalityHeadShell } from '../../../../features/locality-head/LocalityHeadShell.jsx';
import { formatDateTime } from '../../../../features/locality-head/localityHeadFormatters.js';
import { notificationService } from '../../../../features/notifications/notificationService.js';
import {
  createInitialDataState,
  DATA_SOURCE,
  DATA_STATUS,
  toErrorState,
  toLoadingState,
} from '../../../../lib/dataState.js';

const CATEGORY_OPTIONS = [
  { value: 'ALL', label: 'All Notification Categories' },
  { value: 'INCIDENT_REPORTED', label: 'New Citizen Complaints' },
  { value: 'INCIDENT_STATUS_CHANGED', label: 'Incident Updates / Verification' },
  { value: 'ASSIGNMENT_CREATED', label: 'Assignment Created' },
  { value: 'ASSIGNMENT_UPDATED', label: 'Ground Team Task Updates' },
  { value: 'TANKER_BOOKED', label: 'Tanker Booking Requests' },
  { value: 'TANKER_DISPATCHED', label: 'Tanker Dispatch' },
  { value: 'SENSOR_ALERT', label: 'Sensor Alerts' },
  { value: 'SYSTEM', label: 'Administrative Instructions' },
];

const getTargetLink = (item) => {
  if (!item?.relatedRecordId) return null;
  if (
    item.eventType === 'INCIDENT_REPORTED' ||
    item.eventType === 'INCIDENT_STATUS_CHANGED' ||
    item.eventType === 'ASSIGNMENT_CREATED' ||
    item.eventType === 'ASSIGNMENT_UPDATED'
  ) {
    return {
      href: `/locality-head/incidents/${item.relatedRecordId}`,
      label: `Open Incident #${item.relatedRecordId}`,
    };
  }
  if (
    item.eventType === 'TANKER_BOOKED' ||
    item.eventType === 'TANKER_DISPATCHED' ||
    item.eventType === 'TANKER_DELIVERED'
  ) {
    return {
      href: `/locality-head/tankers/${item.relatedRecordId}`,
      label: `Open Booking #${item.relatedRecordId}`,
    };
  }
  if (item.eventType === 'SENSOR_ALERT') {
    return {
      href: '/locality-head/monitoring',
      label: 'Open Monitoring',
    };
  }
  return null;
};

function LocalityNotificationsContent() {
  const { refreshUnreadCount } = useLocalityHeadAuth();
  const [state, setState] = useState(() =>
    createInitialDataState({ source: DATA_SOURCE.LIVE_API })
  );
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [readFilter, setReadFilter] = useState('ALL');
  const [selectedNotification, setSelectedNotification] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const loadNotifications = useCallback(async () => {
    setState((prev) => (prev.data ? prev : toLoadingState(prev)));
    try {
      const res = await notificationService.listNotifications({ limit: 50 });
      setState({
        status: DATA_STATUS.SUCCESS,
        source: DATA_SOURCE.LIVE_API,
        error: null,
        data: res?.data?.notifications || [],
        lastUpdatedAt: new Date().toISOString(),
      });
      await refreshUnreadCount();
    } catch (err) {
      setState((prev) => toErrorState(err, prev));
    }
  }, [refreshUnreadCount]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const notifications = useMemo(() => state.data || [], [state.data]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return notifications.filter((item) => {
      if (categoryFilter !== 'ALL' && item.eventType !== categoryFilter) {
        return false;
      }
      if (readFilter === 'UNREAD' && item.isRead) {
        return false;
      }
      if (readFilter === 'READ' && !item.isRead) {
        return false;
      }
      if (!q) {
        return true;
      }
      return (
        String(item.title || '').toLowerCase().includes(q) ||
        String(item.message || '').toLowerCase().includes(q) ||
        String(item.eventType || '').toLowerCase().includes(q)
      );
    });
  }, [categoryFilter, notifications, readFilter, search]);

  const markRead = async (id) => {
    try {
      await notificationService.markRead(id);
      setState((prev) => ({
        ...prev,
        data: (prev.data || []).map((n) => (n.id === id ? { ...n, isRead: true } : n)),
      }));
      await refreshUnreadCount();
    } catch {
      // silent
    }
  };

  const markAllRead = async () => {
    setBusyId('all');
    try {
      await notificationService.markAllRead();
      setState((prev) => ({
        ...prev,
        data: (prev.data || []).map((n) => ({ ...n, isRead: true })),
      }));
      await refreshUnreadCount();
    } finally {
      setBusyId(null);
    }
  };

  const archiveOne = async (id) => {
    setBusyId(id);
    try {
      await notificationService.archiveNotification(id);
      setState((prev) => ({
        ...prev,
        data: (prev.data || []).filter((n) => n.id !== id),
      }));
      await refreshUnreadCount();
    } finally {
      setBusyId(null);
    }
  };

  const selectedTarget = getTargetLink(selectedNotification);

  return (
    <DataStateView status={state.status} error={state.error} onRetry={loadNotifications}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Badge variant={unreadCount > 0 ? 'teal' : 'mint'}>
            {unreadCount} Unread
          </Badge>
          <span className="text-xs text-[#0B1C30]/65">
            {notifications.length} Notifications
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={loadNotifications}>
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={unreadCount === 0 || busyId === 'all'}
            onClick={markAllRead}
          >
            <CheckCheck className="h-4 w-4" />
            Mark All Read
          </Button>
        </div>
      </div>

      <Card className="p-4">
        <div className="grid gap-3 md:grid-cols-4">
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="Search complaints, sensor alerts, or booking updates..."
            className="md:col-span-2"
          />

          <select
            aria-label="Filter notifications by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-xs font-medium text-[#0B1C30]"
          >
            {CATEGORY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter notifications by read status"
            value={readFilter}
            onChange={(e) => setReadFilter(e.target.value)}
            className="rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-xs font-medium text-[#0B1C30]"
          >
            <option value="ALL">All Statuses</option>
            <option value="UNREAD">Unread Only</option>
            <option value="READ">Read Only</option>
          </select>
        </div>
      </Card>

      <Card className="p-4 sm:p-5">
        {filtered.length === 0 ? (
          <div className="py-10 text-center text-xs text-[#0B1C30]/65">
            <Bell className="mx-auto mb-2 h-6 w-6 text-[#134074]" />
            No notifications match your active filters.
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((item) => {
              const target = getTargetLink(item);
              return (
                <div
                  key={item.id}
                  className={`flex flex-col justify-between gap-3 rounded-xl border p-4 sm:flex-row sm:items-center ${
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
                      <Badge
                        variant={
                          item.eventType === 'SENSOR_ALERT'
                            ? 'ink'
                            : item.isRead
                              ? 'mint'
                              : 'teal'
                        }
                      >
                        {String(item.eventType || 'SYSTEM').replace(/_/g, ' ')}
                      </Badge>
                      <span className="text-[11px] text-[#0B1C30]/60">
                        {formatDateTime(item.createdAt)}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-[#0B1C30]">{item.title}</h3>
                    <p className="text-xs text-[#0B1C30]/80">{item.message}</p>
                  </div>

                  <div className="flex shrink-0 flex-wrap gap-2">
                    {target && (
                      <Link href={target.href}>
                        <Button size="sm" variant="primary">
                          <ExternalLink className="h-3.5 w-3.5" />
                          {target.label}
                        </Button>
                      </Link>
                    )}
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        if (!item.isRead) markRead(item.id);
                        setSelectedNotification({ ...item, isRead: true });
                      }}
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Details
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={busyId === item.id}
                      onClick={() => archiveOne(item.id)}
                    >
                      <Archive className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <Modal
        isOpen={Boolean(selectedNotification)}
        onClose={() => setSelectedNotification(null)}
        title={selectedNotification?.title || 'Notification'}
        subtitle={
          selectedNotification
            ? `${String(selectedNotification.eventType || 'SYSTEM').replace(/_/g, ' ')} • ${formatDateTime(selectedNotification.createdAt)}`
            : ''
        }
        footer={
          <div className="flex justify-end gap-2">
            {selectedTarget && (
              <Link href={selectedTarget.href}>
                <Button variant="secondary" size="sm">
                  {selectedTarget.label}
                </Button>
              </Link>
            )}
            <Button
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
          <div className="rounded-xl border border-[#B7C8E1] bg-[#EAF1FF] p-4 text-xs text-[#0B1C30]">
            {selectedNotification.message}
          </div>
        )}
      </Modal>
    </DataStateView>
  );
}

export default function LocalityHeadNotificationsPage() {
  return (
    <LocalityHeadShell
      activeItemId="notifications"
      title="Notifications"
      breadcrumbs={[{ label: 'Notifications' }]}
    >
      <LocalityNotificationsContent />
    </LocalityHeadShell>
  );
}
