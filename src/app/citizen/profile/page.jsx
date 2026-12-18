'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Mail,
  Phone,
  ShieldCheck,
  User,
} from 'lucide-react';
import { Badge, Button, Card, DataStateView } from '../../../components/ui/index.js';
import { useCitizenAuth } from '../../../features/citizen/CitizenAuthContext.jsx';
import { formatDateShort } from '../../../features/citizen/citizenFormatters.js';
import { CitizenShell } from '../../../features/citizen/CitizenShell.jsx';
import { userService } from '../../../features/users/userService.js';
import { getUserErrorMessage } from '../../../lib/apiError.js';
import {
  createInitialDataState,
  DATA_SOURCE,
  DATA_STATUS,
  toErrorState,
  toLoadingState,
  toSuccessState,
} from '../../../lib/dataState.js';

function CitizenProfileContent() {
  const { isAuthenticated, updateCachedUser } = useCitizenAuth();
  const [state, setState] = useState(() =>
    createInitialDataState({ source: DATA_SOURCE.LIVE_API })
  );
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [formError, setFormError] = useState('');
  const [savedMessage, setSavedMessage] = useState('');
  const [saving, setSaving] = useState(false);

  const loadProfile = useCallback(async () => {
    if (!isAuthenticated) return;
    setState((prev) => toLoadingState(prev));
    try {
      const res = await userService.getMyProfile();
      const profile = res?.data?.user;
      if (profile) {
        setName(profile.name || '');
        setPhone(profile.phone || '');
        updateCachedUser(profile);
      }
      setState(toSuccessState(profile, { source: DATA_SOURCE.LIVE_API }));
    } catch (err) {
      setState((prev) => toErrorState(err, prev));
    }
  }, [isAuthenticated, updateCachedUser]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (saving) return;
    setFormError('');
    setSavedMessage('');

    if (!name.trim() || name.trim().length < 2) {
      setFormError('Full name must be at least 2 characters.');
      return;
    }
    if (phone.trim() && !/^\+?[0-9]{7,15}$/.test(phone.trim())) {
      setFormError('Phone number must be 7 to 15 digits (optional leading +).');
      return;
    }

    setSaving(true);
    try {
      const res = await userService.updateMyProfile({
        name: name.trim(),
        phone: phone.trim() ? phone.trim() : null,
      });
      const updated = res?.data?.user;
      if (updated) {
        setState(toSuccessState(updated, { source: DATA_SOURCE.LIVE_API }));
        updateCachedUser(updated);
      }
      setSavedMessage('Profile changes saved to AQUANEX MySQL database.');
    } catch (err) {
      setFormError(getUserErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const profile = state.data;

  const handleReset = () => {
    if (!profile) return;
    setName(profile.name || '');
    setPhone(profile.phone || '');
    setFormError('');
    setSavedMessage('');
  };

  return (
    <DataStateView
      status={state.status === DATA_STATUS.IDLE ? DATA_STATUS.LOADING : state.status}
      error={state.error}
      loadingVariant="card"
      onRetry={loadProfile}
    >
      {profile && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="p-6 lg:col-span-5">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#0B2545] text-lg font-bold text-[#5B9BD5]">
                {(profile.name || 'C')
                  .split(' ')
                  .map((part) => part[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase()}
              </div>
              <div>
                <h2 className="text-lg font-bold text-[#0B1C30]">{profile.name}</h2>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <Badge variant="mint">{profile.role}</Badge>
                  <span className="text-xs text-[#0B1C30]/65">
                    Joined {formatDateShort(profile.createdAt)}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-6 space-y-3 border-t border-[#B7C8E1] pt-5 text-xs">
              <div className="flex items-center gap-3 text-[#0B1C30]">
                <Mail className="h-4 w-4 text-[#134074]" />
                <span>{profile.email}</span>
              </div>
              <div className="flex items-center gap-3 text-[#0B1C30]">
                <Phone className="h-4 w-4 text-[#134074]" />
                <span>{profile.phone || 'Not provided'}</span>
              </div>
            </div>

            <div className="mt-6 rounded-xl border border-[#B7C8E1] bg-[#EAF1FF] p-4">
              <div className="flex items-center gap-2 text-xs font-bold text-[#134074]">
                <ShieldCheck className="h-4 w-4" />
                Assigned Water Zone
              </div>
              <p className="mt-1 text-sm font-bold text-[#0B1C30]">
                {profile.locality?.name || 'Not assigned to a locality'}
              </p>
              <p className="mt-2 text-[11px] text-[#0B1C30]/60">
                Locality assignments and account roles can only be modified by system administrators.
              </p>
            </div>
          </Card>

          <Card className="p-6 lg:col-span-7">
            <div className="mb-5 flex items-center gap-2">
              <User className="h-5 w-5 text-[#134074]" />
              <div>
                <h2 className="text-base font-bold text-[#0B1C30]">
                  Update Permitted Contact Details
                </h2>
                <p className="text-xs text-[#0B1C30]/65">
                  Updates your live MySQL profile (name &amp; phone only per PATCH /api/v1/users/me)
                </p>
              </div>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              {formError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                  {formError}
                </div>
              )}

              {savedMessage && (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-700">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>{savedMessage}</span>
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
                    className="w-full rounded-xl border border-[#B7C8E1] bg-white px-3.5 py-2.5 text-xs text-[#0B1C30]"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#0B1C30]">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+919000000006"
                    className="w-full rounded-xl border border-[#B7C8E1] bg-white px-3.5 py-2.5 text-xs text-[#0B1C30]"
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
                    Registered Locality (Read-only)
                  </label>
                  <input
                    type="text"
                    value={profile.locality?.name || 'Unassigned'}
                    disabled
                    className="w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-xs text-slate-600"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
                <Button type="button" variant="ghost" size="sm" onClick={handleReset}>
                  Reset Changes
                </Button>
                <Button type="submit" variant="primary" size="sm" disabled={saving}>
                  {saving ? 'Saving...' : 'Save Profile Changes'}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </DataStateView>
  );
}

export default function CitizenProfilePage() {
  return (
    <CitizenShell
      activeItemId="profile"
      title="My Profile"
      breadcrumbs={[{ label: 'My Profile' }]}
      headerRightSlot={<Badge variant="ink">CITIZEN</Badge>}
    >
      <CitizenProfileContent />
    </CitizenShell>
  );
}
