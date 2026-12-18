'use client';

import { use, useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  MessageSquarePlus,
  RefreshCw,
  ShieldAlert,
  UserPlus,
  Video,
  Wrench,
  XCircle,
} from 'lucide-react';
import { MapCard } from '../../../../../components/maps/index.js';
import {
  Badge,
  Button,
  Card,
  DataStateView,
  Modal,
  StatusBadge,
} from '../../../../../components/ui/index.js';
import { assignmentService } from '../../../../../features/assignments/assignmentService.js';
import { incidentService } from '../../../../../features/incidents/incidentService.js';
import { useLocalityHeadAuth } from '../../../../../features/locality-head/LocalityHeadAuthContext.jsx';
import { LocalityHeadShell } from '../../../../../features/locality-head/LocalityHeadShell.jsx';
import {
  buildOfficerWorkloadList,
  formatDateTime,
  normalizeLocalityIncident,
} from '../../../../../features/locality-head/localityHeadFormatters.js';
import { userService } from '../../../../../features/users/userService.js';
import { getUserErrorMessage } from '../../../../../lib/apiError.js';
import {
  createInitialDataState,
  DATA_SOURCE,
  DATA_STATUS,
  toErrorState,
  toLoadingState,
} from '../../../../../lib/dataState.js';
import { resolveMediaUrl } from '../../../../../lib/env.js';

