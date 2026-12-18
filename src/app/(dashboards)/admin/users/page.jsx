'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Eye, Plus, RefreshCw, ShieldCheck, UserCheck, UserX, Users } from 'lucide-react';
import { StatCard } from '../../../../components/dashboard/index.js';
import { Badge, Button, Card, DataStateView, Modal, Pagination, SearchBar, StatusBadge } from '../../../../components/ui/index.js';
import { AdminShell } from '../../../../features/admin/AdminShell.jsx';
import { useAdminAuth } from '../../../../features/admin/AdminAuthContext.jsx';
import { normalizeAdminUser } from '../../../../features/admin/adminFormatters.js';
import { userService } from '../../../../features/users/userService.js';
import { getUserErrorMessage } from '../../../../lib/apiError.js';
import {
  createInitialDataState,
  DATA_SOURCE,
  DATA_STATUS,
  toErrorState,
  toLoadingState,
} from '../../../../lib/dataState.js';

const PASSWORD_POLICY_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;

export default function AdminUsersPage() {
  const { user: currentUser, isAuthenticated } = useAdminAuth();
  const [state, setState] = useState(() =>
    createInitialDataState({ users: [], localities: [] })
  );

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [localityFilter, setLocalityFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);

  const [showCreate, setShowCreate] = useState(false);
  const [confirmToggle, setConfirmToggle] = useState(null);
  const [actionError, setActionError] = useState('');
  const [actionMessage, setActionMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    role: 'GROUND_TEAM',
    localityId: '',
    password: '',
  });

  const loadData = useCallback(async () => {
    setState((prev) => toLoadingState(prev));
    try {
      const [usersRes, locRes] = await Promise.all([
        userService.listUsers(),
        userService.listLocalities(),
      ]);
      const users = (usersRes?.data?.users || []).map(normalizeAdminUser);
      const localities = locRes?.data?.localities || [];
      setState({
        status: DATA_STATUS.SUCCESS,
        source: DATA_SOURCE.LIVE,
        data: { users, localities },
        error: null,
        lastUpdated: new Date().toISOString(),
      });
    } catch (err) {
      setState((prev) => toErrorState(prev, getUserErrorMessage(err)));
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      loadData();
    }
  }, [isAuthenticated, loadData]);

  const users = state.data?.users || [];
  const localities = state.data?.localities || [];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== 'ALL' && u.role !== roleFilter) return false;
      if (localityFilter !== 'ALL' && String(u.localityId ?? '') !== String(localityFilter)) {
        return false;
      }
      if (statusFilter === 'ACTIVE' && !u.isActive) return false;
      if (statusFilter === 'INACTIVE' && u.isActive) return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.phone.toLowerCase().includes(q) ||
        u.userCode.toLowerCase().includes(q)
      );
    });
  }, [localityFilter, roleFilter, search, statusFilter, users]);

  const pageSize = 8;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setActionError('');
    setActionMessage('');

    if (!form.name.trim() || !form.email.trim()) {
      setActionError('Name and email are required.');
      return;
    }
    if (!PASSWORD_POLICY_REGEX.test(form.password)) {
      setActionError(
        'Password must be at least 8 characters and include uppercase, lowercase, and a number.'
      );
      return;
    }
    const requiresLocality = form.role === 'LOCALITY_HEAD' || form.role === 'GROUND_TEAM';
    if (requiresLocality && !form.localityId) {
      setActionError('Locality assignment is required for LOCALITY_HEAD and GROUND_TEAM accounts.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
        role: form.role,
        ...(form.phone.trim() ? { phone: form.phone.trim() } : {}),
        ...(form.localityId ? { localityId: Number(form.localityId) } : {}),
      };
      const res = await userService.createUser(payload);
      const created = res?.data?.user;
      setShowCreate(false);
      setForm({
        name: '',
        email: '',
        phone: '',
        role: 'GROUND_TEAM',
        localityId: '',
        password: '',
      });
      setActionMessage(`Account created for ${created?.email || payload.email}.`);
      await loadData();
    } catch (err) {
      setActionError(getUserErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const confirmStatusChange = async () => {
    if (!confirmToggle) return;
    setSubmitting(true);
    setActionError('');
    try {
      await userService.updateUserStatus(confirmToggle.id, !confirmToggle.isActive);
      setActionMessage(
        `${confirmToggle.name} has been ${!confirmToggle.isActive ? 'activated' : 'deactivated'}.`
      );
      setConfirmToggle(null);
      await loadData();
    } catch (err) {
      setActionError(getUserErrorMessage(err));
      setConfirmToggle(null);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AdminShell
      activeItemId="users"
      title="User & Role Administration"
      breadcrumbs={[{ label: 'User Management' }]}
      headerRightSlot={
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={loadData}>
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              setActionError('');
              setShowCreate(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Create User
          </Button>
        </div>
      }
    >
      <DataStateView status={state.status} error={state.error} onRetry={loadData}>
        {actionMessage && (
          <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900">
            {actionMessage}
          </div>
        )}
        {actionError && !showCreate && (
          <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-900">
            {actionError}
          </div>
        )}

        <section className="grid grid-cols-2 gap-4 lg:grid-cols-5">
          <StatCard label="Total Accounts" value={users.length} icon={Users} />
          <StatCard label="Citizens" value={users.filter((u) => u.role === 'CITIZEN').length} icon={Users} />
          <StatCard
            label="Locality Heads"
            value={users.filter((u) => u.role === 'LOCALITY_HEAD').length}
            icon={ShieldCheck}
          />
          <StatCard
            label="Ground Team"
            value={users.filter((u) => u.role === 'GROUND_TEAM').length}
            icon={UserCheck}
          />
          <StatCard
            label="Inactive Accounts"
            value={users.filter((u) => !u.isActive).length}
            icon={UserX}
          />
        </section>

        {/* Role quick tabs + Filters */}
        <Card className="mt-6 p-4">
          <div className="mb-3 flex flex-wrap gap-2">
            {['ALL', 'CITIZEN', 'LOCALITY_HEAD', 'GROUND_TEAM', 'ADMIN'].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => {
                  setRoleFilter(r);
                  setPage(1);
                }}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  roleFilter === r
                    ? 'bg-[#0B2545] text-white'
                    : 'border border-[#B7C8E1] bg-white text-[#0B1C30] hover:bg-[#EAF1FF]'
                }`}
              >
                {r === 'ALL' ? 'All Roles' : r.replace(/_/g, ' ')}
              </button>
            ))}
          </div>

          <div className="grid gap-3 md:grid-cols-4">
            <SearchBar
              value={search}
              onChange={(val) => {
                setSearch(val);
                setPage(1);
              }}
              placeholder="Search name, email, phone, or ID..."
              className="md:col-span-2"
            />
            <select
              aria-label="Filter by locality"
              value={localityFilter}
              onChange={(e) => {
                setLocalityFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-xs text-[#0B1C30]"
            >
              <option value="ALL">All Localities</option>
              {localities.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-xs text-[#0B1C30]"
            >
              <option value="ALL">All Account Statuses</option>
              <option value="ACTIVE">ACTIVE</option>
              <option value="INACTIVE">INACTIVE</option>
            </select>
          </div>
        </Card>

        {/* Users Table */}
        <Card className="mt-6 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#B7C8E1] bg-[#EAF1FF] text-[11px] uppercase tracking-wider text-[#134074]">
                <tr>
                  <th className="px-4 py-3 font-semibold">User ID</th>
                  <th className="px-4 py-3 font-semibold">Name &amp; Contact</th>
                  <th className="px-4 py-3 font-semibold">Role</th>
                  <th className="px-4 py-3 font-semibold">Assigned Locality</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Created</th>
                  <th className="px-4 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCEAF7]">
                {paged.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-[#38485D]">
                      No matching users found in MySQL.
                    </td>
                  </tr>
                ) : (
                  paged.map((u) => {
                    const isSelf = Number(currentUser?.id) === Number(u.id);
                    return (
                      <tr key={u.id} className="hover:bg-[#F4F8FC]">
                        <td className="px-4 py-3 font-mono font-bold text-[#0B2545]">
                          {u.userCode}
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-[#0B1C30]">
                            {u.name} {isSelf && <Badge variant="teal">You</Badge>}
                          </p>
                          <p className="text-[11px] text-[#38485D]">{u.email}</p>
                          {u.phone !== '—' && <p className="text-[11px] text-[#38485D]">{u.phone}</p>}
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant={u.role === 'ADMIN' ? 'navy' : 'mint'}>
                            {u.role}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-[#0B1C30]">{u.localityName}</td>
                        <td className="px-4 py-3">
                          <StatusBadge status={u.statusLabel} />
                        </td>
                        <td className="px-4 py-3 text-[#38485D]">{u.createdDate}</td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-2">
                            <Link href={`/admin/users/${u.id}`}>
                              <Button variant="secondary" size="sm">
                                <Eye className="h-3.5 w-3.5" />
                                Manage
                              </Button>
                            </Link>
                            {!isSelf && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setConfirmToggle(u)}
                              >
                                {u.isActive ? 'Deactivate' : 'Activate'}
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
          <div className="border-t border-[#DCEAF7] px-4 py-3">
            <Pagination
              currentPage={safePage}
              totalPages={totalPages}
              onPageChange={setPage}
            />
          </div>
        </Card>
      </DataStateView>

      {/* Create User Modal */}
      <Modal
        isOpen={showCreate}
        onClose={() => setShowCreate(false)}
        title="Create Privileged or Citizen Account"
      >
        <form onSubmit={handleCreateUser} className="space-y-3 text-xs">
          {actionError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-rose-800">
              {actionError}
            </div>
          )}
          <div>
            <label className="mb-1 block font-semibold text-[#0B1C30]">Full Name</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              required
              className="w-full rounded-xl border border-[#B7C8E1] px-3 py-2 text-[#0B1C30]"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-semibold text-[#0B1C30]">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                required
                className="w-full rounded-xl border border-[#B7C8E1] px-3 py-2 text-[#0B1C30]"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold text-[#0B1C30]">Phone (optional)</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                className="w-full rounded-xl border border-[#B7C8E1] px-3 py-2 text-[#0B1C30]"
              />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-semibold text-[#0B1C30]">Role</label>
              <select
                value={form.role}
                onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))}
                className="w-full rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-[#0B1C30]"
              >
                <option value="GROUND_TEAM">GROUND_TEAM</option>
                <option value="LOCALITY_HEAD">LOCALITY_HEAD</option>
                <option value="CITIZEN">CITIZEN</option>
                <option value="ADMIN">ADMIN</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block font-semibold text-[#0B1C30]">
                Locality {form.role === 'LOCALITY_HEAD' || form.role === 'GROUND_TEAM' ? '(Required)' : '(Optional)'}
              </label>
              <select
                value={form.localityId}
                onChange={(e) => setForm((p) => ({ ...p, localityId: e.target.value }))}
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
          </div>
          <div>
            <label className="mb-1 block font-semibold text-[#0B1C30]">
              Initial Password (min 8 chars, upper + lower + number)
            </label>
            <input
              type="password"
              value={form.password}
              onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
              required
              className="w-full rounded-xl border border-[#B7C8E1] px-3 py-2 text-[#0B1C30]"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" size="sm" onClick={() => setShowCreate(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" disabled={submitting}>
              {submitting ? 'Creating...' : 'Create Account'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Activate / Deactivate Confirm Modal */}
      <Modal
        isOpen={Boolean(confirmToggle)}
        onClose={() => setConfirmToggle(null)}
        title={confirmToggle?.isActive ? 'Deactivate User Account' : 'Activate User Account'}
      >
        {confirmToggle && (
          <div className="space-y-4 text-xs text-[#0B1C30]">
            <p>
              Are you sure you want to{' '}
              <strong>{confirmToggle.isActive ? 'deactivate' : 'activate'}</strong>{' '}
              <strong>{confirmToggle.name}</strong> ({confirmToggle.email})?
              {confirmToggle.isActive &&
                ' Deactivating revokes refresh tokens and blocks sign-in.'}
            </p>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" size="sm" onClick={() => setConfirmToggle(null)}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" onClick={confirmStatusChange} disabled={submitting}>
                {submitting ? 'Updating...' : 'Confirm'}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </AdminShell>
  );
}
