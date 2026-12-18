'use client';

import { useCallback, useEffect, useState } from 'react';
import { Archive, Bell, CheckCheck, Megaphone, RefreshCw, Send } from 'lucide-react';
import { StatCard } from '../../../../components/dashboard/index.js';
import { Badge, Button, Card, DataStateView, Modal, StatusBadge } from '../../../../components/ui/index.js';
import { AdminShell } from '../../../../features/admin/AdminShell.jsx';
import { useAdminAuth } from '../../../../features/admin/AdminAuthContext.jsx';
import { formatDateTime } from '../../../../features/admin/adminFormatters.js';
import { notificationService } from '../../../../features/notifications/notificationService.js';
import { userService } from '../../../../features/users/userService.js';
import { getUserErrorMessage } from '../../../../lib/apiError.js';
import {
  createInitialDataState,
  DATA_SOURCE,
  DATA_STATUS,
  toErrorState,
  toLoadingState,
} from '../../../../lib/dataState.js';

export default function AdminNotificationsPage() {
  const { isAuthenticated, refreshUnreadCount } = useAdminAuth();
  const [state, setState] = useState(() =>
    createInitialDataState({ notifications: [], announcements: [], localities: [] })
  );

  const [typeFilter, setTypeFilter] = useState('ALL');
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [showAnnounce, setShowAnnounce] = useState(false);
  const [annForm, setAnnForm] = useState({
    title: '',
    message: '',
    targetAudience: 'ALL',
    roles: ['CITIZEN'],
    localityIds: [],
  });
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const loadNotifications = useCallback(async () => {
    setState((prev) => toLoadingState(prev));
    try {
      const params = { limit: 50 };
      if (typeFilter !== 'ALL') params.type = typeFilter;
      if (unreadOnly) params.isRead = 'false';

      const [notRes, annRes, locRes] = await Promise.allSettled([
        notificationService.listNotifications(params),
        notificationService.listAnnouncements({ limit: 15 }),
        userService.listLocalities(),
      ]);

      if (notRes.status === 'rejected') {
        throw notRes.reason;
      }

      setState({
        status: DATA_STATUS.SUCCESS,
        source: DATA_SOURCE.LIVE,
        data: {
          notifications: notRes.value?.data?.notifications || [],
          announcements: annRes.status === 'fulfilled' ? annRes.value?.data?.announcements || [] : [],
          localities: locRes.status === 'fulfilled' ? locRes.value?.data?.localities || [] : [],
        },
        error: null,
        lastUpdated: new Date().toISOString(),
      });
      await refreshUnreadCount();
    } catch (err) {
      setState((prev) => toErrorState(prev, getUserErrorMessage(err)));
    }
  }, [refreshUnreadCount, typeFilter, unreadOnly]);

  useEffect(() => {
    if (isAuthenticated) {
      loadNotifications();
    }
  }, [isAuthenticated, loadNotifications]);

  const notifications = state.data?.notifications || [];
  const announcements = state.data?.announcements || [];
  const localities = state.data?.localities || [];

  const handleMarkRead = async (id) => {
    await notificationService.markRead(id);
    await loadNotifications();
  };

  const handleMarkAllRead = async () => {
    await notificationService.markAllRead();
    await loadNotifications();
  };

  const handleArchive = async (id) => {
    await notificationService.archiveNotification(id);
    await loadNotifications();
  };

  const handleCreateAnnouncement = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback('');
    setErrorMsg('');
    try {
      const payload = {
        title: annForm.title.trim(),
        message: annForm.message.trim(),
        targetAudience: annForm.targetAudience,
        ...(annForm.targetAudience === 'ROLES' || annForm.targetAudience === 'ROLES_AND_LOCALITIES'
          ? { roles: annForm.roles }
          : {}),
        ...(annForm.targetAudience === 'LOCALITIES' ||
        annForm.targetAudience === 'ROLES_AND_LOCALITIES'
          ? { localityIds: annForm.localityIds }
          : {}),
      };
      const res = await notificationService.createAnnouncement(payload);
      const count = res?.data?.deliveredCount ?? res?.data?.recipientsCount ?? 0;
      setShowAnnounce(false);
      setAnnForm({
        title: '',
        message: '',
        targetAudience: 'ALL',
        roles: ['CITIZEN'],
        localityIds: [],
      });
      setFeedback(`System announcement broadcast sent (${count} recipients).`);
      await loadNotifications();
    } catch (err) {
      setErrorMsg(getUserErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminShell
      activeItemId="notifications"
      title="Notifications & Platform Announcements"
      breadcrumbs={[{ label: 'Notifications' }]}
      headerRightSlot={
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={loadNotifications}>
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </Button>
          <Button variant="outline" size="sm" onClick={handleMarkAllRead}>
            <CheckCheck className="h-3.5 w-3.5" />
            Mark All Read
          </Button>
          <Button variant="primary" size="sm" onClick={() => setShowAnnounce(true)}>
            <Megaphone className="h-3.5 w-3.5" />
            New Announcement
          </Button>
        </div>
      }
    >
      <DataStateView status={state.status} error={state.error} onRetry={loadNotifications}>
        {feedback && (
          <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900">
            {feedback}
          </div>
        )}
        {errorMsg && (
          <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-900">
            {errorMsg}
          </div>
        )}

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard label="Inbox Messages" value={notifications.length} icon={Bell} />
          <StatCard label="Unread Messages" value={notifications.filter((n) => !n.isRead).length} icon={Bell} />
          <StatCard label="Sent Announcements" value={announcements.length} icon={Megaphone} />
        </section>

        <Card className="mt-6 p-4 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-[#0B1C30]"
            >
              <option value="ALL">All Event Types</option>
              <option value="INCIDENT_REPORTED">INCIDENT_REPORTED</option>
              <option value="INCIDENT_STATUS_CHANGED">INCIDENT_STATUS_CHANGED</option>
              <option value="ASSIGNMENT_CREATED">ASSIGNMENT_CREATED</option>
              <option value="TANKER_BOOKED">TANKER_BOOKED</option>
              <option value="SENSOR_ALERT">SENSOR_ALERT</option>
              <option value="SYSTEM">SYSTEM</option>
            </select>
            <label className="flex items-center gap-2 font-medium text-[#0B1C30]">
              <input
                type="checkbox"
                checked={unreadOnly}
                onChange={(e) => setUnreadOnly(e.target.checked)}
              />
              Unread Only
            </label>
          </div>
        </Card>

        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <Card className="p-5 text-xs lg:col-span-7">
            <h3 className="font-display text-sm font-bold text-[#0B1C30]">
              Admin Notification Inbox
            </h3>
            <div className="mt-3 space-y-2.5">
              {notifications.length === 0 ? (
                <p className="text-[#38485D]">No notifications found for your account.</p>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`rounded-xl border p-3.5 ${
                      n.isRead ? 'border-[#DCEAF7] bg-white' : 'border-[#5B9BD5] bg-[#F4F8FC]'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <Badge variant={n.isRead ? 'slate' : 'mint'}>{n.eventType}</Badge>
                          {!n.isRead && <StatusBadge status="ACTIVE" label="UNREAD" />}
                        </div>
                        <h4 className="mt-1.5 font-bold text-[#0B1C30]">{n.title}</h4>
                        <p className="mt-0.5 text-[#38485D]">{n.message}</p>
                        <p className="mt-1 text-[11px] text-[#38485D]">{formatDateTime(n.createdAt)}</p>
                      </div>
                      <div className="flex gap-1.5">
                        {!n.isRead && (
                          <Button variant="secondary" size="sm" onClick={() => handleMarkRead(n.id)}>
                            Mark Read
                          </Button>
                        )}
                        <Button variant="outline" size="sm" onClick={() => handleArchive(n.id)}>
                          <Archive className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>

          <Card className="p-5 text-xs lg:col-span-5">
            <h3 className="font-display text-sm font-bold text-[#0B1C30]">
              Platform Announcement History ({announcements.length})
            </h3>
            <div className="mt-3 space-y-2.5">
              {announcements.length === 0 ? (
                <p className="text-[#38485D]">No system announcements sent yet.</p>
              ) : (
                announcements.map((a, idx) => (
                  <div key={a.id || idx} className="rounded-xl border border-[#DCEAF7] bg-[#F4F8FC] p-3">
                    <p className="font-bold text-[#0B1C30]">{a.title}</p>
                    <p className="mt-1 text-[#38485D]">{a.message}</p>
                    <p className="mt-1 text-[11px] text-[#38485D]">{formatDateTime(a.createdAt)}</p>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      </DataStateView>

      {/* Send Announcement Modal */}
      <Modal isOpen={showAnnounce} onClose={() => setShowAnnounce(false)} title="Broadcast System Announcement">
        <form onSubmit={handleCreateAnnouncement} className="space-y-3 text-xs">
          <div>
            <label className="mb-1 block font-semibold text-[#0B1C30]">Announcement Title</label>
            <input
              type="text"
              value={annForm.title}
              onChange={(e) => setAnnForm((p) => ({ ...p, title: e.target.value }))}
              required
              minLength={3}
              className="w-full rounded-xl border border-[#B7C8E1] px-3 py-2 text-[#0B1C30]"
            />
          </div>
          <div>
            <label className="mb-1 block font-semibold text-[#0B1C30]">Message</label>
            <textarea
              rows={3}
              value={annForm.message}
              onChange={(e) => setAnnForm((p) => ({ ...p, message: e.target.value }))}
              required
              minLength={5}
              className="w-full rounded-xl border border-[#B7C8E1] px-3 py-2 text-[#0B1C30]"
            />
          </div>
          <div>
            <label className="mb-1 block font-semibold text-[#0B1C30]">Target Audience</label>
            <select
              value={annForm.targetAudience}
              onChange={(e) => setAnnForm((p) => ({ ...p, targetAudience: e.target.value }))}
              className="w-full rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-[#0B1C30]"
            >
              <option value="ALL">ALL ACTIVE USERS</option>
              <option value="ROLES">SPECIFIC ROLES</option>
              <option value="LOCALITIES">SPECIFIC LOCALITIES</option>
            </select>
          </div>
          {annForm.targetAudience === 'ROLES' && (
            <div className="flex flex-wrap gap-3">
              {['CITIZEN', 'GROUND_TEAM', 'LOCALITY_HEAD', 'ADMIN'].map((r) => (
                <label key={r} className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={annForm.roles.includes(r)}
                    onChange={(e) =>
                      setAnnForm((p) => ({
                        ...p,
                        roles: e.target.checked
                          ? [...p.roles, r]
                          : p.roles.filter((x) => x !== r),
                      }))
                    }
                  />
                  {r}
                </label>
              ))}
            </div>
          )}
          {annForm.targetAudience === 'LOCALITIES' && (
            <div className="flex flex-wrap gap-3">
              {localities.map((l) => (
                <label key={l.id} className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={annForm.localityIds.includes(l.id)}
                    onChange={(e) =>
                      setAnnForm((p) => ({
                        ...p,
                        localityIds: e.target.checked
                          ? [...p.localityIds, l.id]
                          : p.localityIds.filter((x) => x !== l.id),
                      }))
                    }
                  />
                  {l.name}
                </label>
              ))}
            </div>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" size="sm" onClick={() => setShowAnnounce(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" disabled={saving}>
              <Send className="h-3.5 w-3.5" />
              {saving ? 'Broadcasting...' : 'Send Broadcast'}
            </Button>
          </div>
        </form>
      </Modal>
    </AdminShell>
  );
}
