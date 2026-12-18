'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Building2, Edit3, Eye, Plus, RefreshCw, ShieldCheck, UserCheck } from 'lucide-react';
import { StatCard } from '../../../../components/dashboard/index.js';
import { Badge, Button, Card, DataStateView, Modal, SearchBar } from '../../../../components/ui/index.js';
import { AdminShell } from '../../../../features/admin/AdminShell.jsx';
import { useAdminAuth } from '../../../../features/admin/AdminAuthContext.jsx';
import { normalizeAdminLocality } from '../../../../features/admin/adminFormatters.js';
import { userService } from '../../../../features/users/userService.js';
import { getUserErrorMessage } from '../../../../lib/apiError.js';
import {
  createInitialDataState,
  DATA_SOURCE,
  DATA_STATUS,
  toErrorState,
  toLoadingState,
} from '../../../../lib/dataState.js';

export default function AdminLocalitiesPage() {
  const { isAuthenticated } = useAdminAuth();
  const [state, setState] = useState(() =>
    createInitialDataState({ localities: [], heads: [] })
  );
  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [editingLocality, setEditingLocality] = useState(null);
  const [assigningLocality, setAssigningLocality] = useState(null);

  const [nameInput, setNameInput] = useState('');
  const [descInput, setDescInput] = useState('');
  const [selectedHeadId, setSelectedHeadId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const loadData = useCallback(async () => {
    setState((prev) => toLoadingState(prev));
    try {
      const [locRes, headRes] = await Promise.all([
        userService.listLocalities(),
        userService.listUsers({ role: 'LOCALITY_HEAD' }),
      ]);
      const localities = (locRes?.data?.localities || []).map(normalizeAdminLocality);
      const heads = headRes?.data?.users || [];
      setState({
        status: DATA_STATUS.SUCCESS,
        source: DATA_SOURCE.LIVE,
        data: { localities, heads },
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

  const localities = state.data?.localities || [];
  const heads = state.data?.heads || [];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return localities;
    return localities.filter(
      (l) =>
        l.name.toLowerCase().includes(q) ||
        l.description.toLowerCase().includes(q) ||
        l.headName.toLowerCase().includes(q) ||
        l.localityCode.toLowerCase().includes(q)
    );
  }, [localities, search]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg('');
    setMessage('');
    try {
      await userService.createLocality({
        name: nameInput.trim(),
        description: descInput.trim(),
      });
      setShowCreate(false);
      setNameInput('');
      setDescInput('');
      setMessage('Locality created successfully.');
      await loadData();
    } catch (err) {
      setErrorMsg(getUserErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!editingLocality) return;
    setSubmitting(true);
    setErrorMsg('');
    setMessage('');
    try {
      await userService.updateLocality(editingLocality.id, {
        name: nameInput.trim(),
        description: descInput.trim(),
      });
      setEditingLocality(null);
      setMessage('Locality updated successfully.');
      await loadData();
    } catch (err) {
      setErrorMsg(getUserErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleAssignHead = async (e) => {
    e.preventDefault();
    if (!assigningLocality) return;
    setSubmitting(true);
    setErrorMsg('');
    setMessage('');
    try {
      const headId = selectedHeadId ? Number(selectedHeadId) : null;
      await userService.assignLocalityHead(assigningLocality.id, headId);
      setAssigningLocality(null);
      setMessage('Locality Head assignment updated.');
      await loadData();
    } catch (err) {
      setErrorMsg(getUserErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AdminShell
      activeItemId="localities"
      title="Locality & Locality Head Management"
      breadcrumbs={[{ label: 'Locality Management' }]}
      headerRightSlot={
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={loadData}>
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              setNameInput('');
              setDescInput('');
              setErrorMsg('');
              setShowCreate(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Add Locality
          </Button>
        </div>
      }
    >
      <DataStateView status={state.status} error={state.error} onRetry={loadData}>
        {message && (
          <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900">
            {message}
          </div>
        )}
        {errorMsg && (
          <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-900">
            {errorMsg}
          </div>
        )}

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard label="Total Localities" value={localities.length} icon={Building2} />
          <StatCard
            label="With Assigned Head"
            value={localities.filter((l) => Boolean(l.headId)).length}
            icon={ShieldCheck}
          />
          <StatCard
            label="Total Locality Heads"
            value={heads.length}
            subtitle="Manage accounts in Users"
            icon={UserCheck}
          />
        </section>

        <Card className="mt-6 p-4">
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="Search locality name, description, or Locality Head..."
          />
        </Card>

        <section className="mt-6 grid gap-5 md:grid-cols-2">
          {filtered.length === 0 ? (
            <Card className="p-8 text-center text-xs text-[#38485D] md:col-span-2">
              No localities found matching your filter.
            </Card>
          ) : (
            filtered.map((loc) => (
              <Card key={loc.id} className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-xs font-bold text-[#134074]">{loc.localityCode}</span>
                    <h3 className="mt-0.5 font-display text-base font-bold text-[#0B1C30]">
                      {loc.name}
                    </h3>
                  </div>
                  <Badge variant={loc.headId ? 'mint' : 'slate'}>
                    {loc.headId ? `Head: ${loc.headName}` : 'Unassigned Head'}
                  </Badge>
                </div>

                <p className="mt-2 text-xs text-[#38485D]">
                  {loc.description || 'No municipal description recorded.'}
                </p>

                <div className="mt-4 grid grid-cols-4 gap-2 rounded-xl border border-[#DCEAF7] bg-[#F4F8FC] p-3 text-center text-xs">
                  <div>
                    <p className="text-[10px] text-[#38485D]">Users</p>
                    <p className="font-bold text-[#0B1C30]">{loc.usersCount}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-[#38485D]">Incidents</p>
                    <p className="font-bold text-[#0B1C30]">{loc.incidentsCount}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-[#38485D]">Sensors</p>
                    <p className="font-bold text-[#0B1C30]">{loc.sensorsCount}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-[#38485D]">Tankers</p>
                    <p className="font-bold text-[#0B1C30]">{loc.tankersCount}</p>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <Link href={`/admin/localities/${loc.id}`}>
                    <Button variant="primary" size="sm">
                      <Eye className="h-3.5 w-3.5" />
                      Inspect Locality
                    </Button>
                  </Link>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setEditingLocality(loc);
                      setNameInput(loc.name);
                      setDescInput(loc.description);
                    }}
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setAssigningLocality(loc);
                      setSelectedHeadId(loc.headId ? String(loc.headId) : '');
                    }}
                  >
                    Assign Head
                  </Button>
                </div>
              </Card>
            ))
          )}
        </section>
      </DataStateView>

      {/* Create Locality Modal */}
      <Modal isOpen={showCreate} onClose={() => setShowCreate(false)} title="Create New Locality">
        <form onSubmit={handleCreate} className="space-y-3 text-xs">
          <div>
            <label className="mb-1 block font-semibold text-[#0B1C30]">Locality Name</label>
            <input
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              required
              className="w-full rounded-xl border border-[#B7C8E1] px-3 py-2 text-[#0B1C30]"
            />
          </div>
          <div>
            <label className="mb-1 block font-semibold text-[#0B1C30]">Description</label>
            <textarea
              rows={3}
              value={descInput}
              onChange={(e) => setDescInput(e.target.value)}
              className="w-full rounded-xl border border-[#B7C8E1] px-3 py-2 text-[#0B1C30]"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" size="sm" onClick={() => setShowCreate(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" disabled={submitting}>
              {submitting ? 'Creating...' : 'Create Locality'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Edit Locality Modal */}
      <Modal
        isOpen={Boolean(editingLocality)}
        onClose={() => setEditingLocality(null)}
        title={`Edit ${editingLocality?.name || 'Locality'}`}
      >
        <form onSubmit={handleUpdate} className="space-y-3 text-xs">
          <div>
            <label className="mb-1 block font-semibold text-[#0B1C30]">Locality Name</label>
            <input
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              required
              className="w-full rounded-xl border border-[#B7C8E1] px-3 py-2 text-[#0B1C30]"
            />
          </div>
          <div>
            <label className="mb-1 block font-semibold text-[#0B1C30]">Description</label>
            <textarea
              rows={3}
              value={descInput}
              onChange={(e) => setDescInput(e.target.value)}
              className="w-full rounded-xl border border-[#B7C8E1] px-3 py-2 text-[#0B1C30]"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" size="sm" onClick={() => setEditingLocality(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" disabled={submitting}>
              {submitting ? 'Saving...' : 'Save Locality'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Assign Locality Head Modal */}
      <Modal
        isOpen={Boolean(assigningLocality)}
        onClose={() => setAssigningLocality(null)}
        title={`Assign Locality Head • ${assigningLocality?.name || ''}`}
      >
        <form onSubmit={handleAssignHead} className="space-y-3 text-xs">
          <div>
            <label className="mb-1 block font-semibold text-[#0B1C30]">Select Locality Head</label>
            <select
              value={selectedHeadId}
              onChange={(e) => setSelectedHeadId(e.target.value)}
              className="w-full rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-[#0B1C30]"
            >
              <option value="">Unassign Locality Head</option>
              {heads.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.name} ({h.email})
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" size="sm" onClick={() => setAssigningLocality(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" disabled={submitting}>
              {submitting ? 'Updating...' : 'Confirm Assignment'}
            </Button>
          </div>
        </form>
      </Modal>
    </AdminShell>
  );
}
