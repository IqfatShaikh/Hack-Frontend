'use client';

import { use, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, KeyRound, Save, ShieldCheck, UserCheck, UserX } from 'lucide-react';
import { Badge, Button, Card, DataStateView, Modal, StatusBadge } from '../../../../../components/ui/index.js';
import { AdminShell } from '../../../../../features/admin/AdminShell.jsx';
import { useAdminAuth } from '../../../../../features/admin/AdminAuthContext.jsx';
import { normalizeAdminUser } from '../../../../../features/admin/adminFormatters.js';
import { userService } from '../../../../../features/users/userService.js';
import { getUserErrorMessage } from '../../../../../lib/apiError.js';
import {
  createInitialDataState,
  DATA_SOURCE,
  DATA_STATUS,
  toErrorState,
  toLoadingState,
} from '../../../../../lib/dataState.js';

export default function AdminUserDetailPage({ params }) {
  const { id } = use(params);
  const { user: currentUser, isAuthenticated } = useAdminAuth();

  const [state, setState] = useState(() =>
    createInitialDataState({ account: null, localities: [] })
  );
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [localityId, setLocalityId] = useState('');
  const [nextRole, setNextRole] = useState('CITIZEN');
  const [roleLocalityId, setRoleLocalityId] = useState('');

  const [message, setMessage] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [saving, setSaving] = useState(false);
  const [showStatusConfirm, setShowStatusConfirm] = useState(false);

  const loadAccount = useCallback(async ({ silent = false } = {}) => {
    if (!silent) {
      setState((prev) => toLoadingState(prev));
    }
    try {
      const [userRes, locRes] = await Promise.all([
        userService.getUserById(id),
        userService.listLocalities(),
      ]);
      const account = normalizeAdminUser(userRes?.data?.user);
      const localities = locRes?.data?.localities || [];
      setName(account?.name || '');
      setPhone(account?.phone === '—' ? '' : account?.phone || '');
      setLocalityId(account?.localityId ? String(account.localityId) : '');
      setNextRole(account?.role || 'CITIZEN');
      setRoleLocalityId(account?.localityId ? String(account.localityId) : '');

      setState({
        status: DATA_STATUS.SUCCESS,
        source: DATA_SOURCE.LIVE,
        data: { account, localities },
        error: null,
        lastUpdated: new Date().toISOString(),
      });
    } catch (err) {
      setState((prev) => toErrorState(err, prev));
    }
  }, [id]);

  useEffect(() => {
    if (isAuthenticated && id) {
      loadAccount();
    }
  }, [id, isAuthenticated, loadAccount]);

  const account = state.data?.account;
  const localities = state.data?.localities || [];
  const isSelf = Number(currentUser?.id) === Number(account?.id);

  const syncUpdatedAccount = useCallback((rawUser) => {
    if (!rawUser) return;
    const updated = normalizeAdminUser(rawUser);
    setName(updated?.name || '');
    setPhone(updated?.phone === '—' ? '' : updated?.phone || '');
    setLocalityId(updated?.localityId ? String(updated.localityId) : '');
    setNextRole(updated?.role || 'CITIZEN');
    setRoleLocalityId(updated?.localityId ? String(updated.localityId) : '');
    setState((prev) => ({
      ...prev,
      status: DATA_STATUS.SUCCESS,
      data: { ...(prev.data || {}), account: updated },
      error: null,
      lastUpdated: new Date().toISOString(),
    }));
  }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!account) return;
    setMessage('');
    setErrorMsg('');

    const trimmedName = name.trim();
    if (trimmedName.length < 2) {
      setErrorMsg('Full name must be at least 2 characters.');
      return;
    }

    const cleanedPhone = phone.replace(/[\s()-]/g, '').trim();
    if (cleanedPhone && !/^\+?[0-9]{7,15}$/.test(cleanedPhone)) {
      setErrorMsg('Phone number must be 7 to 15 digits (optional leading +).');
      return;
    }

    const parsedLocalityId = localityId ? Number(localityId) : null;
    if (
      (account.role === 'LOCALITY_HEAD' || account.role === 'GROUND_TEAM') &&
      !parsedLocalityId
    ) {
      setErrorMsg(`Assigned Locality is required for ${account.role} accounts.`);
      return;
    }

    setSaving(true);
    try {
      const res = await userService.updateUser(account.id, {
        name: trimmedName,
        phone: cleanedPhone || null,
        localityId: parsedLocalityId,
      });
      if (res?.data?.user) {
        syncUpdatedAccount(res.data.user);
      } else {
        await loadAccount({ silent: true });
      }
      setMessage('User details updated successfully.');
    } catch (err) {
      setErrorMsg(getUserErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleRoleChange = async (e) => {
    e.preventDefault();
    if (!account || isSelf) return;
    setMessage('');
    setErrorMsg('');

    const effectiveLocalityId = roleLocalityId
      ? Number(roleLocalityId)
      : (nextRole === 'LOCALITY_HEAD' || nextRole === 'GROUND_TEAM') && localityId
        ? Number(localityId)
        : null;

    const requiresLoc = nextRole === 'LOCALITY_HEAD' || nextRole === 'GROUND_TEAM';
    if (requiresLoc && !effectiveLocalityId) {
      setErrorMsg('Assign a target locality before setting role to LOCALITY_HEAD or GROUND_TEAM.');
      return;
    }

    setSaving(true);
    try {
      const res = await userService.updateUserRole(account.id, {
        role: nextRole,
        localityId: effectiveLocalityId,
      });
      if (res?.data?.user) {
        syncUpdatedAccount(res.data.user);
      } else {
        await loadAccount({ silent: true });
      }
      setMessage(`User role updated to ${nextRole}.`);
    } catch (err) {
      setErrorMsg(getUserErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async () => {
    if (!account) return;
    setSaving(true);
    setMessage('');
    setErrorMsg('');
    try {
      await userService.updateUserStatus(account.id, !account.isActive);
      setShowStatusConfirm(false);
      setMessage(`Account ${!account.isActive ? 'activated' : 'deactivated'}.`);
      await loadAccount();
    } catch (err) {
      setErrorMsg(getUserErrorMessage(err));
      setShowStatusConfirm(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminShell
      activeItemId="users"
      title={account ? `User • ${account.name}` : `User #${id}`}
      breadcrumbs={[
        { label: 'User Management', href: '/admin/users' },
        { label: `USR-${id}` },
      ]}
      headerRightSlot={
        <Link href="/admin/users">
          <Button variant="secondary" size="sm">
            <ArrowLeft className="h-4 w-4" />
            All Users
          </Button>
        </Link>
      }
    >
      <DataStateView status={state.status} error={state.error} onRetry={loadAccount}>
        {account && (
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
              <Card className="p-6 lg:col-span-7">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#134074]">{account.userCode}</span>
                    <Badge variant="mint">{account.role}</Badge>
                    {isSelf && <Badge variant="teal">Current Admin</Badge>}
                  </div>
                  <StatusBadge status={account.statusLabel} />
                </div>

                <form onSubmit={handleSaveProfile} className="mt-5 space-y-4 text-xs">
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
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block font-semibold text-[#0B1C30]">Email (Read-Only)</label>
                      <input
                        type="email"
                        value={account.email}
                        disabled
                        className="w-full rounded-xl border border-[#DCEAF7] bg-[#F4F8FC] px-3 py-2 text-[#38485D]"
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
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-[#0B1C30]">Assigned Locality</label>
                    <select
                      value={localityId}
                      onChange={(e) => setLocalityId(e.target.value)}
                      className="w-full rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-[#0B1C30]"
                    >
                      <option value="">None / Platform-Wide</option>
                      {localities.map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                    <span className="text-[11px] text-[#38485D]">
                      Created {account.createdDate} • Updated {account.updatedAtFormatted}
                    </span>
                    <Button type="submit" variant="primary" size="sm" disabled={saving}>
                      <Save className="h-4 w-4" />
                      {saving ? 'Saving...' : 'Save Changes'}
                    </Button>
                  </div>
                </form>
              </Card>

              <div className="space-y-6 lg:col-span-5">
                <Card className="p-6 text-xs">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-[#134074]" />
                    <h3 className="font-display text-sm font-bold text-[#0B1C30]">
                      Controlled Role Assignment
                    </h3>
                  </div>
                  <form onSubmit={handleRoleChange} className="mt-4 space-y-3">
                    <div>
                      <label className="mb-1 block font-semibold text-[#0B1C30]">Role</label>
                      <select
                        value={nextRole}
                        onChange={(e) => setNextRole(e.target.value)}
                        disabled={isSelf}
                        className="w-full rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-[#0B1C30]"
                      >
                        <option value="CITIZEN">CITIZEN</option>
                        <option value="GROUND_TEAM">GROUND_TEAM</option>
                        <option value="LOCALITY_HEAD">LOCALITY_HEAD</option>
                        <option value="ADMIN">ADMIN</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block font-semibold text-[#0B1C30]">Target Locality</label>
                      <select
                        value={roleLocalityId}
                        onChange={(e) => setRoleLocalityId(e.target.value)}
                        disabled={isSelf}
                        className="w-full rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-[#0B1C30]"
                      >
                        <option value="">Platform-Wide / Unassigned</option>
                        {localities.map((l) => (
                          <option key={l.id} value={l.id}>
                            {l.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <Button type="submit" variant="secondary" size="sm" disabled={saving || isSelf}>
                      Update Role Assignment
                    </Button>
                    {isSelf && (
                      <p className="text-[11px] text-[#38485D]">
                        Administrators cannot alter their own active role or status.
                      </p>
                    )}
                  </form>
                </Card>

                <Card className="p-6 text-xs">
                  <h3 className="font-display text-sm font-bold text-[#0B1C30]">
                    Account Status &amp; Security
                  </h3>
                  <p className="mt-2 text-[#38485D]">
                    Password hashes and refresh tokens are strictly omitted. For self-service password rotation, use your own Profile settings.
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {!isSelf && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setShowStatusConfirm(true)}
                      >
                        {account.isActive ? (
                          <>
                            <UserX className="h-4 w-4" /> Deactivate Account
                          </>
                        ) : (
                          <>
                            <UserCheck className="h-4 w-4" /> Activate Account
                          </>
                        )}
                      </Button>
                    )}
                    {isSelf && (
                      <Link href="/admin/profile">
                        <Button variant="secondary" size="sm">
                          <KeyRound className="h-4 w-4" />
                          Change Own Password
                        </Button>
                      </Link>
                    )}
                  </div>
                </Card>
              </div>
            </div>
          </div>
        )}
      </DataStateView>

      <Modal
        isOpen={showStatusConfirm}
        onClose={() => setShowStatusConfirm(false)}
        title={account?.isActive ? 'Confirm Account Deactivation' : 'Confirm Account Activation'}
      >
        <div className="space-y-4 text-xs text-[#0B1C30]">
          <p>
            Confirm updating account status for <strong>{account?.name}</strong> to{' '}
            <strong>{account?.isActive ? 'INACTIVE' : 'ACTIVE'}</strong>?
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={() => setShowStatusConfirm(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handleToggleStatus} disabled={saving}>
              {saving ? 'Updating...' : 'Confirm'}
            </Button>
          </div>
        </div>
      </Modal>
    </AdminShell>
  );
}
