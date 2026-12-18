'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  User,
} from 'lucide-react';
import { Badge, Button, Card, DataStateView } from '../../../components/ui/index.js';
import { useGroundTeamAuth } from '../../../features/ground-team/GroundTeamAuthContext.jsx';
import { GroundTeamShell } from '../../../features/ground-team/GroundTeamShell.jsx';
import { formatDateShort } from '../../../features/ground-team/groundTeamFormatters.js';
import { userService } from '../../../features/users/userService.js';
import { getUserErrorMessage } from '../../../lib/apiError.js';
import {
  createInitialDataState,
  DATA_SOURCE,
  DATA_STATUS,
  toErrorState,
  toLoadingState,
} from '../../../lib/dataState.js';

function ProfileContent() {
  const { user, updateCachedUser } = useGroundTeamAuth();
  const [state, setState] = useState(() =>
    createInitialDataState({ source: DATA_SOURCE.LIVE_API })
  );
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [savedMessage, setSavedMessage] = useState('');

  const loadProfile = useCallback(async () => {
    setState((prev) => (prev.data ? prev : toLoadingState(prev)));
    try {
      const res = await userService.getMyProfile();
      const loadedUser = res?.data?.user;
      if (loadedUser) {
        setName(loadedUser.name || '');
        setPhone(loadedUser.phone || '');
        updateCachedUser(loadedUser);
      }
      setState({
        status: loadedUser ? DATA_STATUS.SUCCESS : DATA_STATUS.EMPTY,
        source: DATA_SOURCE.LIVE_API,
        error: null,
        data: loadedUser,
        lastUpdatedAt: new Date().toISOString(),
      });
    } catch (err) {
      setState((prev) => toErrorState(err, prev));
    }
  }, [updateCachedUser]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const profile = state.data || user || {};

  const handleSave = async (e) => {
    e.preventDefault();
    setSavedMessage('');
    if (!name.trim() || name.trim().length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }
    if (phone.trim() && phone.trim().length < 7) {
      setError('Please enter a valid contact phone number (or leave blank).');
      return;
    }

    setError('');
    setSaving(true);
    try {
      const res = await userService.updateMyProfile({
        name: name.trim(),
        phone: phone.trim() || null,
      });
      const updatedUser = res?.data?.user;
      if (updatedUser) {
        updateCachedUser(updatedUser);
        setState({
          status: DATA_STATUS.SUCCESS,
          source: DATA_SOURCE.LIVE_API,
          error: null,
          data: updatedUser,
          lastUpdatedAt: new Date().toISOString(),
        });
      }
      setSavedMessage('Field officer profile updated in AQUANEX database.');
    } catch (err) {
      setError(getUserErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setName(profile.name || '');
    setPhone(profile.phone || '');
    setError('');
    setSavedMessage('');
  };

  const initials = String(profile.name || 'GT')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <DataStateView
      status={state.status}
      error={state.error}
      onRetry={loadProfile}
      emptyTitle="Profile unavailable"
    >
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Officer Identity & Assigned Locality */}
        <Card className="p-6 lg:col-span-5">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#0B2545] text-lg font-bold text-[#5B9BD5]">
              {initials}
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#0B1C30]">
                {profile.name || 'Ground Team Officer'}
              </h2>
              <p className="text-xs font-medium text-[#134074]">
                Field Pipeline &amp; Inspection Officer
              </p>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <Badge variant="mint">{profile.role || 'GROUND_TEAM'}</Badge>
                {profile.createdAt && (
                  <span className="text-[11px] text-[#0B1C30]/65">
                    Joined {formatDateShort(profile.createdAt)}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="mt-6 space-y-3 border-t border-[#B7C8E1] pt-5 text-xs">
            <div className="flex items-center gap-3 text-[#0B1C30]">
              <Mail className="h-4 w-4 text-[#134074]" />
              <span>{profile.email || '—'}</span>
            </div>
            <div className="flex items-center gap-3 text-[#0B1C30]">
              <Phone className="h-4 w-4 text-[#134074]" />
              <span>{profile.phone || 'No duty phone set'}</span>
            </div>
            <div className="flex items-center gap-3 text-[#0B1C30]">
              <MapPin className="h-4 w-4 text-[#134074]" />
              <span>
                {profile.locality?.name || 'No locality assigned'}
              </span>
            </div>
            {profile.locality?.description && (
              <p className="pl-7 text-[11px] text-[#0B1C30]/70">
                {profile.locality.description}
              </p>
            )}
            <div className="flex items-center gap-3 text-[#0B1C30]">
              <ShieldCheck className="h-4 w-4 text-[#134074]" />
              <span>
                Account Status: {profile.isActive !== false ? 'Active Field Access' : 'Inactive'}
              </span>
            </div>
          </div>
        </Card>

        {/* Editable Contact Form */}
        <Card className="p-6 lg:col-span-7">
          <div className="mb-5 flex items-center gap-2">
            <User className="h-5 w-5 text-[#134074]" />
            <div>
              <h3 className="font-display text-base font-bold text-[#0B1C30]">
                Profile &amp; Contact Information
              </h3>
              <p className="text-xs text-[#0B1C30]/65">
                Update your field officer display name and duty contact number; locality and role remain Admin-managed.
              </p>
            </div>
          </div>

          <form onSubmit={handleSave} className="space-y-4">
            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
                {error}
              </div>
            )}

            {savedMessage && (
              <div className="flex items-center gap-2 rounded-xl border border-[#B7C8E1] bg-[#EAF1FF] px-4 py-3 text-xs font-semibold text-[#134074]">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                {savedMessage}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#0B1C30]">
                  Full Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-[#B7C8E1] bg-white px-3.5 py-2 text-xs text-[#0B1C30] focus:border-[#0B2545] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#0B1C30]">
                  Duty Phone Number
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91-98000-00000"
                  className="min-h-[44px] w-full rounded-xl border border-[#B7C8E1] bg-white px-3.5 py-2 text-xs text-[#0B1C30] focus:border-[#0B2545] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#0B1C30]">
                  Registered Email (Read-only)
                </label>
                <input
                  type="email"
                  value={profile.email || ''}
                  disabled
                  className="min-h-[44px] w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2 text-xs text-slate-600"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#0B1C30]">
                  Assigned Locality (Read-only)
                </label>
                <input
                  type="text"
                  value={profile.locality?.name || 'Assigned via Admin'}
                  disabled
                  className="min-h-[44px] w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2 text-xs text-slate-600"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="min-h-[42px]"
                onClick={handleReset}
              >
                Reset
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                disabled={saving}
                className="min-h-[42px]"
              >
                {saving ? 'Saving...' : 'Save Profile Changes'}
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </DataStateView>
  );
}

export default function GroundTeamProfilePage() {
  const { user } = useGroundTeamAuth();

  return (
    <GroundTeamShell
      activeItemId="profile"
      title="My Profile"
      breadcrumbs={[{ label: 'My Profile' }]}
      headerRightSlot={user?.id ? <Badge variant="ink">Officer #{user.id}</Badge> : null}
    >
      <ProfileContent />
    </GroundTeamShell>
  );
}
