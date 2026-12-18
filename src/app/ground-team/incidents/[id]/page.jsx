'use client';

import { use, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Camera,
  ClipboardCheck,
  ExternalLink,
  MapPin,
  Navigation,
  RefreshCw,
  ShieldAlert,
  Upload,
  UserCheck,
  Video,
  Wrench,
} from 'lucide-react';
import { MapCard } from '../../../../components/maps/index.js';
import {
  Badge,
  Button,
  Card,
  DataStateView,
  StatusBadge,
} from '../../../../components/ui/index.js';
import { assignmentService } from '../../../../features/assignments/assignmentService.js';
import { useGroundTeamAuth } from '../../../../features/ground-team/GroundTeamAuthContext.jsx';
import { GroundTeamShell } from '../../../../features/ground-team/GroundTeamShell.jsx';
import {
  formatDateTime,
  getAssignmentActionButtons,
  normalizeGroundTeamIncident,
} from '../../../../features/ground-team/groundTeamFormatters.js';
import { incidentService } from '../../../../features/incidents/incidentService.js';
import { getUserErrorMessage } from '../../../../lib/apiError.js';
import {
  createInitialDataState,
  DATA_SOURCE,
  DATA_STATUS,
  toErrorState,
  toLoadingState,
} from '../../../../lib/dataState.js';
import { resolveMediaUrl } from '../../../../lib/env.js';

