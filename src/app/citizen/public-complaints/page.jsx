'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ExternalLink,
  FileCheck2,
  Landmark,
  MessageSquarePlus,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  DataStateView,
  StatusBadge,
} from '../../../components/ui/index.js';
import { useCitizenAuth } from '../../../features/citizen/CitizenAuthContext.jsx';
import { formatDateTime } from '../../../features/citizen/citizenFormatters.js';
import { CitizenShell } from '../../../features/citizen/CitizenShell.jsx';
import { getIncidentCategoryLabel } from '../../../features/incidents/incidentCategoryMapper.js';
import { incidentService } from '../../../features/incidents/incidentService.js';
import { getUserErrorMessage } from '../../../lib/apiError.js';
import {
  createInitialDataState,
  DATA_SOURCE,
  DATA_STATUS,
  toErrorState,
  toLoadingState,
  toSuccessState,
} from '../../../lib/dataState.js';

const EXTERNAL_STATUS_OPTIONS = [
  'NOT_SUBMITTED',
  'SUBMITTED',
  'ACKNOWLEDGED',
  'IN_PROGRESS',
  'RESOLVED',
  'REJECTED',
];

function CitizenPublicComplaintsContent() {
  const { isAuthenticated } = useCitizenAuth();
  const [state, setState] = useState(() =>
    createInitialDataState({
      data: { authorities: [], complaints: [], myIncidents: [] },
      source: DATA_SOURCE.LIVE_API,
    })
  );
  const [selectedIncidentId, setSelectedIncidentId] = useState('');
  const [selectedAuthorityCode, setSelectedAuthorityCode] = useState('BWSSB');
  const [referenceNumber, setReferenceNumber] = useState('');
  const [initialRemark, setInitialRemark] = useState('');
  const [followUpDrafts, setFollowUpDrafts] = useState({});
  const [formError, setFormError] = useState('');
  const [savedNotice, setSavedNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    if (!isAuthenticated) return;
    setState((prev) => toLoadingState(prev));
    try {
      const [authRes, listRes, incRes] = await Promise.all([
        incidentService.getPublicAuthorities(),
        incidentService.getMyPublicComplaints(),
        incidentService.listIncidents(),
      ]);
      const authorities = authRes?.data?.authorities || [];
      const complaints = listRes?.data?.complaints || [];
      const myIncidents = incRes?.data?.incidents || [];

      if (authorities.length > 0 && !authorities.some((a) => a.authorityCode === selectedAuthorityCode)) {
        setSelectedAuthorityCode(authorities[0].authorityCode);
      }

      setState(
        toSuccessState(
          { authorities, complaints, myIncidents },
          { source: DATA_SOURCE.LIVE_API }
        )
      );
    } catch (err) {
      setState((prev) => toErrorState(err, prev));
    }
  }, [isAuthenticated, selectedAuthorityCode]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleLogExternalComplaint = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setFormError('');
    setSavedNotice('');

    if (referenceNumber.trim() && referenceNumber.trim().length < 3) {
      setFormError('External reference number must be at least 3 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await incidentService.createPublicComplaint({
        incidentId: selectedIncidentId ? Number(selectedIncidentId) : null,
        authorityCode: selectedAuthorityCode,
        ...(referenceNumber.trim() ? { externalReferenceNumber: referenceNumber.trim() } : {}),
        ...(initialRemark.trim() ? { remarks: initialRemark.trim() } : {}),
      });
      const rec = res?.data?.complaint;
      setReferenceNumber('');
      setInitialRemark('');
      setSavedNotice(
        `Saved external tracking record #${rec?.id}${rec?.externalReferenceNumber ? ` (${rec.externalReferenceNumber})` : ''} in MySQL.`
      );
      await loadData();
    } catch (err) {
      setFormError(getUserErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddFollowUp = async (recordId) => {
    const note = (followUpDrafts[recordId] || '').trim();
    if (note.length < 3) {
      setFormError('Follow-up remarks must be at least 3 characters.');
      return;
    }
    setFormError('');
    try {
      await incidentService.addComplaintFollowUp(recordId, note);
      setFollowUpDrafts((prev) => ({ ...prev, [recordId]: '' }));
      await loadData();
    } catch (err) {
      setFormError(getUserErrorMessage(err));
    }
  };

  const handleStatusChange = async (recordId, nextStatus) => {
    setFormError('');
    try {
      await incidentService.updateComplaintStatus(recordId, { submissionStatus: nextStatus });
      await loadData();
    } catch (err) {
      setFormError(getUserErrorMessage(err));
    }
  };

  const authorities = state.data?.authorities || [];
  const records = state.data?.complaints || [];
  const myIncidents = state.data?.myIncidents || [];
  const viewStatus =
    state.status === DATA_STATUS.IDLE
      ? DATA_STATUS.LOADING
      : state.status === DATA_STATUS.EMPTY
        ? DATA_STATUS.SUCCESS
        : state.status;

  return (
    <DataStateView
      status={viewStatus}
      error={state.error}
      loadingVariant="card"
      onRetry={loadData}
    >
      <Card className="border-amber-200 bg-amber-50/75 p-4">
        <div className="flex items-start gap-3">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
          <div>
            <p className="text-sm font-bold text-amber-900">
              Manual External Submission Notice
            </p>
            <p className="mt-0.5 text-xs text-amber-900/85">
              Logging a public complaint in AQUANEX does <strong>not</strong> automatically submit
              grievances to external municipal portals. Submit directly on the authority portal
              below, then store your external docket number here for tracking.
            </p>
          </div>
        </div>
      </Card>

      <section className="space-y-3">
        <div>
          <h2 className="text-sm font-bold text-[#0B1C30]">
            Official Complaint Channels (from Backend Directory)
          </h2>
          <p className="text-xs text-[#0B1C30]/65">
            Guided municipal grievance portals without fake automated submission claims
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {authorities.map((auth) => (
            <Card key={auth.authorityCode} className="flex flex-col justify-between p-5">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-xs font-bold text-[#134074]">
                    <Landmark className="h-4 w-4" />
                    {auth.authorityCode}
                  </span>
                  <Badge variant="mint">Manual Portal Filing</Badge>
                </div>
                <h3 className="mt-2 text-sm font-bold text-[#0B1C30]">{auth.authorityName}</h3>
                <p className="mt-0.5 text-[11px] font-medium text-[#0B1C30]/60">
                  Jurisdiction: {auth.jurisdiction}
                </p>
                <p className="mt-2 text-xs text-[#0B1C30]/80">{auth.guidance}</p>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#B7C8E1] pt-3">
                <span className="truncate font-mono text-[11px] text-[#134074]">
                  {auth.officialChannelUrl}
                </span>
                <a
                  href={auth.officialChannelUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-xl border border-[#B7C8E1] bg-[#EAF1FF] px-3 py-1.5 text-xs font-semibold text-[#134074]"
                >
                  Open Portal Link
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </Card>
          ))}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="p-6 lg:col-span-5">
          <div className="mb-4 flex items-center gap-2">
            <FileCheck2 className="h-5 w-5 text-[#134074]" />
            <div>
              <h2 className="text-base font-bold text-[#0B1C30]">
                Record External Reference
              </h2>
              <p className="text-xs text-[#0B1C30]/65">
                Link an AQUANEX incident with a municipal docket ID
              </p>
            </div>
          </div>

          <form onSubmit={handleLogExternalComplaint} className="space-y-4">
            {formError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {formError}
              </div>
            )}
            {savedNotice && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
                {savedNotice}
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#0B1C30]">
                Linked AQUANEX Incident (Optional)
              </label>
              <select
                value={selectedIncidentId}
                onChange={(e) => setSelectedIncidentId(e.target.value)}
                className="w-full rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-xs text-[#0B1C30]"
              >
                <option value="">Standalone Grievance (No Incident Link)</option>
                {myIncidents.map((c) => (
                  <option key={c.id} value={c.id}>
                    #{c.id} — {getIncidentCategoryLabel(c.category)} ({c.address})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#0B1C30]">
                Target Public Authority
              </label>
              <select
                value={selectedAuthorityCode}
                onChange={(e) => setSelectedAuthorityCode(e.target.value)}
                className="w-full rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-xs text-[#0B1C30]"
              >
                {authorities.map((auth) => (
                  <option key={auth.authorityCode} value={auth.authorityCode}>
                    {auth.authorityCode} — {auth.jurisdiction}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#0B1C30]">
                External Reference Number (Optional if NOT_SUBMITTED)
              </label>
              <input
                type="text"
                value={referenceNumber}
                onChange={(e) => setReferenceNumber(e.target.value)}
                placeholder="e.g., BWSSB-2026-90124"
                className="w-full rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-xs text-[#0B1C30]"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#0B1C30]">
                Initial Remarks (Optional)
              </label>
              <textarea
                rows={3}
                value={initialRemark}
                onChange={(e) => setInitialRemark(e.target.value)}
                placeholder="Note portal submission details or escalation officer contact..."
                className="w-full rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-xs text-[#0B1C30]"
              />
            </div>

            <Button type="submit" variant="primary" className="w-full" disabled={submitting}>
              {submitting ? 'Saving Record...' : 'Save External Complaint Record'}
            </Button>
          </form>
        </Card>

        <Card className="p-6 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[#0B1C30]">
                External Complaint Follow-Up History
              </h2>
              <p className="text-xs text-[#0B1C30]/65">
                Live records owned by your citizen account
              </p>
            </div>
            <Badge variant="mint">{records.length} Tracked</Badge>
          </div>

          {records.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#B7C8E1] bg-[#F4F8FC] p-6 text-center text-xs text-[#38485D]">
              No external public complaint references logged yet.
            </div>
          ) : (
            <div className="space-y-4">
              {records.map((rec) => (
                <div
                  key={rec.id}
                  className="rounded-xl border border-[#B7C8E1] bg-[#EAF1FF] p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[#134074]">
                        {rec.externalReferenceNumber || 'NOT_SUBMITTED'}
                      </span>
                      <StatusBadge status={rec.submissionStatus} />
                      {rec.incidentId && (
                        <Link
                          href={`/citizen/my-complaints/${rec.incidentId}`}
                          className="text-[11px] font-semibold text-[#134074] underline"
                        >
                          Incident #{rec.incidentId}
                        </Link>
                      )}
                    </div>

                    <select
                      aria-label={`Update status for record ${rec.id}`}
                      value={rec.submissionStatus}
                      onChange={(e) => handleStatusChange(rec.id, e.target.value)}
                      className="rounded-lg border border-[#B7C8E1] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0B1C30]"
                    >
                      {EXTERNAL_STATUS_OPTIONS.map((st) => (
                        <option key={st} value={st}>
                          {st.replace(/_/g, ' ')}
                        </option>
                      ))}
                    </select>
                  </div>

                  <p className="mt-1 text-xs font-semibold text-[#0B1C30]">
                    {rec.authorityName} ({rec.authorityCode})
                  </p>
                  <p className="text-[11px] text-[#0B1C30]/60">
                    Submitted: {rec.submittedAt ? formatDateTime(rec.submittedAt) : 'Not logged'} •
                    Last Follow-up:{' '}
                    {rec.lastFollowUpAt ? formatDateTime(rec.lastFollowUpAt) : 'None'}
                  </p>

                  {rec.remarks && (
                    <pre className="mt-2 whitespace-pre-wrap rounded-lg border border-[#B7C8E1]/60 bg-white p-2.5 font-sans text-xs text-[#0B1C30]/80">
                      {rec.remarks}
                    </pre>
                  )}

                  <div className="mt-3 flex gap-2">
                    <input
                      type="text"
                      value={followUpDrafts[rec.id] || ''}
                      onChange={(e) =>
                        setFollowUpDrafts((prev) => ({ ...prev, [rec.id]: e.target.value }))
                      }
                      placeholder="Add a follow-up note (min 3 chars)..."
                      className="flex-1 rounded-xl border border-[#B7C8E1] bg-white px-3 py-1.5 text-xs text-[#0B1C30]"
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => handleAddFollowUp(rec.id)}
                    >
                      <MessageSquarePlus className="h-3.5 w-3.5" />
                      Add Note
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </DataStateView>
  );
}

export default function CitizenPublicComplaintsPage() {
  return (
    <CitizenShell
      activeItemId="public-complaints"
      title="Public Complaints"
      breadcrumbs={[{ label: 'Public Complaints' }]}
      headerRightSlot={<Badge variant="teal">External Portal Tracker</Badge>}
    >
      <CitizenPublicComplaintsContent />
    </CitizenShell>
  );
}
