'use client';

import { use, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Bot, CheckCircle2, MessageSquarePlus, UserCheck } from 'lucide-react';
import { MapCard } from '../../../../../components/maps/index.js';
import { Badge, Button, Card, DataStateView, Modal, StatusBadge } from '../../../../../components/ui/index.js';
import { AdminShell } from '../../../../../features/admin/AdminShell.jsx';
import { useAdminAuth } from '../../../../../features/admin/AdminAuthContext.jsx';
import {
  ADMIN_INCIDENT_PRIORITIES,
  formatDateTime,
  normalizeAdminAiAnalysis,
  normalizeAdminIncident,
} from '../../../../../features/admin/adminFormatters.js';
import { aiAnalysisService } from '../../../../../features/ai-analysis/aiAnalysisService.js';
import { incidentService } from '../../../../../features/incidents/incidentService.js';
import { userService } from '../../../../../features/users/userService.js';
import { getUserErrorMessage } from '../../../../../lib/apiError.js';
import { resolveMediaUrl } from '../../../../../lib/env.js';
import {
  createInitialDataState,
  DATA_SOURCE,
  DATA_STATUS,
  toErrorState,
  toLoadingState,
} from '../../../../../lib/dataState.js';

const ADMIN_ALLOWED_TRANSITIONS = Object.freeze({
  SUBMITTED: ['UNDER_REVIEW', 'REJECTED'],
  UNDER_REVIEW: ['ASSIGNED', 'REJECTED'],
  ASSIGNED: ['IN_PROGRESS', 'REJECTED'],
  IN_PROGRESS: ['AWAITING_VERIFICATION', 'RESOLVED', 'REJECTED'],
  AWAITING_VERIFICATION: ['RESOLVED', 'IN_PROGRESS', 'REJECTED'],
  RESOLVED: [],
  REJECTED: [],
});

