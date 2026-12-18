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
import { Badge, Button, Card, DataStateView } from '../../../../components/ui/index.js';
import { useLocalityHeadAuth } from '../../../../features/locality-head/LocalityHeadAuthContext.jsx';
import { LocalityHeadShell } from '../../../../features/locality-head/LocalityHeadShell.jsx';
import { formatDateShort } from '../../../../features/locality-head/localityHeadFormatters.js';
import { userService } from '../../../../features/users/userService.js';
import { getUserErrorMessage } from '../../../../lib/apiError.js';
import {
  createInitialDataState,
  DATA_SOURCE,
  DATA_STATUS,
  toErrorState,
  toLoadingState,
} from '../../../../lib/dataState.js';

function ProfileContent() {
  const { user, localityName, updateCachedUser } = useLocalityHeadAuth();
  const [state, setState] = useState(() =>
    createInitialDataState({ source: DATA_SOURCE.LIVE_API })
  );
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [savedMsg, setSavedMsg] = useState('');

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
    setSavedMsg('');
    if (!name.trim() || name.trim().length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }
    if (phone.trim() && phone.trim().length < 7) {
      setError('Please enter a valid contact number (at least 7 characters) or leave blank.');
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
      setSavedMsg('Locality Head profile updated in AQUANEX database.');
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
    setSavedMsg('');
  };

  const initials = String(profile.name || 'LH')
    .split(' ')
    .map((p) => p[0])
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
        <Card className="p-6 lg:col-span-5">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#0B2545] text-lg font-bold text-[#5B9BD5]">
              {initials}
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#0B1C30]">
                {profile.name || 'Locality Head'}
              </h2>
              <p className="text-xs font-medium text-[#134074]">
                Municipal Zone Operations Officer
              </p>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <Badge variant="mint">{profile.role || 'LOCALITY_HEAD'}</Badge>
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
              <span>Assigned Locality: {localityName}</span>
            </div>
            <div className="flex items-center gap-3 text-[#0B1C30]">
              <ShieldCheck className="h-4 w-4 text-[#134074]" />
              <span>
                Status: {profile.isActive !== false ? 'Active Administrative Authority' : 'Inactive'}
              </span>
            </div>
          </div>
        </Card>

        <Card className="p-6 lg:col-span-7">
          <div className="mb-5 flex items-center gap-2">
            <User className="h-5 w-5 text-[#134074]" />
            <div>
              <h3 className="font-display text-base font-bold text-[#0B1C30]">
                Profile &amp; Contact Settings
              </h3>
              <p className="text-xs text-[#0B1C30]/65">
                Update your permitted profile fields (Name &amp; Phone). Email, role, and assigned locality are read-only.
              </p>
            </div>
          </div>

          <form onSubmit={handleSave} className="space-y-4">
            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
                {error}
              </div>
            )}

            {savedMsg && (
              <div className="flex items-center gap-2 rounded-xl border border-[#B7C8E1] bg-[#EAF1FF] px-4 py-3 text-xs font-semibold text-[#134074]">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                {savedMsg}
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
                  className="w-full rounded-xl border border-[#B7C8E1] bg-white px-3.5 py-2.5 text-xs text-[#0B1C30] focus:border-[#0B2545] focus:outline-none"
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
                  className="w-full rounded-xl border border-[#B7C8E1] bg-white px-3.5 py-2.5 text-xs text-[#0B1C30] focus:border-[#0B2545] focus:outline-none"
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
                  className="w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-xs text-slate-600"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#0B1C30]">
                  Assigned Locality (Read-only)
                </label>
                <input
                  type="text"
                  value={localityName}
                  disabled
                  className="w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-xs text-slate-600"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" size="sm" onClick={handleReset}>
                Reset
              </Button>
              <Button type="submit" variant="primary" size="sm" disabled={saving}>
                {saving ? 'Saving...' : 'Save Changes'}
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </DataStateView>
  );
}

export default function LocalityHeadProfilePage() {
  const { user } = useLocalityHeadAuth();

  return (
    <LocalityHeadShell
      activeItemId="profile"
      title="My Profile"
      breadcrumbs={[{ label: 'My Profile' }]}
      headerRightSlot={user?.id ? <Badge variant="ink">Head #{user.id}</Badge> : null}
    >
      <ProfileContent />
    </LocalityHeadShell>
  );
}
