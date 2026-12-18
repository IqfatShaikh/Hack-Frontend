'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Eye, Info, MessageSquarePlus, RefreshCw } from 'lucide-react';
import { Badge, Button, Card, DataStateView, Modal, SearchBar, StatusBadge } from '../../../../components/ui/index.js';
import { AdminShell } from '../../../../features/admin/AdminShell.jsx';
import { useAdminAuth } from '../../../../features/admin/AdminAuthContext.jsx';
import { formatDateShort, formatDateTime } from '../../../../features/admin/adminFormatters.js';
import { incidentService } from '../../../../features/incidents/incidentService.js';
import { getUserErrorMessage } from '../../../../lib/apiError.js';
import {
  createInitialDataState,
  DATA_SOURCE,
  DATA_STATUS,
  toErrorState,
  toLoadingState,
} from '../../../../lib/dataState.js';

const PUBLIC_STATUSES = [
  'NOT_SUBMITTED',
  'SUBMITTED',
  'ACKNOWLEDGED',
  'IN_PROGRESS',
  'RESOLVED',
  'REJECTED',
];

export default function AdminPublicComplaintsPage() {
  const { isAuthenticated } = useAdminAuth();
  const [state, setState] = useState(() =>
    createInitialDataState({ records: [], authorities: [] })
  );
  const [search, setSearch] = useState('');
  const [authorityFilter, setAuthorityFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selected, setSelected] = useState(null);
  const [statusDraft, setStatusDraft] = useState('SUBMITTED');
  const [remarkDraft, setRemarkDraft] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const loadComplaints = useCallback(async () => {
    setState((prev) => toLoadingState(prev));
    try {
      const [compRes, authRes] = await Promise.all([
        incidentService.getMyPublicComplaints(),
        incidentService.getPublicAuthorities(),
      ]);
      const records = compRes?.data?.complaints || [];
      const authorities = authRes?.data?.authorities || [];
      setState({
        status: DATA_STATUS.SUCCESS,
        source: DATA_SOURCE.LIVE,
        data: { records, authorities },
        error: null,
        lastUpdated: new Date().toISOString(),
      });
    } catch (err) {
      setState((prev) => toErrorState(prev, getUserErrorMessage(err)));
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      loadComplaints();
    }
  }, [isAuthenticated, loadComplaints]);

  const records = state.data?.records || [];
  const authorities = state.data?.authorities || [];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      if (authorityFilter !== 'ALL' && r.authorityCode !== authorityFilter) return false;
      if (statusFilter !== 'ALL' && r.submissionStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        (r.externalReferenceNumber || '').toLowerCase().includes(q) ||
        String(r.incidentId || '').includes(q) ||
        (r.authorityCode || '').toLowerCase().includes(q) ||
        (r.locality?.name || '').toLowerCase().includes(q) ||
        (r.user?.name || '').toLowerCase().includes(q)
      );
    });
  }, [authorityFilter, records, search, statusFilter]);

  const handleUpdateStatus = async () => {
    if (!selected) return;
    setSaving(true);
    setMessage('');
    setErrorMsg('');
    try {
      await incidentService.updateComplaintStatus(selected.id, {
        submissionStatus: statusDraft,
        ...(remarkDraft.trim() ? { remarks: remarkDraft.trim() } : {}),
      });
      setMessage(`Complaint #${selected.id} status updated to ${statusDraft}.`);
      setRemarkDraft('');
      setSelected(null);
      await loadComplaints();
    } catch (err) {
      setErrorMsg(getUserErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleAddFollowUp = async () => {
    if (!selected || !remarkDraft.trim()) return;
    setSaving(true);
    setMessage('');
    setErrorMsg('');
    try {
      await incidentService.addComplaintFollowUp(selected.id, remarkDraft.trim());
      setMessage(`Follow-up remark logged for Complaint #${selected.id}.`);
      setRemarkDraft('');
      setSelected(null);
      await loadComplaints();
    } catch (err) {
      setErrorMsg(getUserErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminShell
      activeItemId="public-complaints"
      title="Public Authority Grievance Tracking"
      breadcrumbs={[{ label: 'Public Complaints' }]}
      headerRightSlot={
        <Button variant="secondary" size="sm" onClick={loadComplaints}>
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </Button>
      }
    >
      <DataStateView status={state.status} error={state.error} onRetry={loadComplaints}>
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

        <Card className="mb-6 border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-900">
          <div className="flex items-start gap-2.5">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <span>
              AQUANEX tracks citizen-logged grievance reference numbers for BWSSB, CPGRAMS, BMC, and DJB. Automated third-party portal syncing is not enabled unless an official authority integration is configured.
            </span>
          </div>
        </Card>

        <Card className="p-4">
          <div className="grid gap-3 md:grid-cols-4">
            <SearchBar
              value={search}
              onChange={setSearch}
              placeholder="Search reference ID, citizen, incident, or authority..."
              className="md:col-span-2"
            />
            <select
              value={authorityFilter}
              onChange={(e) => setAuthorityFilter(e.target.value)}
              className="rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-xs text-[#0B1C30]"
            >
              <option value="ALL">All Authorities</option>
              {authorities.map((a) => (
                <option key={a.authorityCode} value={a.authorityCode}>
                  {a.authorityCode}
                </option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-xs text-[#0B1C30]"
            >
              <option value="ALL">All Statuses</option>
              {PUBLIC_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </Card>

        <Card className="mt-6 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#B7C8E1] bg-[#EAF1FF] text-[11px] uppercase tracking-wider text-[#134074]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Record / Reference</th>
                  <th className="px-4 py-3 font-semibold">Authority</th>
                  <th className="px-4 py-3 font-semibold">Citizen &amp; Locality</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Updated</th>
                  <th className="px-4 py-3 text-right font-semibold">Manage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCEAF7]">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-[#38485D]">
                      No public grievance tracking records found.
                    </td>
                  </tr>
                ) : (
                  filtered.map((r) => (
                    <tr key={r.id} className="hover:bg-[#F4F8FC]">
                      <td className="px-4 py-3">
                        <span className="font-mono font-bold text-[#0B2545]">
                          {r.externalReferenceNumber || `PUB-${r.id}`}
                        </span>
                        {r.incidentId && (
                          <p className="text-[11px] text-[#38485D]">Incident INC-{r.incidentId}</p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant="mint">{r.authorityCode}</Badge>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[#0B1C30]">{r.user?.name || 'Citizen'}</p>
                        <p className="text-[11px] text-[#38485D]">
                          {r.locality?.name || (r.localityId ? `Locality #${r.localityId}` : 'General')}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={r.submissionStatus} />
                      </td>
                      <td className="px-4 py-3 text-[#38485D]">{formatDateShort(r.updatedAt)}</td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            setSelected(r);
                            setStatusDraft(r.submissionStatus);
                            setRemarkDraft('');
                          }}
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Review
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </DataStateView>

      <Modal
        isOpen={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={`Grievance Record • ${selected?.authorityCode || ''}`}
      >
        {selected && (
          <div className="space-y-3 text-xs text-[#0B1C30]">
            <p>
              <strong>Reference Number:</strong>{' '}
              {selected.externalReferenceNumber || 'Not yet submitted externally'}
            </p>
            <p>
              <strong>Current Status:</strong> <StatusBadge status={selected.submissionStatus} />
            </p>
            {selected.remarks && (
              <div className="rounded-xl bg-[#F4F8FC] p-3 whitespace-pre-line">
                <strong>Recorded Remarks:</strong>
                <p className="mt-1">{selected.remarks}</p>
              </div>
            )}
            <p className="text-[11px] text-[#38485D]">
              Last updated: {formatDateTime(selected.updatedAt)}
            </p>

            <div>
              <label className="mb-1 block font-semibold">Update Portal Status</label>
              <select
                value={statusDraft}
                onChange={(e) => setStatusDraft(e.target.value)}
                className="w-full rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-[#0B1C30]"
              >
                {PUBLIC_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block font-semibold">Admin Remark / Follow-up Note</label>
              <textarea
                rows={2}
                value={remarkDraft}
                onChange={(e) => setRemarkDraft(e.target.value)}
                placeholder="Enter follow-up log or external portal status update..."
                className="w-full rounded-xl border border-[#B7C8E1] px-3 py-2 text-[#0B1C30]"
              />
            </div>

            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <Button variant="secondary" size="sm" onClick={handleAddFollowUp} disabled={saving || remarkDraft.trim().length < 3}>
                <MessageSquarePlus className="h-3.5 w-3.5" />
                Add Follow-up Only
              </Button>
              <Button variant="primary" size="sm" onClick={handleUpdateStatus} disabled={saving}>
                Save Status Update
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </AdminShell>
  );
}