export default function AdminIncidentDetailPage({ params }) {
  const { id } = use(params);
  const { isAuthenticated } = useAdminAuth();

  const [state, setState] = useState(() =>
    createInitialDataState({ incident: null, officers: [], aiAnalysis: null })
  );
  const [pendingPriority, setPendingPriority] = useState(null);
  const [noteInput, setNoteInput] = useState('');
  const [nextStatus, setNextStatus] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [selectedOfficerId, setSelectedOfficerId] = useState('');
  const [assignNote, setAssignNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [actionMessage, setActionMessage] = useState('');
  const [actionError, setActionError] = useState('');

  const loadIncident = useCallback(async () => {
    setState((prev) => toLoadingState(prev));
    try {
      const [incRes, gtRes, aiRes] = await Promise.allSettled([
        incidentService.getIncidentById(id),
        userService.listUsers({ role: 'GROUND_TEAM' }),
        aiAnalysisService.getIncidentAnalysis(id),
      ]);

      if (incRes.status === 'rejected') {
        throw incRes.reason;
      }

      const incident = normalizeAdminIncident(incRes.value?.data?.incident);
      const allOfficers = gtRes.status === 'fulfilled' ? gtRes.value?.data?.users || [] : [];
      const sameLocalityOfficers = allOfficers.filter(
        (o) => Number(o.localityId) === Number(incident?.localityId) && o.isActive !== false
      );
      const latestAiRaw =
        aiRes.status === 'fulfilled' ? aiRes.value?.data?.analysis || aiRes.value?.data?.analyses?.[0] : null;
      const aiAnalysis = normalizeAdminAiAnalysis(latestAiRaw);

      setNoteInput(incident?.internalNotes || '');
      const allowed = ADMIN_ALLOWED_TRANSITIONS[incident?.status] || [];
      setNextStatus(allowed[0] || '');
      setSelectedOfficerId(
        incident?.assignedOfficerId ? String(incident.assignedOfficerId) : ''
      );

      setState({
        status: DATA_STATUS.SUCCESS,
        source: DATA_SOURCE.LIVE,
        data: {
          incident,
          officers: sameLocalityOfficers.length > 0 ? sameLocalityOfficers : allOfficers,
          aiAnalysis,
        },
        error: null,
        lastUpdated: new Date().toISOString(),
      });
    } catch (err) {
      setState((prev) => toErrorState(prev, getUserErrorMessage(err)));
    }
  }, [id]);

  useEffect(() => {
    if (isAuthenticated && id) {
      loadIncident();
    }
  }, [id, isAuthenticated, loadIncident]);

  const incident = state.data?.incident;
  const officers = state.data?.officers || [];
  const aiAnalysis = state.data?.aiAnalysis;
  const allowedNext = ADMIN_ALLOWED_TRANSITIONS[incident?.status] || [];

  const confirmPriorityChange = async () => {
    if (!incident || !pendingPriority) return;
    setSaving(true);
    setActionError('');
    setActionMessage('');
    try {
      await incidentService.updateIncident(incident.id, { priority: pendingPriority });
      setPendingPriority(null);
      setActionMessage(`Incident priority updated to ${pendingPriority}.`);
      await loadIncident();
    } catch (err) {
      setActionError(getUserErrorMessage(err));
      setPendingPriority(null);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveInternalNotes = async (e) => {
    e.preventDefault();
    if (!incident) return;
    setSaving(true);
    setActionError('');
    setActionMessage('');
    try {
      await incidentService.updateIncident(incident.id, { internalNotes: noteInput.trim() });
      setActionMessage('Internal administrative notes saved.');
      await loadIncident();
    } catch (err) {
      setActionError(getUserErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleStatusUpdate = async (e) => {
    e.preventDefault();
    if (!incident || !nextStatus) return;
    setSaving(true);
    setActionError('');
    setActionMessage('');
    try {
      await incidentService.updateIncidentStatus(incident.id, {
        status: nextStatus,
        ...(statusNote.trim() ? { note: statusNote.trim() } : {}),
      });
      setStatusNote('');
      setActionMessage(`Incident transitioned to ${nextStatus}.`);
      await loadIncident();
    } catch (err) {
      setActionError(getUserErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleAssignOfficer = async (e) => {
    e.preventDefault();
    if (!incident || !selectedOfficerId) return;
    setSaving(true);
    setActionError('');
    setActionMessage('');
    try {
      await incidentService.assignIncident(incident.id, {
        groundTeamId: Number(selectedOfficerId),
        ...(assignNote.trim() ? { note: assignNote.trim() } : {}),
      });
      setAssignNote('');
      setActionMessage('Ground Team officer assigned to incident.');
      await loadIncident();
    } catch (err) {
      setActionError(getUserErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleTriggerAiAnalysis = async () => {
    if (!incident) return;
    setSaving(true);
    setActionError('');
    setActionMessage('');
    try {
      await aiAnalysisService.analyzeIncident(incident.id);
      setActionMessage('AI Risk Analysis completed and stored.');
      await loadIncident();
    } catch (err) {
      setActionError(getUserErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminShell
      activeItemId="incidents"
      title={incident ? `Incident ${incident.incidentCode}` : `Incident #${id}`}
      breadcrumbs={[
        { label: 'Incident Management', href: '/admin/incidents' },
        { label: `#${id}` },
      ]}
      headerRightSlot={
        <Link href="/admin/incidents">
          <Button variant="secondary" size="sm">
            <ArrowLeft className="h-4 w-4" />
            All Incidents
          </Button>
        </Link>
      }
    >
      <DataStateView status={state.status} error={state.error} onRetry={loadIncident}>
        {incident && (
          <div className="space-y-6">
            {actionMessage && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900">
                {actionMessage}
              </div>
            )}
            {actionError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-900">
                {actionError}
              </div>
            )}

            <div className="grid gap-6 lg:grid-cols-12">
              <div className="space-y-6 lg:col-span-7">
                <Card className="p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[#134074]">
                        {incident.incidentCode}
                      </span>
                      <Badge variant="mint">{incident.categoryLabel}</Badge>
                      <Badge variant="teal">{incident.localityName}</Badge>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={incident.priority} />
                      <StatusBadge status={incident.status} />
                    </div>
                  </div>

                  <p className="mt-4 text-sm text-[#0B1C30]/85">{incident.description}</p>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#B7C8E1] pt-4 text-xs">
                    <span>
                      <strong>Location:</strong> {incident.address} • Reported {incident.createdAtFormatted} by{' '}
                      {incident.citizenName}
                    </span>
                    <div className="flex items-center gap-2">
                      <label htmlFor="adm-pri" className="font-semibold">
                        Priority:
                      </label>
                      <select
                        id="adm-pri"
                        value={incident.priority}
                        onChange={(e) => setPendingPriority(e.target.value)}
                        className="rounded-xl border border-[#B7C8E1] bg-white px-2.5 py-1 text-xs font-semibold"
                      >
                        {ADMIN_INCIDENT_PRIORITIES.map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </Card>

                {/* Assign Officer & Status Workflow */}
                <div className="grid gap-6 sm:grid-cols-2">
                  <Card className="p-5 text-xs">
                    <div className="flex items-center gap-2">
                      <UserCheck className="h-4 w-4 text-[#134074]" />
                      <h3 className="font-display text-sm font-bold text-[#0B1C30]">
                        Ground Team Assignment
                      </h3>
                    </div>
                    <p className="mt-2 text-[#38485D]">
                      Current Officer: <strong>{incident.assignedOfficerName}</strong>
                    </p>
                    <form onSubmit={handleAssignOfficer} className="mt-3 space-y-2.5">
                      <select
                        value={selectedOfficerId}
                        onChange={(e) => setSelectedOfficerId(e.target.value)}
                        className="w-full rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-[#0B1C30]"
                      >
                        <option value="">Select Ground Team Officer...</option>
                        {officers.map((o) => (
                          <option key={o.id} value={o.id}>
                            {o.name} ({o.locality?.name || `Locality #${o.localityId}`})
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={assignNote}
                        onChange={(e) => setAssignNote(e.target.value)}
                        placeholder="Dispatch instructions (optional)"
                        className="w-full rounded-xl border border-[#B7C8E1] px-3 py-2 text-[#0B1C30]"
                      />
                      <Button type="submit" variant="primary" size="sm" disabled={saving || !selectedOfficerId}>
                        Assign / Reassign Team
                      </Button>
                    </form>
                  </Card>

                  <Card className="p-5 text-xs">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-[#134074]" />
                      <h3 className="font-display text-sm font-bold text-[#0B1C30]">
                        Workflow Status Transition
                      </h3>
                    </div>
                    {allowedNext.length === 0 ? (
                      <p className="mt-3 text-[#38485D]">
                        Incident is in a terminal state ({incident.status}).
                      </p>
                    ) : (
                      <form onSubmit={handleStatusUpdate} className="mt-3 space-y-2.5">
                        <select
                          value={nextStatus}
                          onChange={(e) => setNextStatus(e.target.value)}
                          className="w-full rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-[#0B1C30]"
                        >
                          {allowedNext.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          value={statusNote}
                          onChange={(e) => setStatusNote(e.target.value)}
                          placeholder="Verification or closure remark..."
                          className="w-full rounded-xl border border-[#B7C8E1] px-3 py-2 text-[#0B1C30]"
                        />
                        <Button type="submit" variant="secondary" size="sm" disabled={saving}>
                          Update Status
                        </Button>
                      </form>
                    )}
                  </Card>
                </div>

                {/* Internal Administrative Notes */}
                <Card className="p-6 text-xs">
                  <h3 className="font-display text-sm font-bold text-[#0B1C30]">
                    Internal Administrative Notes
                  </h3>
                  <form onSubmit={handleSaveInternalNotes} className="mt-3 space-y-2.5">
                    <textarea
                      rows={3}
                      value={noteInput}
                      onChange={(e) => setNoteInput(e.target.value)}
                      placeholder="Administrative review and escalation notes..."
                      className="w-full rounded-xl border border-[#B7C8E1] px-3 py-2 text-[#0B1C30]"
                    />
                    <Button type="submit" variant="primary" size="sm" disabled={saving}>
                      <MessageSquarePlus className="h-4 w-4" />
                      Save Internal Notes
                    </Button>
                  </form>
                </Card>

                {/* Media Gallery */}
                <Card className="p-6 text-xs">
                  <h3 className="font-display text-sm font-bold text-[#0B1C30]">
                    Uploaded Evidence Media ({incident.media.length})
                  </h3>
                  {incident.media.length === 0 ? (
                    <p className="mt-2 text-[#38485D]">No photographic or video evidence uploaded.</p>
                  ) : (
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      {incident.media.map((m) => {
                        const resolvedUrl = resolveMediaUrl(m.mediaUrl || m.fileUrl);
                        return (
                          <a
                            key={m.id}
                            href={resolvedUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="rounded-xl border border-[#DCEAF7] p-3 hover:border-[#5B9BD5]"
                          >
                            <p className="font-semibold text-[#0B1C30]">
                              {m.mediaType || 'MEDIA'} {m.evidenceStage ? `• ${m.evidenceStage}` : ''}
                            </p>
                            <p className="mt-1 truncate text-[11px] text-[#134074] underline">{resolvedUrl}</p>
                          </a>
                        );
                      })}
                    </div>
                  )}
                </Card>
              </div>

              <div className="space-y-6 lg:col-span-5">
                {incident.latitude && incident.longitude && (
                  <MapCard
                    title="Incident Coordinates"
                    markers={[
                      {
                        id: incident.id,
                        lat: Number(incident.latitude),
                        lng: Number(incident.longitude),
                        title: incident.incidentCode,
                        subtitle: incident.address,
                        status: incident.status,
                      },
                    ]}
                  />
                )}

                <Card className="p-5 text-xs">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Bot className="h-4 w-4 text-[#134074]" />
                      <h3 className="font-display text-sm font-bold text-[#0B1C30]">
                        AI Risk Advisory
                      </h3>
                    </div>
                    <Button variant="outline" size="sm" onClick={handleTriggerAiAnalysis} disabled={saving}>
                      Run AI Analysis
                    </Button>
                  </div>
                  {aiAnalysis ? (
                    <div className="mt-3 space-y-2 rounded-xl border border-[#DCEAF7] bg-[#F4F8FC] p-3">
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-bold text-[#0B2545]">{aiAnalysis.analysisCode}</span>
                        <div className="flex items-center gap-2">
                          <StatusBadge status={aiAnalysis.riskLevel} />
                          <StatusBadge status={aiAnalysis.reviewStatus} />
                        </div>
                      </div>
                      <p className="text-[#0B1C30]">{aiAnalysis.summary || aiAnalysis.reasoning}</p>
                      <Link href={`/admin/ai-analysis/${aiAnalysis.id}`} className="inline-block font-semibold text-[#134074] underline">
                        Open Human Review Decision
                      </Link>
                    </div>
                  ) : (
                    <p className="mt-3 text-[#38485D]">
                      No AI risk assessment recorded for this incident yet. AI outputs remain advisory until human approval.
                    </p>
                  )}
                </Card>

                <Card className="p-5 text-xs">
                  <h3 className="font-display text-sm font-bold text-[#0B1C30]">
                    Status History ({incident.statusHistory.length})
                  </h3>
                  <div className="mt-3 space-y-2.5">
                    {incident.statusHistory.map((h) => (
                      <div key={h.id} className="rounded-xl border border-[#DCEAF7] p-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <StatusBadge status={h.newStatus} />
                          <span className="text-[11px] text-[#38485D]">{formatDateTime(h.createdAt)}</span>
                        </div>
                        {h.note && <p className="mt-1 text-[#0B1C30]">{h.note}</p>}
                      </div>
                    ))}
                  </div>
                </Card>
              </div>
            </div>
          </div>
        )}
      </DataStateView>

      <Modal
        isOpen={Boolean(pendingPriority)}
        onClose={() => setPendingPriority(null)}
        title="Confirm Priority Escalation"
      >
        <div className="space-y-4 text-xs text-[#0B1C30]">
          <p>
            Update priority for <strong>{incident?.incidentCode}</strong> from{' '}
            <strong>{incident?.priority}</strong> to <strong>{pendingPriority}</strong>?
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={() => setPendingPriority(null)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={confirmPriorityChange} disabled={saving}>
              {saving ? 'Updating...' : 'Confirm Priority'}
            </Button>
          </div>
        </div>
      </Modal>
    </AdminShell>
  );
}