function IncidentDetailContent({ incidentId }) {
  const { user, localityId, localityName, refreshUnreadCount } = useLocalityHeadAuth();
  const [state, setState] = useState(() =>
    createInitialDataState({ source: DATA_SOURCE.LIVE_API })
  );
  const [officers, setOfficers] = useState([]);
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [selectedOfficerId, setSelectedOfficerId] = useState('');
  const [assignPriority, setAssignPriority] = useState('');
  const [assignNote, setAssignNote] = useState('');
  const [noteInput, setNoteInput] = useState('');
  const [evidenceModalOpen, setEvidenceModalOpen] = useState(false);
  const [inspectionModalOpen, setInspectionModalOpen] = useState(false);
  const [repairModalOpen, setRepairModalOpen] = useState(false);
  const [verifyModal, setVerifyModal] = useState(null); // 'APPROVE' | 'REJECT_WORK' | 'UNDER_REVIEW' | 'REJECT_REPORT' | 'DUPLICATE' | 'CLOSE'
  const [verifyNote, setVerifyNote] = useState('');
  const [duplicateOfId, setDuplicateOfId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [banner, setBanner] = useState({ type: '', text: '' });

  const loadIncident = useCallback(async () => {
    setState((prev) => (prev.data ? prev : toLoadingState(prev)));
    try {
      const [detailRes, membersRes, assignmentsRes] = await Promise.all([
        incidentService.getIncidentById(incidentId),
        localityId
          ? userService.getLocalityMembers(localityId).catch(() => ({ data: { users: [] } }))
          : Promise.resolve({ data: { users: [] } }),
        assignmentService.listAssignments().catch(() => ({ data: { assignments: [] } })),
      ]);

      const rawIncident = detailRes?.data?.incident;
      const normalized = normalizeLocalityIncident(rawIncident);
      const roster = buildOfficerWorkloadList(
        membersRes?.data?.users || [],
        assignmentsRes?.data?.assignments || []
      );
      setOfficers(roster);

      if (normalized) {
        setAssignPriority(normalized.priority || 'MEDIUM');
        const defaultOfficer =
          normalized.assignedOfficerId ||
          roster.find((o) => o.availability === 'AVAILABLE')?.id ||
          roster[0]?.id ||
          '';
        setSelectedOfficerId(defaultOfficer ? String(defaultOfficer) : '');
      }

      setState({
        status: normalized ? DATA_STATUS.SUCCESS : DATA_STATUS.EMPTY,
        source: DATA_SOURCE.LIVE_API,
        error: null,
        data: normalized,
        lastUpdatedAt: new Date().toISOString(),
      });
    } catch (err) {
      setState((prev) => toErrorState(err, prev));
    }
  }, [incidentId, localityId]);

  useEffect(() => {
    loadIncident();
  }, [loadIncident]);

  const incident = state.data;
  const activeAssignment = incident?.activeAssignment || null;
  const completedAssignment = useMemo(
    () =>
      (incident?.assignments || []).find((a) => a.taskStatus === 'COMPLETED') ||
      activeAssignment,
    [activeAssignment, incident?.assignments]
  );

  const hasCoords =
    incident?.latitude != null &&
    incident?.longitude != null &&
    Number.isFinite(Number(incident.latitude)) &&
    Number.isFinite(Number(incident.longitude));
  const latNum = hasCoords ? Number(incident.latitude) : null;
  const lngNum = hasCoords ? Number(incident.longitude) : null;

  const canAssign =
    incident &&
    (incident.status === 'SUBMITTED' ||
      incident.status === 'UNDER_REVIEW' ||
      incident.status === 'ASSIGNED');

  const handleConfirmAssignment = async () => {
    if (!selectedOfficerId || !incident) return;
    setSubmitting(true);
    setBanner({ type: '', text: '' });
    try {
      // Backend prevents duplicate active assignment: if already ASSIGNED, cancel previous lock first
      if (activeAssignment && ['ASSIGNED', 'ACCEPTED', 'EN_ROUTE', 'ON_SITE'].includes(activeAssignment.taskStatus)) {
        if (Number(activeAssignment.groundTeamId) === Number(selectedOfficerId)) {
          setAssignModalOpen(false);
          setSubmitting(false);
          return;
        }
        await assignmentService.updateAssignmentStatus(activeAssignment.id, {
          taskStatus: 'CANCELLED',
          note: 'Reassigned by Locality Head',
        });
      }

      await incidentService.assignIncident(incident.id, {
        groundTeamId: Number(selectedOfficerId),
        ...(assignPriority ? { priority: assignPriority } : {}),
        ...(assignNote.trim() ? { note: assignNote.trim() } : {}),
      });

      const officer = officers.find((o) => Number(o.id) === Number(selectedOfficerId));
      setAssignModalOpen(false);
      setAssignNote('');
      setBanner({
        type: 'success',
        text: `${incident.incidentCode} assigned to ${officer?.name || 'Ground Team officer'}.`,
      });
      await loadIncident();
      await refreshUnreadCount();
    } catch (err) {
      setBanner({ type: 'error', text: getUserErrorMessage(err) });
    } finally {
      setSubmitting(false);
    }
  };

  const handlePriorityChange = async (nextPriority) => {
    if (!incident || nextPriority === incident.priority) return;
    setSubmitting(true);
    setBanner({ type: '', text: '' });
    try {
      await incidentService.updateIncident(incident.id, { priority: nextPriority });
      setBanner({
        type: 'success',
        text: `Priority updated to ${nextPriority}.`,
      });
      await loadIncident();
    } catch (err) {
      setBanner({ type: 'error', text: getUserErrorMessage(err) });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveInternalNote = async (e) => {
    e.preventDefault();
    if (!noteInput.trim() || !incident) return;
    setSubmitting(true);
    setBanner({ type: '', text: '' });
    try {
      const stamp = new Date().toISOString().slice(0, 16).replace('T', ' ');
      const entry = `[${stamp} UTC • ${user?.name || 'Locality Head'}]: ${noteInput.trim()}`;
      const combined = incident.internalNotes
        ? `${entry}\n${incident.internalNotes}`.slice(0, 2900)
        : entry;

      await incidentService.updateIncident(incident.id, { internalNotes: combined });
      setNoteInput('');
      setBanner({ type: 'success', text: 'Internal Locality Head note saved to MySQL.' });
      await loadIncident();
    } catch (err) {
      setBanner({ type: 'error', text: getUserErrorMessage(err) });
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusDecision = async (e) => {
    e.preventDefault();
    if (!incident || !verifyModal) return;

    const noteRequired =
      verifyModal === 'REJECT_WORK' || verifyModal === 'REJECT_REPORT';
    if (noteRequired && verifyNote.trim().length < 5) {
      setBanner({
        type: 'error',
        text: 'Please provide a clear reason (at least 5 characters) before rejecting.',
      });
      return;
    }

    const statusMap = {
      APPROVE: 'RESOLVED',
      REJECT_WORK: 'IN_PROGRESS',
      UNDER_REVIEW: 'UNDER_REVIEW',
      REJECT_REPORT: 'REJECTED',
      DUPLICATE: 'DUPLICATE',
      CLOSE: 'CLOSED',
    };
    const nextStatus = statusMap[verifyModal];
    if (!nextStatus) return;

    if (verifyModal === 'DUPLICATE' && (!duplicateOfId || Number(duplicateOfId) <= 0)) {
      setBanner({
        type: 'error',
        text: 'Please enter the original Incident ID when marking as DUPLICATE.',
      });
      return;
    }

    setSubmitting(true);
    setBanner({ type: '', text: '' });
    try {
      await incidentService.updateIncidentStatus(incident.id, {
        status: nextStatus,
        ...(verifyNote.trim() ? { note: verifyNote.trim() } : {}),
        ...(verifyModal === 'DUPLICATE' ? { duplicateOfId: Number(duplicateOfId) } : {}),
      });
      setVerifyModal(null);
      setVerifyNote('');
      setDuplicateOfId('');
      setBanner({
        type: 'success',
        text: `${incident.incidentCode} transitioned to ${nextStatus.replace(/_/g, ' ')}.`,
      });
      await loadIncident();
      await refreshUnreadCount();
    } catch (err) {
      setBanner({ type: 'error', text: getUserErrorMessage(err) });
    } finally {
      setSubmitting(false);
    }
  };

  if (state.status === DATA_STATUS.ERROR || state.status === DATA_STATUS.UNAUTHORIZED) {
    return (
      <Card className="p-8 text-center">
        <ShieldAlert className="mx-auto h-8 w-8 text-amber-600" />
        <h2 className="mt-3 text-base font-bold text-[#0B1C30]">
          Unable to open Incident #{incidentId}
        </h2>
        <p className="mt-1 text-xs text-[#0B1C30]/70">
          {state.error?.message || 'Access denied or incident belongs to another locality.'}
        </p>
        <div className="mt-4 flex justify-center gap-2">
          <Button variant="outline" size="sm" onClick={loadIncident}>
            Retry
          </Button>
          <Link href="/locality-head/incidents">
            <Button variant="primary" size="sm">
              Back to Incidents
            </Button>
          </Link>
        </div>
      </Card>
    );
  }

  return (
    <DataStateView
      status={state.status}
      error={state.error}
      onRetry={loadIncident}
      emptyTitle={`Incident #${incidentId} not found`}
    >
      {incident && (
        <>
          {banner.text && (
            <Card
              className={`p-3.5 text-xs font-medium ${
                banner.type === 'error'
                  ? 'border-rose-200 bg-rose-50 text-rose-800'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-800'
              }`}
            >
              {banner.text}
            </Card>
          )}

          {/* Action Bar */}
          <Card className="p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {canAssign && (
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    disabled={submitting}
                    onClick={() => setAssignModalOpen(true)}
                  >
                    <UserPlus className="h-4 w-4" />
                    {activeAssignment ? 'Reassign Ground Team' : 'Assign Ground Team'}
                  </Button>
                )}

                {incident.status === 'SUBMITTED' && (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={submitting}
                    onClick={() => {
                      setVerifyNote('Complaint verified in Locality Head triage queue');
                      setVerifyModal('UNDER_REVIEW');
                    }}
                  >
                    Mark Under Review
                  </Button>
                )}

                {incident.status === 'AWAITING_VERIFICATION' && (
                  <>
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      disabled={submitting}
                      onClick={() => {
                        setVerifyNote('Verified repair evidence and resolution quality');
                        setVerifyModal('APPROVE');
                      }}
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Approve &amp; Resolve
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={submitting}
                      onClick={() => {
                        setVerifyNote('');
                        setVerifyModal('REJECT_WORK');
                      }}
                    >
                      <XCircle className="h-4 w-4" />
                      Reject / Request Resubmission
                    </Button>
                  </>
                )}

                {incident.status === 'RESOLVED' && (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={submitting}
                    onClick={() => {
                      setVerifyNote('Verified and closed by Locality Head');
                      setVerifyModal('CLOSE');
                    }}
                  >
                    Close Incident
                  </Button>
                )}

                {(incident.status === 'SUBMITTED' ||
                  incident.status === 'UNDER_REVIEW' ||
                  incident.status === 'ASSIGNED') && (
                  <>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={submitting}
                      onClick={() => {
                        setVerifyNote('');
                        setVerifyModal('REJECT_REPORT');
                      }}
                    >
                      Reject Report
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={submitting}
                      onClick={() => {
                        setVerifyNote('');
                        setVerifyModal('DUPLICATE');
                      }}
                    >
                      Mark Duplicate
                    </Button>
                  </>
                )}

                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setEvidenceModalOpen(true)}
                >
                  <Camera className="h-4 w-4" />
                  Evidence ({incident.media.length})
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setInspectionModalOpen(true)}
                >
                  <ClipboardCheck className="h-4 w-4" />
                  Inspection
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setRepairModalOpen(true)}
                >
                  <Wrench className="h-4 w-4" />
                  Repair Progress
                </Button>
              </div>

              <div className="flex items-center gap-2">
                <label
                  htmlFor="lh-priority-select"
                  className="text-xs font-semibold text-[#0B1C30]"
                >
                  Priority:
                </label>
                <select
                  id="lh-priority-select"
                  value={incident.priority}
                  disabled={submitting}
                  onChange={(e) => handlePriorityChange(e.target.value)}
                  className="rounded-xl border border-[#B7C8E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#0B1C30]"
                >
                  <option value="CRITICAL">CRITICAL</option>
                  <option value="HIGH">HIGH</option>
                  <option value="MEDIUM">MEDIUM</option>
                  <option value="LOW">LOW</option>
                </select>
                <Button variant="outline" size="sm" onClick={loadIncident}>
                  <RefreshCw className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          </Card>

          {/* Pending Verification Highlight Banner */}
          {incident.status === 'AWAITING_VERIFICATION' && completedAssignment && (
            <Card className="border-amber-300 bg-amber-50 p-5">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <h3 className="text-sm font-bold text-amber-950">
                    Verification Required — Ground Team Submitted Completed Work
                  </h3>
                  <p className="mt-1 text-xs text-amber-900">
                    <strong>Summary:</strong>{' '}
                    {completedAssignment.repairSummary ||
                      'Inspection marked complete by Ground Team. Review uploaded evidence below before approving.'}
                  </p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() => {
                      setVerifyNote('Verified repair evidence and resolution quality');
                      setVerifyModal('APPROVE');
                    }}
                  >
                    Approve Work
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setVerifyNote('');
                      setVerifyModal('REJECT_WORK');
                    }}
                  >
                    Reject Work
                  </Button>
                </div>
              </div>
            </Card>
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
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={incident.priority} />
                    <StatusBadge status={incident.status} />
                  </div>
                </div>

                <h2 className="mt-3 font-display text-lg font-bold text-[#0B1C30]">
                  {incident.categoryLabel} — {incident.localityName}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#0B1C30]/85">
                  {incident.description}
                </p>

                <div className="mt-4 grid gap-3 rounded-xl border border-[#B7C8E1] bg-[#EAF1FF] p-4 text-xs sm:grid-cols-2">
                  <div>
                    <span className="font-semibold text-[#134074]">Citizen Reporter</span>
                    <p className="mt-0.5 font-medium text-[#0B1C30]">
                      {incident.citizenName}
                      {incident.citizenPhone ? ` (${incident.citizenPhone})` : ''}
                    </p>
                    <p className="text-[11px] text-[#0B1C30]/65">
                      Reported: {incident.createdAtFormatted}
                    </p>
                  </div>
                  <div>
                    <span className="font-semibold text-[#134074]">Address &amp; Zone</span>
                    <p className="mt-0.5 font-medium text-[#0B1C30]">{incident.address}</p>
                    <p className="text-[11px] text-[#0B1C30]/65">
                      {incident.localityName}
                      {hasCoords ? ` (${latNum.toFixed(4)}, ${lngNum.toFixed(4)})` : ''}
                    </p>
                  </div>
                </div>
              </Card>

              {/* Uploaded Media Gallery */}
              <Card className="p-6">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="font-display text-base font-bold text-[#0B1C30]">
                    Uploaded Evidence
                  </h3>
                  <Badge variant="mint">{incident.media.length} Attachments</Badge>
                </div>

                {incident.media.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[#B7C8E1] bg-[#EAF1FF] p-5 text-center text-xs text-[#0B1C30]/65">
                    No citizen or field repair media attached yet.
                  </div>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {incident.media.map((ev) => {
                      const url = resolveMediaUrl(ev.mediaUrl);
                      const isVideo = ev.mediaType === 'VIDEO';
                      return (
                        <div
                          key={ev.id}
                          className="overflow-hidden rounded-xl border border-[#B7C8E1] bg-[#EAF1FF]"
                        >
                          <div className="flex h-36 items-center justify-center bg-[#0B2545]/5">
                            {isVideo ? (
                              <video controls src={url} className="h-full w-full object-cover" />
                            ) : (
                              <img
                                src={url}
                                alt={`Incident ${incident.id} ${ev.evidenceStage || 'evidence'}`}
                                className="h-full w-full object-cover"
                              />
                            )}
                          </div>
                          <div className="flex items-center justify-between gap-2 p-3 text-xs">
                            <span className="flex items-center gap-1.5 font-bold text-[#0B1C30]">
                              {isVideo ? (
                                <Video className="h-3.5 w-3.5 text-[#134074]" />
                              ) : (
                                <Camera className="h-3.5 w-3.5 text-[#134074]" />
                              )}
                              {ev.evidenceStage || 'REPORT'} {ev.mediaType}
                            </span>
                            <a
                              href={url}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[11px] font-semibold text-[#134074] hover:underline"
                            >
                              Open
                            </a>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </Card>

              {/* Internal Notes */}
              <Card className="p-6">
                <h3 className="font-display text-base font-bold text-[#0B1C30]">
                  Internal Locality Head Notes
                </h3>
                <p className="mt-0.5 text-xs text-[#0B1C30]/65">
                  Persisted on MySQL incident record for Locality Head and Admin visibility (hidden from Citizens &amp; Ground Team).
                </p>

                <form onSubmit={handleSaveInternalNote} className="mt-3 flex gap-2">
                  <input
                    type="text"
                    value={noteInput}
                    onChange={(e) => setNoteInput(e.target.value)}
                    placeholder="Append internal review note or escalation memo..."
                    className="flex-1 rounded-xl border border-[#B7C8E1] bg-white px-3.5 py-2 text-xs text-[#0B1C30] focus:border-[#0B2545] focus:outline-none"
                  />
                  <Button type="submit" variant="primary" size="sm" disabled={submitting}>
                    <MessageSquarePlus className="h-4 w-4" />
                    Save Note
                  </Button>
                </form>

                <div className="mt-4">
                  {!incident.internalNotes ? (
                    <p className="text-xs text-[#0B1C30]/60">No internal notes logged yet.</p>
                  ) : (
                    <pre className="whitespace-pre-wrap rounded-xl border border-[#B7C8E1] bg-[#EAF1FF] p-3.5 font-sans text-xs text-[#0B1C30]">
                      {incident.internalNotes}
                    </pre>
                  )}
                </div>
              </Card>

              {/* Status Timeline */}
              <Card className="p-6">
                <h3 className="font-display text-base font-bold text-[#0B1C30]">
                  Status Timeline &amp; Activity History
                </h3>
                {incident.statusHistory.length === 0 ? (
                  <p className="mt-3 text-xs text-[#0B1C30]/65">No workflow events logged.</p>
                ) : (
                  <ol className="mt-4 space-y-4 border-l-2 border-[#B7C8E1] pl-4">
                    {incident.statusHistory.map((step, idx) => (
                      <li key={step.id || `${step.newStatus}-${idx}`} className="relative">
                        <span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full border-2 border-white bg-[#0B2545]" />
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusBadge status={step.newStatus} />
                          <span className="text-[11px] text-[#0B1C30]/60">
                            {formatDateTime(step.createdAt)}
                          </span>
                        </div>
                        {step.note && (
                          <p className="mt-1 text-xs text-[#0B1C30]/85">{step.note}</p>
                        )}
                        {step.changedByUser?.name && (
                          <p className="mt-0.5 text-[11px] font-medium text-[#134074]">
                            Actor: {step.changedByUser.name} ({step.changedByUser.role})
                          </p>
                        )}
                      </li>
                    ))}
                  </ol>
                )}
              </Card>
            </div>

            {/* Right Column: Map & Assignment Information */}
            <div className="space-y-6 lg:col-span-5">
              <MapCard
                title="Incident Location Map"
                subtitle={hasCoords ? incident.address : `${incident.address} (No GPS coordinates)`}
                center={hasCoords ? [latNum, lngNum] : [12.9716, 77.5946]}
                zoom={hasCoords ? 15 : 12}
                height={280}
                markers={
                  hasCoords
                    ? [
                        {
                          id: incident.id,
                          title: `${incident.incidentCode} • ${incident.categoryLabel}`,
                          subtitle: `${incident.priority} • ${incident.status}`,
                          latitude: latNum,
                          longitude: lngNum,
                          severity: incident.priority,
                        },
                      ]
                    : []
                }
              />

              <Card className="p-6">
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="font-display text-base font-bold text-[#0B1C30]">
                    Assignment Information
                  </h3>
                  {canAssign && (
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => setAssignModalOpen(true)}
                    >
                      {activeAssignment ? 'Reassign' : 'Assign'}
                    </Button>
                  )}
                </div>

                <div className="space-y-3 text-xs">
                  <div className="rounded-xl border border-[#B7C8E1] p-3">
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-[#134074]">
                      Assigned Officer
                    </span>
                    <p className="mt-0.5 font-bold text-[#0B1C30]">
                      {incident.assignedOfficerName}
                    </p>
                    {activeAssignment?.taskStatus && (
                      <div className="mt-1">
                        <StatusBadge status={activeAssignment.taskStatus} />
                      </div>
                    )}
                    {incident.assignedOfficerId && (
                      <Link
                        href={`/locality-head/ground-team/${incident.assignedOfficerId}`}
                        className="mt-1.5 inline-block text-[11px] font-semibold text-[#134074] underline"
                      >
                        View Officer Profile (#{incident.assignedOfficerId})
                      </Link>
                    )}
                  </div>

                  <div className="rounded-xl border border-[#B7C8E1] p-3">
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-[#134074]">
                      Inspection Findings
                    </span>
                    <p className="mt-0.5 whitespace-pre-wrap text-[#0B1C30]/80">
                      {completedAssignment?.inspectionNotes ||
                        'No inspection record submitted yet.'}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#B7C8E1] p-3">
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-[#134074]">
                      Repair Summary
                    </span>
                    <p className="mt-0.5 text-[#0B1C30]/80">
                      {completedAssignment?.repairSummary || 'Awaiting completion summary.'}
                    </p>
                  </div>
                </div>
              </Card>
            </div>
          </div>

          {/* Assign Ground Team Modal */}
          <Modal
            isOpen={assignModalOpen}
            onClose={() => setAssignModalOpen(false)}
            title="Assign Ground Team Officer"
            subtitle={`Select an active field officer from ${localityName}.`}
            size="lg"
            footer={
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setAssignModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  disabled={!selectedOfficerId || submitting}
                  onClick={handleConfirmAssignment}
                >
                  {submitting ? 'Assigning...' : 'Confirm Assignment'}
                </Button>
              </div>
            }
          >
            <div className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0B1C30]">
                    Incident Priority
                  </label>
                  <select
                    value={assignPriority}
                    onChange={(e) => setAssignPriority(e.target.value)}
                    className="w-full rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-xs text-[#0B1C30]"
                  >
                    <option value="CRITICAL">CRITICAL</option>
                    <option value="HIGH">HIGH</option>
                    <option value="MEDIUM">MEDIUM</option>
                    <option value="LOW">LOW</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0B1C30]">
                    Assignment Note (Optional)
                  </label>
                  <input
                    type="text"
                    value={assignNote}
                    onChange={(e) => setAssignNote(e.target.value)}
                    placeholder="Dispatch guidance for officer..."
                    className="w-full rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-xs text-[#0B1C30]"
                  />
                </div>
              </div>

              {officers.length === 0 ? (
                <p className="py-4 text-center text-xs text-[#0B1C30]/65">
                  No active Ground Team members found in {localityName}.
                </p>
              ) : (
                officers.map((officer) => {
                  const isSelected = String(selectedOfficerId) === String(officer.id);
                  const isInactive = officer.isActive === false;
                  return (
                    <button
                      key={officer.id}
                      type="button"
                      disabled={isInactive}
                      onClick={() => setSelectedOfficerId(String(officer.id))}
                      className={`w-full rounded-xl border p-3.5 text-left transition ${
                        isInactive
                          ? 'cursor-not-allowed border-slate-200 bg-slate-50 opacity-60'
                          : isSelected
                            ? 'border-[#0B2545] bg-[#EAF1FF]'
                            : 'border-[#B7C8E1] bg-white hover:bg-[#EAF1FF]'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-[#0B1C30]">
                            {officer.name}{' '}
                            <span className="font-mono text-xs text-[#134074]">
                              ({officer.employeeCode})
                            </span>
                          </p>
                          <p className="text-[11px] text-[#0B1C30]/70">
                            Active Tasks: {officer.activeCount} • Workload:{' '}
                            {officer.workloadPercent}%
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          {officer.isOverloaded && <Badge variant="ink">High Workload</Badge>}
                          <StatusBadge
                            status={
                              officer.availability === 'AVAILABLE'
                                ? 'AVAILABLE'
                                : officer.availability === 'BUSY'
                                  ? 'WARNING'
                                  : 'INACTIVE'
                            }
                            label={officer.availability}
                          />
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </Modal>

          {/* Status / Verification Decision Modal */}
          <Modal
            isOpen={Boolean(verifyModal)}
            onClose={() => setVerifyModal(null)}
            title={
              verifyModal === 'APPROVE'
                ? `Approve Work — ${incident.incidentCode}`
                : verifyModal === 'REJECT_WORK'
                  ? `Reject Submitted Work — ${incident.incidentCode}`
                  : verifyModal === 'REJECT_REPORT'
                    ? `Reject Report — ${incident.incidentCode}`
                    : verifyModal === 'DUPLICATE'
                      ? `Mark Duplicate — ${incident.incidentCode}`
                      : verifyModal === 'CLOSE'
                        ? `Close Incident — ${incident.incidentCode}`
                        : `Start Review — ${incident.incidentCode}`
            }
            footer={
              <div className="flex justify-end gap-2">
                <Button variant="ghost" size="sm" onClick={() => setVerifyModal(null)}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  form="lh-verify-form"
                  variant="primary"
                  size="sm"
                  disabled={submitting}
                >
                  {submitting ? 'Submitting...' : 'Confirm'}
                </Button>
              </div>
            }
          >
            <form id="lh-verify-form" onSubmit={handleStatusDecision} className="space-y-3 text-xs">
              {verifyModal === 'DUPLICATE' && (
                <div>
                  <label className="mb-1 block font-semibold text-[#0B1C30]">
                    Original Incident ID (numeric)
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={duplicateOfId}
                    onChange={(e) => setDuplicateOfId(e.target.value)}
                    placeholder="e.g., 101"
                    className="w-full rounded-xl border border-[#B7C8E1] px-3 py-2 text-xs text-[#0B1C30]"
                  />
                </div>
              )}
              <div>
                <label className="mb-1 block font-semibold text-[#0B1C30]">
                  {verifyModal === 'REJECT_WORK' || verifyModal === 'REJECT_REPORT'
                    ? 'Reason / Resubmission Instructions (Required, min 5 chars)'
                    : 'Status Transition Note'}
                </label>
                <textarea
                  rows={3}
                  value={verifyNote}
                  onChange={(e) => setVerifyNote(e.target.value)}
                  placeholder="Enter verification feedback or review note..."
                  className="w-full rounded-xl border border-[#B7C8E1] px-3 py-2 text-xs text-[#0B1C30]"
                />
              </div>
            </form>
          </Modal>

          {/* View Evidence Modal */}
          <Modal
            isOpen={evidenceModalOpen}
            onClose={() => setEvidenceModalOpen(false)}
            title={`Evidence Files — ${incident.incidentCode}`}
            footer={
              <Button variant="primary" size="sm" onClick={() => setEvidenceModalOpen(false)}>
                Close
              </Button>
            }
          >
            {incident.media.length === 0 ? (
              <p className="text-xs text-[#0B1C30]/75">No media files attached.</p>
            ) : (
              <div className="space-y-2.5 text-xs">
                {incident.media.map((ev) => (
                  <a
                    key={ev.id}
                    href={resolveMediaUrl(ev.mediaUrl)}
                    target="_blank"
                    rel="noreferrer"
                    className="block rounded-xl border border-[#B7C8E1] bg-[#EAF1FF] p-3 hover:bg-[#DCEAF7]"
                  >
                    <p className="font-bold text-[#0B1C30]">
                      {ev.evidenceStage || 'REPORT'} {ev.mediaType}
                    </p>
                    <p className="text-[#134074]">
                      Uploaded {formatDateTime(ev.createdAt)} • Click to view
                    </p>
                  </a>
                ))}
              </div>
            )}
          </Modal>

          {/* Review Inspection Modal */}
          <Modal
            isOpen={inspectionModalOpen}
            onClose={() => setInspectionModalOpen(false)}
            title={`Inspection Review — ${incident.incidentCode}`}
            footer={
              <Button variant="primary" size="sm" onClick={() => setInspectionModalOpen(false)}>
                Close
              </Button>
            }
          >
            <div className="rounded-xl border border-[#B7C8E1] bg-[#EAF1FF] p-4 text-xs text-[#0B1C30]">
              <p className="font-bold text-[#134074]">Field Inspection Findings</p>
              <pre className="mt-1.5 whitespace-pre-wrap font-sans">
                {completedAssignment?.inspectionNotes || 'Inspection report not submitted yet.'}
              </pre>
            </div>
          </Modal>

          {/* Repair Progress Modal */}
          <Modal
            isOpen={repairModalOpen}
            onClose={() => setRepairModalOpen(false)}
            title={`Repair Progress — ${incident.incidentCode}`}
            footer={
              <Button variant="primary" size="sm" onClick={() => setRepairModalOpen(false)}>
                Close
              </Button>
            }
          >
            <div className="flex items-start gap-2.5 rounded-xl border border-[#B7C8E1] bg-[#EAF1FF] p-4 text-xs text-[#0B1C30]">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#134074]" />
              <div>
                <p className="font-bold">Current Incident Status: {incident.status}</p>
                <p className="mt-1">
                  {completedAssignment?.repairSummary || 'Awaiting completion summary from Ground Team.'}
                </p>
              </div>
            </div>
          </Modal>
        </>
      )}
    </DataStateView>
  );
}

export default function LocalityHeadIncidentDetailPage({ params }) {
  const { id } = use(params);

  return (
    <LocalityHeadShell
      activeItemId="incidents"
      title={`Incident #${id}`}
      breadcrumbs={[
        { label: 'Incident Management', href: '/locality-head/incidents' },
        { label: `#${id}` },
      ]}
      headerRightSlot={
        <Link href="/locality-head/incidents">
          <Button variant="secondary" size="sm">
            <ArrowLeft className="h-4 w-4" />
            All Incidents
          </Button>
        </Link>
      }
    >
      <IncidentDetailContent incidentId={id} />
    </LocalityHeadShell>
  );
}
