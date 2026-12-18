'use client';

import { use, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Camera,
  MapPin,
  Shield,
  Video,
} from 'lucide-react';
import { Badge, Button, Card, DataStateView, StatusBadge } from '../../../../components/ui/index.js';
import { useCitizenAuth } from '../../../../features/citizen/CitizenAuthContext.jsx';
import {
  formatDateTime,
  normalizeCitizenIncident,
} from '../../../../features/citizen/citizenFormatters.js';
import { CitizenShell } from '../../../../features/citizen/CitizenShell.jsx';
import { incidentService } from '../../../../features/incidents/incidentService.js';
import {
  createInitialDataState,
  DATA_SOURCE,
  DATA_STATUS,
  toErrorState,
  toLoadingState,
  toSuccessState,
} from '../../../../lib/dataState.js';
import { resolveMediaUrl } from '../../../../lib/env.js';

function ComplaintDetailsContent({ complaintId }) {
  const { isAuthenticated } = useCitizenAuth();
  const [state, setState] = useState(() =>
    createInitialDataState({ source: DATA_SOURCE.LIVE_API })
  );

  const loadIncident = useCallback(async () => {
    if (!isAuthenticated || !Number.isInteger(complaintId) || complaintId <= 0) return;
    setState((prev) => toLoadingState(prev));
    try {
      const res = await incidentService.getIncidentById(complaintId);
      const raw = res?.data?.incident;
      setState(
        toSuccessState(raw ? normalizeCitizenIncident(raw) : null, {
          source: DATA_SOURCE.LIVE_API,
        })
      );
    } catch (err) {
      setState((prev) => toErrorState(err, prev));
    }
  }, [complaintId, isAuthenticated]);

  useEffect(() => {
    loadIncident();
  }, [loadIncident]);

  const complaint = state.data;

  return (
    <DataStateView
      status={state.status === DATA_STATUS.IDLE ? DATA_STATUS.LOADING : state.status}
      error={state.error}
      loadingVariant="card"
      emptyTitle={`Complaint #${complaintId} not found`}
      emptyDescription="The complaint does not exist or is outside your citizen account scope."
      onRetry={loadIncident}
    >
      {complaint && (
        <>
          <Card className="p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-sm font-bold text-[#134074]">#{complaint.id}</span>
                  <StatusBadge status={complaint.status} />
                  <StatusBadge status={complaint.priority} />
                  <Badge variant="mint">{complaint.locationSource}</Badge>
                </div>
                <h2 className="mt-2 font-display text-xl font-bold text-[#0B1C30]">
                  {complaint.categoryLabel}
                </h2>
                <p className="mt-1 text-sm text-[#0B1C30]/80">{complaint.description}</p>
              </div>

              <div className="rounded-xl border border-[#B7C8E1]/60 bg-[#EAF1FF] px-4 py-3 text-xs">
                <p className="font-semibold text-[#134074]">Submitted At</p>
                <p className="mt-0.5 font-bold text-[#0B1C30]">
                  {complaint.createdAtFormatted}
                </p>
              </div>
            </div>

            <div className="mt-5 grid gap-4 border-t border-[#B7C8E1]/60 pt-4 text-xs sm:grid-cols-3">
              <div className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#134074]" />
                <div>
                  <p className="font-semibold text-[#134074]">Address &amp; Locality</p>
                  <p className="text-[#0B1C30]">
                    {complaint.address} ({complaint.localityName})
                  </p>
                </div>
              </div>
              <div>
                <p className="font-semibold text-[#134074]">Coordinates</p>
                <p className="font-mono text-[#0B1C30]">
                  {complaint.latitude}, {complaint.longitude}
                </p>
              </div>
              <div>
                <p className="font-semibold text-[#134074]">Intake Source</p>
                <p className="text-[#0B1C30]">{complaint.source || 'CITIZEN_APP'}</p>
              </div>
            </div>
          </Card>

          <section className="grid gap-6 lg:grid-cols-3">
            <Card className="p-6 lg:col-span-2">
              <h3 className="font-display text-base font-bold text-[#0B1C30]">
                Complaint Status Timeline
              </h3>
              {Array.isArray(complaint.statusHistory) && complaint.statusHistory.length > 0 ? (
                <ol className="mt-4 space-y-4 border-l-2 border-[#5B9BD5] pl-5">
                  {complaint.statusHistory.map((step) => (
                    <li key={step.id} className="relative">
                      <span className="absolute -left-[25px] top-1 h-3 w-3 rounded-full border-2 border-white bg-[#0B2545]" />
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge status={step.newStatus} />
                        <span className="text-xs font-medium text-[#134074]">
                          {formatDateTime(step.createdAt)}
                        </span>
                      </div>
                      <p className="mt-1 text-sm font-medium text-[#0B1C30]">
                        {step.note || `Transitioned to ${step.newStatus}`}
                      </p>
                      <p className="text-xs text-[#0B1C30]/65">
                        Updated by: {step.changer?.name || 'System'} ({step.changer?.role || 'STAFF'})
                      </p>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="mt-3 text-xs text-[#38485D]">No timeline events recorded yet.</p>
              )}
            </Card>

            <div className="space-y-6">
              <Card className="p-5">
                <h3 className="font-display text-base font-bold text-[#0B1C30]">
                  Assigned Ground Team
                </h3>
                {Array.isArray(complaint.assignments) && complaint.assignments.length > 0 ? (
                  <div className="mt-3 space-y-3">
                    {complaint.assignments.map((assign) => (
                      <div
                        key={assign.id}
                        className="space-y-2 rounded-xl border border-[#B7C8E1]/60 bg-[#EAF1FF] p-3.5 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-[#0B1C30]">
                            {assign.groundTeam?.name || `Officer #${assign.groundTeamId}`}
                          </span>
                          <StatusBadge status={assign.taskStatus} />
                        </div>
                        <p className="flex items-center gap-1.5 text-[#134074]">
                          <Shield className="h-3.5 w-3.5" />
                          Assigned {formatDateTime(assign.assignedAt)}
                        </p>
                        {assign.inspectionNotes && (
                          <p className="text-[#0B1C30]/80">
                            <strong>Inspection:</strong> {assign.inspectionNotes}
                          </p>
                        )}
                        {assign.repairSummary && (
                          <p className="text-[#0B1C30]/80">
                            <strong>Resolution:</strong> {assign.repairSummary}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-3 text-xs text-[#0B1C30]/70">
                    No Ground Team assigned yet. Pending Locality Head review.
                  </p>
                )}
              </Card>

              <Card className="p-5">
                <h3 className="font-display text-base font-bold text-[#0B1C30]">
                  Uploaded Evidence
                </h3>
                {!Array.isArray(complaint.media) || complaint.media.length === 0 ? (
                  <p className="mt-3 text-xs text-[#0B1C30]/70">No photo or video uploaded.</p>
                ) : (
                  <div className="mt-3 space-y-3">
                    {complaint.media.map((ev) => {
                      const src = resolveMediaUrl(ev.mediaUrl);
                      return (
                        <div
                          key={ev.id}
                          className="space-y-2 rounded-xl border border-[#B7C8E1] bg-[#EAF1FF] p-3 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              {ev.mediaType === 'IMAGE' ? (
                                <Camera className="h-4 w-4 text-[#134074]" />
                              ) : (
                                <Video className="h-4 w-4 text-[#134074]" />
                              )}
                              <div>
                                <p className="font-semibold text-[#0B1C30]">
                                  Stage: {ev.evidenceStage || 'REPORT'}
                                </p>
                                <p className="text-[11px] text-[#0B1C30]/65">
                                  {ev.mimeType} • {ev.fileSizeBytes ? `${Math.round(ev.fileSizeBytes / 1024)} KB` : 'File'}
                                </p>
                              </div>
                            </div>
                            <Badge variant="mint">{ev.mediaType}</Badge>
                          </div>
                          {ev.mediaType === 'IMAGE' && src && (
                            <img
                              src={src}
                              alt={`Incident #${complaint.id} evidence`}
                              className="max-h-48 w-full rounded-lg object-cover"
                            />
                          )}
                          {ev.mediaType === 'VIDEO' && src && (
                            <video src={src} controls className="max-h-48 w-full rounded-lg bg-black" />
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </Card>
            </div>
          </section>
        </>
      )}
    </DataStateView>
  );
}

export default function ComplaintDetailsPage({ params }) {
  const resolvedParams = use(params);
  const complaintId = Number(resolvedParams?.id);

  return (
    <CitizenShell
      activeItemId="my-complaints"
      title={`Complaint #${resolvedParams?.id || ''} Details`}
      breadcrumbs={[
        { label: 'My Complaints', href: '/citizen/my-complaints' },
        { label: `#${resolvedParams?.id || ''}` },
      ]}
      headerRightSlot={
        <Link href="/citizen/my-complaints">
          <Button variant="outline" size="sm">
            <ArrowLeft className="h-3.5 w-3.5" />
            All Complaints
          </Button>
        </Link>
      }
    >
      <ComplaintDetailsContent complaintId={complaintId} />
    </CitizenShell>
  );
}