function GroundTeamIncidentDetailContent({ incidentId }) {
  const { user, refreshUnreadCount } = useGroundTeamAuth();
  const [state, setState] = useState(() =>
    createInitialDataState({ source: DATA_SOURCE.LIVE_API })
  );
  const [nearbyIncidents, setNearbyIncidents] = useState([]);
  const [statusNote, setStatusNote] = useState('');
  const [busyAction, setBusyAction] = useState('');
  const [actionFeedback, setActionFeedback] = useState({ type: '', text: '' });
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [uploadingMedia, setUploadingMedia] = useState(false);

  const loadIncident = useCallback(async () => {
    setState((prev) => (prev.data ? prev : toLoadingState(prev)));
    try {
      const [detailRes, listRes] = await Promise.all([
        incidentService.getIncidentById(incidentId),
        incidentService.listIncidents({ limit: 5 }).catch(() => null),
      ]);

      const rawIncident = detailRes?.data?.incident;
      const normalized = normalizeGroundTeamIncident(rawIncident, user?.id);

      const others = (listRes?.data?.incidents || [])
        .map((item) => normalizeGroundTeamIncident(item, user?.id))
        .filter((item) => item && Number(item.id) !== Number(incidentId))
        .slice(0, 3);

      setNearbyIncidents(others);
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
  }, [incidentId, user?.id]);

  useEffect(() => {
    loadIncident();
  }, [loadIncident]);

  const incident = state.data;
  const activeAssignment = incident?.latestAssignment || null;
  const actions = incident
    ? getAssignmentActionButtons(activeAssignment?.taskStatus, incident.status)
    : [];
  const hasCoords =
    incident?.latitude != null &&
    incident?.longitude != null &&
    Number.isFinite(Number(incident.latitude)) &&
    Number.isFinite(Number(incident.longitude));

  const latNum = hasCoords ? Number(incident.latitude) : null;
  const lngNum = hasCoords ? Number(incident.longitude) : null;

  const handleAction = async (action) => {
    if (!incident) return;
    setBusyAction(action.status);
    setActionFeedback({ type: '', text: '' });
    try {
      const trimmedNote = statusNote.trim() || null;
      if (action.targetType === 'assignment' && activeAssignment?.id) {
        await assignmentService.updateAssignmentStatus(activeAssignment.id, {
          taskStatus: action.status,
          ...(trimmedNote ? { note: trimmedNote } : {}),
        });
      } else {
        await incidentService.updateIncidentStatus(incident.id, {
          status: action.status,
          ...(trimmedNote ? { note: trimmedNote } : {}),
        });
      }
      setStatusNote('');
      setActionFeedback({
        type: 'success',
        text: `${incident.incidentCode} updated (${action.label}).`,
      });
      await loadIncident();
      await refreshUnreadCount();
    } catch (err) {
      setActionFeedback({
        type: 'error',
        text: getUserErrorMessage(err),
      });
    } finally {
      setBusyAction('');
    }
  };

  const handleEvidenceUpload = async (e) => {
    e.preventDefault();
    if (!incident || selectedFiles.length === 0) return;

    setUploadingMedia(true);
    setActionFeedback({ type: '', text: '' });
    try {
      await incidentService.uploadIncidentMedia(incident.id, {
        files: selectedFiles,
        evidenceStage: 'REPAIR',
      });
      setSelectedFiles([]);
      setActionFeedback({
        type: 'success',
        text: `Uploaded ${selectedFiles.length} repair evidence file(s).`,
      });
      await loadIncident();
    } catch (err) {
      setActionFeedback({
        type: 'error',
        text: getUserErrorMessage(err),
      });
    } finally {
      setUploadingMedia(false);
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
          {state.error?.message || 'Access denied or incident not assigned to your Ground Team account.'}
        </p>
        <div className="mt-4 flex justify-center gap-2">
          <Button variant="outline" size="sm" onClick={loadIncident}>
            Retry
          </Button>
          <Link href="/ground-team/my-tasks">
            <Button variant="primary" size="sm">
              Return to My Tasks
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
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left Column: Description, Workflow Bar, Media, Status History */}
          <div className="space-y-6 lg:col-span-7">
            <Card className="p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-[#134074]">
                    {activeAssignment?.taskCode ? `${activeAssignment.taskCode} • ` : ''}
                    {incident.incidentCode}
                  </span>
                  <Badge variant="mint">{incident.categoryLabel}</Badge>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={incident.priority} />
                  <StatusBadge status={incident.status} />
                  {activeAssignment?.taskStatus && (
                    <StatusBadge status={activeAssignment.taskStatus} />
                  )}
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
                  <span className="font-semibold text-[#134074]">Location</span>
                  <p className="mt-0.5 font-medium text-[#0B1C30]">{incident.address}</p>
                  <p className="text-[11px] text-[#0B1C30]/65">
                    {incident.localityName}
                    {hasCoords ? ` • ${latNum.toFixed(4)}, ${lngNum.toFixed(4)}` : ''}
                  </p>
                  {hasCoords && (
                    <a
                      href={`https://www.openstreetmap.org/?mlat=${latNum}&mlon=${lngNum}#map=16/${latNum}/${lngNum}`}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-[#134074] hover:underline"
                    >
                      <Navigation className="h-3 w-3" />
                      Open Route Map
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
                <div>
                  <span className="font-semibold text-[#134074]">Reporter &amp; Timeline</span>
                  <p className="mt-0.5 font-medium text-[#0B1C30]">
                    {incident.reporter?.name || 'Citizen Reporter'} ({incident.source || 'APP'})
                  </p>
                  <p className="text-[11px] text-[#0B1C30]/65">
                    Reported: {incident.createdAtFormatted}
                  </p>
                </div>
              </div>

              {actionFeedback.text && (
                <div
                  className={`mt-4 rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
                    actionFeedback.type === 'error'
                      ? 'border-rose-200 bg-rose-50 text-rose-800'
                      : 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  }`}
                >
                  {actionFeedback.text}
                </div>
              )}

              {/* Mobile-friendly action bar */}
              <div className="mt-5 space-y-3 border-t border-[#B7C8E1] pt-4">
                {actions.length > 0 && (
                  <input
                    type="text"
                    value={statusNote}
                    onChange={(e) => setStatusNote(e.target.value)}
                    placeholder="Optional field note before updating status..."
                    className="w-full rounded-xl border border-[#B7C8E1] bg-white px-3.5 py-2.5 text-xs text-[#0B1C30] focus:border-[#0B2545] focus:outline-none"
                  />
                )}

                <div className="flex flex-wrap gap-2">
                  {actions.map((action) => (
                    <Button
                      key={action.status}
                      type="button"
                      size="sm"
                      variant={action.variant}
                      disabled={Boolean(busyAction)}
                      className="min-h-[44px] flex-1"
                      onClick={() => handleAction(action)}
                    >
                      {busyAction === action.status ? 'Updating...' : action.label}
                    </Button>
                  ))}

                  {activeAssignment?.id &&
                    activeAssignment.taskStatus !== 'COMPLETED' &&
                    activeAssignment.taskStatus !== 'CANCELLED' && (
                      <Link
                        href={`/ground-team/inspection?assignmentId=${activeAssignment.id}`}
                        className="flex-1"
                      >
                        <Button
                          type="button"
                          size="sm"
                          variant="secondary"
                          className="min-h-[44px] w-full"
                        >
                          <Wrench className="h-4 w-4" />
                          Open Inspection Form
                        </Button>
                      </Link>
                    )}

                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={loadIncident}
                    className="min-h-[44px]"
                  >
                    <RefreshCw className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </Card>

            {/* Evidence Gallery & Repair Media Upload */}
            <Card className="p-5 sm:p-6">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h3 className="font-display text-base font-bold text-[#0B1C30]">
                    Incident &amp; Field Evidence
                  </h3>
                  <p className="text-xs text-[#0B1C30]/65">
                    Photos and videos submitted during citizen filing, inspection, and repair
                  </p>
                </div>
                <Badge variant="mint">{incident.media.length} Files</Badge>
              </div>

              {incident.media.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#B7C8E1] bg-[#EAF1FF] p-6 text-center text-xs text-[#0B1C30]/65">
                  No photos or videos are attached to this incident yet.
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
                        <div className="flex h-40 items-center justify-center bg-[#0B2545]/5">
                          {isVideo ? (
                            <video
                              controls
                              src={url}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <img
                              src={url}
                              alt={`Incident ${incident.id} ${ev.evidenceStage || 'evidence'}`}
                              className="h-full w-full object-cover"
                            />
                          )}
                        </div>
                        <div className="flex items-center justify-between gap-2 p-3">
                          <div>
                            <p className="flex items-center gap-1.5 text-xs font-bold text-[#0B1C30]">
                              {isVideo ? (
                                <Video className="h-3.5 w-3.5 text-[#134074]" />
                              ) : (
                                <Camera className="h-3.5 w-3.5 text-[#134074]" />
                              )}
                              {ev.evidenceStage || 'REPORT'} {ev.mediaType || 'IMAGE'}
                            </p>
                            <p className="mt-0.5 text-[10px] text-[#0B1C30]/65">
                              {formatDateTime(ev.createdAt)}
                            </p>
                          </div>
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

              {/* Quick Repair Photo/Video Upload */}
              <form
                onSubmit={handleEvidenceUpload}
                className="mt-4 rounded-xl border border-dashed border-[#B7C8E1] bg-[#F4F8FC] p-4"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#134074]">
                    <Upload className="h-4 w-4" />
                    <span>
                      {selectedFiles.length > 0
                        ? `${selectedFiles.length} repair evidence file(s) ready`
                        : 'Attach additional repair photo/video'}
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,video/mp4,video/quicktime,video/webm"
                      multiple
                      onChange={(e) => setSelectedFiles(Array.from(e.target.files || []).slice(0, 5))}
                      className="hidden"
                    />
                  </label>
                  <Button
                    type="submit"
                    size="sm"
                    variant="primary"
                    disabled={selectedFiles.length === 0 || uploadingMedia}
                  >
                    {uploadingMedia ? 'Uploading...' : 'Upload Repair Evidence'}
                  </Button>
                </div>
              </form>
            </Card>

            {/* Status History */}
            <Card className="p-5 sm:p-6">
              <h3 className="font-display text-base font-bold text-[#0B1C30]">
                Status History
              </h3>
              <p className="mt-0.5 text-xs text-[#0B1C30]/65">
                Audit trail of verified workflow transitions for {incident.incidentCode}
              </p>

              {incident.statusHistory.length === 0 ? (
                <p className="mt-4 text-xs text-[#0B1C30]/65">No status transitions recorded.</p>
              ) : (
                <ol className="mt-4 space-y-4 border-l-2 border-[#B7C8E1] pl-4">
                  {incident.statusHistory.map((step, idx) => (
                    <li key={step.id || `${step.newStatus}-${idx}`} className="relative">
                      <span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full border-2 border-white bg-[#0B2545]" />
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge status={step.newStatus} />
                        {step.oldStatus && (
                          <span className="text-[11px] text-[#0B1C30]/55">
                            from {String(step.oldStatus).replace(/_/g, ' ')}
                          </span>
                        )}
                        <span className="text-[11px] font-medium text-[#0B1C30]/60">
                          {formatDateTime(step.createdAt)}
                        </span>
                      </div>
                      {step.note && (
                        <p className="mt-1 text-xs text-[#0B1C30]/85">{step.note}</p>
                      )}
                      {step.changedByUser?.name && (
                        <p className="mt-0.5 text-[11px] font-medium text-[#134074]">
                          By: {step.changedByUser.name} ({step.changedByUser.role})
                        </p>
                      )}
                    </li>
                  ))}
                </ol>
              )}
            </Card>
          </div>

          {/* Right Column: Location Map & Assignment Details */}
          <div className="space-y-6 lg:col-span-5">
            <MapCard
              title="Incident Location Map"
              subtitle={
                hasCoords
                  ? `${incident.address} (${latNum.toFixed(4)}, ${lngNum.toFixed(4)})`
                  : `${incident.address} (No GPS coordinates)`
              }
              center={hasCoords ? [latNum, lngNum] : [12.9716, 77.5946]}
              zoom={hasCoords ? 15 : 12}
              height={280}
              markers={
                hasCoords
                  ? [
                      {
                        id: incident.id,
                        title: `${incident.incidentCode} • ${incident.categoryLabel}`,
                        position: [latNum, lngNum],
                        status: incident.priority,
                        description: incident.address,
                      },
                    ]
                  : []
              }
            />

            <Card className="p-5 sm:p-6">
              <div className="mb-4 flex items-center gap-2">
                <UserCheck className="h-5 w-5 text-[#134074]" />
                <h3 className="font-display text-base font-bold text-[#0B1C30]">
                  Assignment Details
                </h3>
              </div>

              {!activeAssignment ? (
                <p className="text-xs text-[#0B1C30]/65">
                  Assignment metadata is linked to your Ground Team account.
                </p>
              ) : (
                <div className="space-y-3 text-xs">
                  <div className="rounded-xl border border-[#B7C8E1] p-3">
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-[#134074]">
                      Assigned By
                    </span>
                    <p className="mt-0.5 font-semibold text-[#0B1C30]">
                      {activeAssignment.assignedByName}
                    </p>
                    <p className="text-[11px] text-[#0B1C30]/65">
                      Assigned: {activeAssignment.assignedAtFormatted}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#B7C8E1] p-3">
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-[#134074]">
                      Assignment Status
                    </span>
                    <div className="mt-1 flex items-center gap-2">
                      <StatusBadge status={activeAssignment.taskStatus} />
                      <span className="text-[11px] text-[#0B1C30]/70">
                        {activeAssignment.taskCode}
                      </span>
                    </div>
                  </div>

                  {activeAssignment.inspectionNotes && (
                    <div className="rounded-xl border border-[#B7C8E1] bg-[#F4F8FC] p-3">
                      <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-[#134074]">
                        <ClipboardCheck className="h-3.5 w-3.5" />
                        Latest Field Inspection Notes
                      </span>
                      <pre className="mt-1 whitespace-pre-wrap font-sans text-xs text-[#0B1C30]/85">
                        {activeAssignment.inspectionNotes}
                      </pre>
                    </div>
                  )}

                  {activeAssignment.repairSummary && (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3">
                      <span className="text-[11px] font-bold uppercase tracking-wide text-emerald-800">
                        Repair Summary
                      </span>
                      <p className="mt-1 text-xs text-[#0B1C30]/85">
                        {activeAssignment.repairSummary}
                      </p>
                    </div>
                  )}

                  <div className="flex items-center gap-2 pt-1 text-[11px] text-[#0B1C30]/65">
                    <MapPin className="h-3.5 w-3.5 text-[#134074]" />
                    <span>
                      Verify exact valve or pipe segment on-site before excavation.
                    </span>
                  </div>
                </div>
              )}
            </Card>

            {nearbyIncidents.length > 0 && (
              <Card className="p-5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#134074]">
                  Other Assigned Incidents
                </h3>
                <div className="mt-3 space-y-2">
                  {nearbyIncidents.map((other) => (
                    <Link
                      key={other.id}
                      href={`/ground-team/incidents/${other.id}`}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[#B7C8E1] p-2.5 text-xs hover:bg-[#EAF1FF]"
                    >
                      <div className="min-w-0">
                        <p className="font-mono font-bold text-[#134074]">
                          {other.incidentCode} • {other.categoryLabel}
                        </p>
                        <p className="truncate text-[11px] text-[#0B1C30]/75">
                          {other.address}
                        </p>
                      </div>
                      <StatusBadge status={other.status} />
                    </Link>
                  ))}
                </div>
              </Card>
            )}
          </div>
        </div>
      )}
    </DataStateView>
  );
}

export default function GroundTeamIncidentDetailPage({ params }) {
  const { id } = use(params);

  return (
    <GroundTeamShell
      activeItemId="assigned-incidents"
      title={`Incident #${id}`}
      breadcrumbs={[
        { label: 'Assigned Incidents', href: '/ground-team/incidents' },
        { label: `#${id}` },
      ]}
      headerRightSlot={
        <Link href="/ground-team/my-tasks">
          <Button variant="secondary" size="sm">
            <ArrowLeft className="h-4 w-4" />
            My Tasks
          </Button>
        </Link>
      }
    >
      <GroundTeamIncidentDetailContent incidentId={id} />
    </GroundTeamShell>
  );
}
