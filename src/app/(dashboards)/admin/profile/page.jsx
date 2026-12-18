'use client';

import { useCallback, useEffect, useState } from 'react';
import { KeyRound, Mail, Phone, Save, ShieldCheck } from 'lucide-react';
import { Badge, Button, Card, DataStateView, StatusBadge } from '../../../../components/ui/index.js';
import { AdminShell } from '../../../../features/admin/AdminShell.jsx';
import { useAdminAuth } from '../../../../features/admin/AdminAuthContext.jsx';
import { normalizeAdminUser } from '../../../../features/admin/adminFormatters.js';
import { authService } from '../../../../features/auth/authService.js';
import { userService } from '../../../../features/users/userService.js';
import { getUserErrorMessage } from '../../../../lib/apiError.js';
import {
  createInitialDataState,
  DATA_SOURCE,
  DATA_STATUS,
  toErrorState,
  toLoadingState,
} from '../../../../lib/dataState.js';

export default function AdminProfilePage() {
  const { isAuthenticated, updateCachedUser } = useAdminAuth();
  const [state, setState] = useState(() => createInitialDataState({ profile: null }));

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const loadProfile = useCallback(async () => {
    setState((prev) => toLoadingState(prev));
    try {
      const res = await userService.getMyProfile();
      const raw = res?.data?.user;
      const profile = normalizeAdminUser(raw);
      setName(profile?.name || '');
      setPhone(profile?.phone === '—' ? '' : profile?.phone || '');
      setState({
        status: DATA_STATUS.SUCCESS,
        source: DATA_SOURCE.LIVE,
        data: { profile },
        error: null,
        lastUpdated: new Date().toISOString(),
      });
    } catch (err) {
      setState((prev) => toErrorState(err, prev));
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      loadProfile();
    }
  }, [isAuthenticated, loadProfile]);

  const profile = state.data?.profile;

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    setErrorMsg('');
    const trimmedName = name.trim();
    if (trimmedName.length < 2) {
      setErrorMsg('Name must be at least 2 characters.');
      setSaving(false);
      return;
    }
    const cleanedPhone = phone.replace(/[\s()-]/g, '').trim();
    if (cleanedPhone && !/^\+?[0-9]{7,15}$/.test(cleanedPhone)) {
      setErrorMsg('Phone number must be 7 to 15 digits (optional leading +).');
      setSaving(false);
      return;
    }
    try {
      const res = await userService.updateMyProfile({
        name: trimmedName,
        phone: cleanedPhone || null,
      });
      if (res?.data?.user) {
        updateCachedUser(res.data.user);
      }
      setMessage('Administrator profile updated in MySQL.');
      await loadProfile();
    } catch (err) {
      setErrorMsg(getUserErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    setErrorMsg('');
    try {
      await authService.changePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setMessage('Administrator password rotated successfully.');
    } catch (err) {
      setErrorMsg(getUserErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminShell
      activeItemId="profile"
      title="Administrator Profile & Security"
      breadcrumbs={[{ label: 'My Profile' }]}
      headerRightSlot={profile ? <Badge variant="ink">{profile.userCode} • LIVE</Badge> : null}
    >
      <DataStateView status={state.status} error={state.error} onRetry={loadProfile}>
        {profile && (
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

            <div className="grid gap-6 lg:grid-cols-12">
              <Card className="p-6 lg:col-span-5">
                <div className="flex items-center gap-4">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#0B2545] text-lg font-bold text-[#5B9BD5]">
                    {profile.name
                      .split(' ')
                      .map((p) => p[0])
                      .join('')
                      .slice(0, 2)
                      .toUpperCase()}
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-[#0B1C30]">{profile.name}</h2>
                    <div className="mt-1.5 flex items-center gap-2">
                      <Badge variant="mint">{profile.role}</Badge>
                      <StatusBadge status={profile.statusLabel} />
                    </div>
                  </div>
                </div>

                <div className="mt-6 space-y-3 border-t border-[#B7C8E1] pt-4 text-xs">
                  <div className="flex items-center gap-2.5 text-[#0B1C30]">
                    <ShieldCheck className="h-4 w-4 text-[#134074]" />
                    <span>Account ID: <strong>{profile.userCode}</strong></span>
                  </div>
                  <div className="flex items-center gap-2.5 text-[#0B1C30]">
                    <Mail className="h-4 w-4 text-[#134074]" />
                    <span>{profile.email}</span>
                  </div>
                  <div className="flex items-center gap-2.5 text-[#0B1C30]">
                    <Phone className="h-4 w-4 text-[#134074]" />
                    <span>{profile.phone}</span>
                  </div>
                </div>
              </Card>

              <div className="space-y-6 lg:col-span-7">
                <Card className="p-6 text-xs">
                  <h3 className="font-display text-sm font-bold text-[#0B1C30]">
                    Update Profile Details
                  </h3>
                  <form onSubmit={handleSaveProfile} className="mt-4 space-y-3">
                    <div>
                      <label className="mb-1 block font-semibold text-[#0B1C30]">Full Name</label>
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                        className="w-full rounded-xl border border-[#B7C8E1] px-3 py-2 text-[#0B1C30]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-semibold text-[#0B1C30]">Phone Number</label>
                      <input
                        type="text"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="w-full rounded-xl border border-[#B7C8E1] px-3 py-2 text-[#0B1C30]"
                      />
                    </div>
                    <Button type="submit" variant="primary" size="sm" disabled={saving}>
                      <Save className="h-4 w-4" />
                      {saving ? 'Saving...' : 'Save Profile'}
                    </Button>
                  </form>
                </Card>

                <Card className="p-6 text-xs">
                  <div className="flex items-center gap-2">
                    <KeyRound className="h-4 w-4 text-[#134074]" />
                    <h3 className="font-display text-sm font-bold text-[#0B1C30]">
                      Change Password
                    </h3>
                  </div>
                  <form onSubmit={handleChangePassword} className="mt-4 space-y-3">
                    <div>
                      <label className="mb-1 block font-semibold text-[#0B1C30]">Current Password</label>
                      <input
                        type="password"
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        required
                        className="w-full rounded-xl border border-[#B7C8E1] px-3 py-2 text-[#0B1C30]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-semibold text-[#0B1C30]">
                        New Password (min 8 chars, upper + lower + number)
                      </label>
                      <input
                        type="password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        required
                        className="w-full rounded-xl border border-[#B7C8E1] px-3 py-2 text-[#0B1C30]"
                      />
                    </div>
                    <Button type="submit" variant="secondary" size="sm" disabled={saving}>
                      Update Password
                    </Button>
                  </form>
                </Card>
              </div>
            </div>
          </div>
        )}
      </DataStateView>
    </AdminShell>
  );
}
