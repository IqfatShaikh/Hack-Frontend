'use client';

import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Trash2,
  Upload,
  Video,
  Wrench,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  DataStateView,
  LoadingSkeleton,
  Modal,
  StatusBadge,
} from '../../../components/ui/index.js';
import { assignmentService } from '../../../features/assignments/assignmentService.js';
import { useGroundTeamAuth } from '../../../features/ground-team/GroundTeamAuthContext.jsx';
import { GroundTeamShell } from '../../../features/ground-team/GroundTeamShell.jsx';
import {
  buildStructuredInspectionNotes,
  formatDateTime,
  normalizeAssignmentRecord,
} from '../../../features/ground-team/groundTeamFormatters.js';
import { incidentService } from '../../../features/incidents/incidentService.js';
import { getUserErrorMessage } from '../../../lib/apiError.js';
import {
  createInitialDataState,
  DATA_SOURCE,
  DATA_STATUS,
  toErrorState,
  toLoadingState,
} from '../../../lib/dataState.js';

const CHECKLIST_ITEMS = [
  { id: 'safety', label: 'Site perimeter & safety cones secured' },
  { id: 'valve', label: 'Nearest isolation valve accessibility verified' },
  { id: 'joint', label: 'Pipe wall, gasket & joint seam physically inspected' },
  { id: 'soil', label: 'Surrounding soil pooling / erosion checked' },
  { id: 'pressure', label: 'Post-inspection line pressure stability noted' },
];

const PIPELINE_CONDITIONS = [
  { value: 'INTACT', label: 'Intact' },
  { value: 'MINOR_WEAR', label: 'Minor Wear' },
  { value: 'CRACKED_JOINT', label: 'Cracked Joint' },
  { value: 'CORRODED_SEGMENT', label: 'Corroded Segment' },
  { value: 'BURST_FAILURE', label: 'Burst / Split Pipe' },
];

const FLOW_OBSERVATIONS = [
  { value: 'NORMAL_FLOW', label: 'Normal Flow' },
  { value: 'REDUCED_PRESSURE', label: 'Reduced Pressure' },
  { value: 'HIGH_SEEPAGE', label: 'Active Seepage / Leak' },
  { value: 'ISOLATED_SHUTOFF', label: 'Isolated / Shut Off' },
];

const REPAIR_OPTIONS = [
  { value: 'NO_MONITORING_ONLY', label: 'No Repair Needed (Monitor)' },
  { value: 'MINOR_CLAMP_SEAL', label: 'Minor Clamp / Gasket Seal' },
  { value: 'PART_REPLACEMENT', label: 'Section / Valve Replacement' },
  { value: 'COMPLETED_ON_SITE', label: 'Repair Completed On Site' },
];

function InspectionFormInner() {
  const searchParams = useSearchParams();
  const initialAssignmentId = searchParams.get('assignmentId');
  const initialTaskId = searchParams.get('taskId');
  const { refreshUnreadCount } = useGroundTeamAuth();

  const [state, setState] = useState(() =>
    createInitialDataState({ source: DATA_SOURCE.LIVE_API })
  );
  const [selectedAssignmentId, setSelectedAssignmentId] = useState('');
  const [checklist, setChecklist] = useState({
    safety: true,
    valve: true,
    joint: false,
    soil: false,
    pressure: false,
  });
  const [pipelineCondition, setPipelineCondition] = useState('MINOR_WEAR');
  const [leakageObservation, setLeakageObservation] = useState('');
  const [flowObservation, setFlowObservation] = useState('HIGH_SEEPAGE');
  const [flowNotes, setFlowNotes] = useState('');
  const [repairRequired, setRepairRequired] = useState('MINOR_CLAMP_SEAL');
  const [markCompleted, setMarkCompleted] = useState(false);
  const [inspectionNotes, setInspectionNotes] = useState('');
  const [repairSummary, setRepairSummary] = useState('');
  const [photos, setPhotos] = useState([]);
  const [videos, setVideos] = useState([]);
  const [error, setError] = useState('');
  const [mediaWarning, setMediaWarning] = useState('');
  const [pendingMediaRetry, setPendingMediaRetry] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [retryingMedia, setRetryingMedia] = useState(false);
  const [submittedRecord, setSubmittedRecord] = useState(null);

  const loadAssignableTasks = useCallback(async () => {
    setState((prev) => (prev.data ? prev : toLoadingState(prev)));
    try {
      const res = await assignmentService.listAssignments();
      const raw = res?.data?.assignments || [];
      const activeTasks = raw
        .map(normalizeAssignmentRecord)
        .filter((t) => t && t.taskStatus !== 'COMPLETED' && t.taskStatus !== 'CANCELLED');

      setState({
        status: DATA_STATUS.SUCCESS,
        source: DATA_SOURCE.LIVE_API,
        error: null,
        data: activeTasks,
        lastUpdatedAt: new Date().toISOString(),
      });

      setSelectedAssignmentId((prevSelected) => {
        if (
          prevSelected &&
          activeTasks.some((t) => String(t.id) === String(prevSelected))
        ) {
          return prevSelected;
        }
        const byAssignment = initialAssignmentId
          ? activeTasks.find((t) => String(t.id) === String(initialAssignmentId))
          : null;
        const byIncident = initialTaskId
          ? activeTasks.find((t) => String(t.incidentId) === String(initialTaskId))
          : null;
        const chosen = byAssignment || byIncident || activeTasks[0];
        return chosen ? String(chosen.id) : '';
      });
    } catch (err) {
      setState((prev) => toErrorState(err, prev));
    }
  }, [initialAssignmentId, initialTaskId]);

  useEffect(() => {
    loadAssignableTasks();
  }, [loadAssignableTasks]);

  const assignableTasks = useMemo(() => state.data || [], [state.data]);

  const activeTask = useMemo(
    () =>
      assignableTasks.find((t) => String(t.id) === String(selectedAssignmentId)) ||
      assignableTasks[0] ||
      null,
    [assignableTasks, selectedAssignmentId]
  );

  const toggleChecklist = (id) => {
    setChecklist((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handlePhotoUpload = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const valid = files.filter((f) => f.size <= 10 * 1024 * 1024);
    if (valid.length !== files.length) {
      setError('Some selected images exceed the 10 MB backend upload limit.');
    }
    const items = valid.slice(0, 4).map((file, idx) => ({
      id: `${Date.now()}-${idx}-${file.name}`,
      name: file.name,
      file,
      previewUrl: URL.createObjectURL(file),
    }));
    setPhotos((prev) => [...prev, ...items].slice(0, 4));
    e.target.value = '';
  };

  const handleVideoUpload = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const valid = files.filter((f) => f.size <= 50 * 1024 * 1024);
    if (valid.length !== files.length) {
      setError('Some selected videos exceed the 50 MB backend upload limit.');
    }
    const items = valid.slice(0, 2).map((file, idx) => ({
      id: `vid-${Date.now()}-${idx}-${file.name}`,
      name: file.name,
      file,
      sizeMb: (file.size / (1024 * 1024)).toFixed(1),
    }));
    setVideos((prev) => [...prev, ...items].slice(0, 2));
    e.target.value = '';
  };

  const handleRetryMedia = async () => {
    if (!pendingMediaRetry || pendingMediaRetry.files.length === 0) return;
    setRetryingMedia(true);
    setMediaWarning('');
    try {
      await incidentService.uploadIncidentMedia(pendingMediaRetry.incidentId, {
        files: pendingMediaRetry.files,
        evidenceStage: pendingMediaRetry.evidenceStage,
      });
      setPendingMediaRetry(null);
      setPhotos([]);
      setVideos([]);
      setMediaWarning('');
      setSubmittedRecord((prev) => (prev ? { ...prev, mediaSynced: true } : prev));
    } catch (err) {
      setMediaWarning(
        `Inspection is saved, but media upload still failed: ${getUserErrorMessage(err)}`
      );
    } finally {
      setRetryingMedia(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMediaWarning('');

    if (!activeTask) {
      setError('No active field assignment selected.');
      return;
    }
    if (!leakageObservation.trim()) {
      setError('Please describe the leakage observation on site.');
      return;
    }
    if (!inspectionNotes.trim() || inspectionNotes.trim().length < 5) {
      setError('Please add clear field inspection notes (at least 5 characters).');
      return;
    }
    if (markCompleted && repairSummary.trim().length < 5) {
      setError('Please enter a repair summary (at least 5 characters) before marking work complete.');
      return;
    }

    const structuredNotes = buildStructuredInspectionNotes({
      checklist: CHECKLIST_ITEMS.map((item) => ({
        label: item.label,
        checked: Boolean(checklist[item.id]),
      })),
      pipelineCondition: pipelineCondition.replace(/_/g, ' '),
      leakageObservation,
      flowObservation: flowObservation.replace(/_/g, ' '),
      flowNotes,
      repairRequired: repairRequired.replace(/_/g, ' '),
      inspectionNotes,
    });

    const selectedFiles = [
      ...photos.map((p) => p.file),
      ...videos.map((v) => v.file),
    ].filter(Boolean);

    setSubmitting(true);
    try {
      const inspectionRes = await assignmentService.submitAssignmentInspection(
        activeTask.id,
        {
          inspectionNotes: structuredNotes,
          ...(repairSummary.trim() ? { repairSummary: repairSummary.trim() } : {}),
          markCompleted,
        }
      );

      let mediaSynced = selectedFiles.length === 0;
      const evidenceStage = markCompleted ? 'REPAIR' : 'INSPECTION';

      if (selectedFiles.length > 0) {
        try {
          await incidentService.uploadIncidentMedia(activeTask.incidentId, {
            files: selectedFiles,
            evidenceStage,
          });
          mediaSynced = true;
        } catch (mediaErr) {
          setPendingMediaRetry({
            incidentId: activeTask.incidentId,
            files: selectedFiles,
            evidenceStage,
          });
          setMediaWarning(
            `Inspection record saved to backend, but media upload failed: ${getUserErrorMessage(mediaErr)}. Use Retry Upload below without resubmitting the inspection.`
          );
        }
      }

      setSubmittedRecord({
        assignmentId: activeTask.id,
        taskCode: activeTask.taskCode,
        incidentId: activeTask.incidentId,
        incidentCode: activeTask.incidentCode,
        address: activeTask.address,
        checkedCount: Object.values(checklist).filter(Boolean).length,
        pipelineCondition,
        repairRequired,
        markCompleted,
        inspectionNotes: structuredNotes,
        repairSummary: repairSummary.trim() || null,
        photoCount: photos.length,
        videoCount: videos.length,
        mediaSynced,
        submittedAt: formatDateTime(
          inspectionRes?.data?.assignment?.inspectedAt || new Date().toISOString()
        ),
      });

      if (mediaSynced) {
        setPhotos([]);
        setVideos([]);
      }
      await loadAssignableTasks();
      await refreshUnreadCount();
    } catch (err) {
      setError(getUserErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DataStateView
      status={state.status}
      error={state.error}
      onRetry={loadAssignableTasks}
    >
      {assignableTasks.length === 0 && !submittedRecord && (
        <Card className="p-8 text-center">
          <h2 className="text-base font-bold text-[#0B1C30]">
            No active assignments awaiting inspection
          </h2>
          <p className="mt-1 text-xs text-[#0B1C30]/70">
            All tasks assigned to your Ground Team account are currently completed or cancelled.
          </p>
          <div className="mt-4 flex justify-center gap-2">
            <Link href="/ground-team/my-tasks">
              <Button variant="secondary" size="sm">
                View My Tasks
              </Button>
            </Link>
            <Link href="/ground-team/repair-history">
              <Button variant="primary" size="sm">
                Open Repair History
              </Button>
            </Link>
          </div>
        </Card>
      )}
      {activeTask && (
        <div className="mx-auto max-w-4xl space-y-6">
          {/* Task Selector Banner */}
          <Card className="border-[#B7C8E1] bg-[#EAF1FF] p-4 sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <Wrench className="h-4 w-4 text-[#134074]" />
                  <span className="text-xs font-bold uppercase tracking-wider text-[#134074]">
                    Active Field Assignment
                  </span>
                </div>
                <p className="mt-1 text-sm font-bold text-[#0B1C30]">
                  {activeTask.incidentCode} • {activeTask.categoryLabel}
                </p>
                <p className="text-xs text-[#0B1C30]/75">
                  {activeTask.address} ({activeTask.localityName})
                </p>
              </div>

              <div className="flex flex-col gap-2 sm:items-end">
                <StatusBadge status={activeTask.taskStatus} />
                <select
                  aria-label="Select assigned task"
                  value={activeTask.id}
                  onChange={(e) => setSelectedAssignmentId(e.target.value)}
                  className="min-h-[40px] rounded-xl border border-[#B7C8E1] bg-white px-3 py-1.5 text-xs font-medium text-[#0B1C30] focus:border-[#0B2545] focus:outline-none"
                >
                  {assignableTasks.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.taskCode} • {t.incidentCode} ({t.categoryLabel})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </Card>

          {mediaWarning && (
            <Card className="border-amber-300 bg-amber-50 p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-2.5 text-xs text-amber-900">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                  <span>{mediaWarning}</span>
                </div>
                {pendingMediaRetry && (
                  <Button
                    type="button"
                    size="sm"
                    variant="primary"
                    disabled={retryingMedia}
                    onClick={handleRetryMedia}
                    className="shrink-0"
                  >
                    {retryingMedia ? 'Retrying...' : 'Retry Media Upload'}
                  </Button>
                )}
              </div>
            </Card>
          )}

          {/* Mobile-friendly Inspection Form */}
          <Card className="p-5 sm:p-6">
            <form onSubmit={handleSubmit} className="space-y-6">
              {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
                  {error}
                </div>
              )}

              {/* Checklist */}
              <div>
                <div className="mb-2.5 flex items-center justify-between">
                  <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#134074]">
                    <ClipboardCheck className="h-4 w-4" />
                    Inspection Checklist
                  </label>
                  <Badge variant="mint">
                    {Object.values(checklist).filter(Boolean).length}/{CHECKLIST_ITEMS.length}{' '}
                    Checked
                  </Badge>
                </div>

                <div className="space-y-2">
                  {CHECKLIST_ITEMS.map((item) => {
                    const checked = Boolean(checklist[item.id]);
                    return (
                      <label
                        key={item.id}
                        className={`flex min-h-[46px] cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2.5 text-xs transition ${
                          checked
                            ? 'border-[#0B2545] bg-[#EAF1FF] font-semibold text-[#0B1C30]'
                            : 'border-[#B7C8E1] bg-white text-[#0B1C30]/85'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleChecklist(item.id)}
                          className="h-4 w-4 accent-[#0B2545]"
                        />
                        <span>{item.label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Pipeline Condition */}
              <div>
                <label className="mb-2 block text-xs font-bold text-[#0B1C30]">
                  Pipeline Condition
                </label>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {PIPELINE_CONDITIONS.map((cond) => {
                    const active = pipelineCondition === cond.value;
                    return (
                      <button
                        key={cond.value}
                        type="button"
                        onClick={() => setPipelineCondition(cond.value)}
                        className={`min-h-[44px] rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                          active
                            ? 'border-[#0B2545] bg-[#0B2545] text-white'
                            : 'border-[#B7C8E1] bg-white text-[#0B1C30] hover:bg-[#EAF1FF]'
                        }`}
                      >
                        {cond.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Leakage Observations */}
              <div>
                <label className="mb-1.5 block text-xs font-bold text-[#0B1C30]">
                  Leakage Observations
                </label>
                <div className="mb-2 flex flex-wrap gap-1.5">
                  {[
                    'Flange gasket weeping',
                    'Longitudinal pipe split',
                    'Chamber bypass seepage',
                    'No visible surface leak',
                  ].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setLeakageObservation(preset)}
                      className="rounded-lg border border-[#B7C8E1] bg-[#EAF1FF] px-2.5 py-1 text-[11px] font-medium text-[#134074]"
                    >
                      + {preset}
                    </button>
                  ))}
                </div>
                <textarea
                  rows={3}
                  value={leakageObservation}
                  onChange={(e) => setLeakageObservation(e.target.value)}
                  placeholder="Describe exact leakage point, spray rate, or joint wear observed..."
                  className="w-full rounded-xl border border-[#B7C8E1] bg-white px-3.5 py-2.5 text-xs text-[#0B1C30] focus:border-[#0B2545] focus:outline-none"
                />
              </div>

              {/* Water Flow Observations */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-[#0B1C30]">
                    Water Flow Observations
                  </label>
                  <select
                    value={flowObservation}
                    onChange={(e) => setFlowObservation(e.target.value)}
                    className="min-h-[44px] w-full rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-xs font-medium text-[#0B1C30] focus:border-[#0B2545] focus:outline-none"
                  >
                    {FLOW_OBSERVATIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-[#0B1C30]">
                    Repair Required
                  </label>
                  <select
                    value={repairRequired}
                    onChange={(e) => {
                      setRepairRequired(e.target.value);
                      if (e.target.value === 'COMPLETED_ON_SITE') {
                        setMarkCompleted(true);
                      }
                    }}
                    className="min-h-[44px] w-full rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-xs font-medium text-[#0B1C30] focus:border-[#0B2545] focus:outline-none"
                  >
                    {REPAIR_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-[#0B1C30]">
                  Flow &amp; Line Pressure Notes (Optional)
                </label>
                <input
                  type="text"
                  value={flowNotes}
                  onChange={(e) => setFlowNotes(e.target.value)}
                  placeholder="e.g., Upstream pressure dropped after isolating sub-branch B2"
                  className="min-h-[44px] w-full rounded-xl border border-[#B7C8E1] bg-white px-3.5 py-2 text-xs text-[#0B1C30] focus:border-[#0B2545] focus:outline-none"
                />
              </div>

              {/* Inspection Notes */}
              <div>
                <label className="mb-1.5 block text-xs font-bold text-[#0B1C30]">
                  Inspection &amp; Field Action Notes
                </label>
                <textarea
                  rows={4}
                  value={inspectionNotes}
                  onChange={(e) => setInspectionNotes(e.target.value)}
                  placeholder="Summarize diagnostic checks, clamp size, isolation window, or verification readiness..."
                  className="w-full rounded-xl border border-[#B7C8E1] bg-white px-3.5 py-2.5 text-xs text-[#0B1C30] focus:border-[#0B2545] focus:outline-none"
                />
              </div>

              {/* Completion Toggle + Repair Summary */}
              <div className="space-y-3 rounded-xl border border-[#B7C8E1] bg-[#F4F8FC] p-4">
                <label className="flex cursor-pointer items-start gap-2.5 text-xs font-semibold text-[#0B1C30]">
                  <input
                    type="checkbox"
                    checked={markCompleted}
                    onChange={(e) => setMarkCompleted(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[#0B2545]"
                  />
                  <span>
                    Mark assignment <strong>COMPLETED</strong> and submit incident for Locality Head verification (<code>AWAITING_VERIFICATION</code>)
                  </span>
                </label>

                <div>
                  <label className="mb-1 block text-xs font-bold text-[#0B1C30]">
                    Repair Summary {markCompleted ? '(Required when marking completed)' : '(Optional)'}
                  </label>
                  <input
                    type="text"
                    value={repairSummary}
                    onChange={(e) => setRepairSummary(e.target.value)}
                    placeholder="e.g., Installed 150mm SS repair clamp and pressure-tested line for 20 mins"
                    className="min-h-[42px] w-full rounded-xl border border-[#B7C8E1] bg-white px-3.5 py-2 text-xs text-[#0B1C30] focus:border-[#0B2545] focus:outline-none"
                  />
                </div>
              </div>

              {/* Photo & Video Upload */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-dashed border-[#B7C8E1] bg-[#EAF1FF] p-4">
                  <label className="flex cursor-pointer flex-col items-center gap-2 text-center">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-[#134074]">
                      <Camera className="h-5 w-5" />
                    </span>
                    <span className="text-xs font-bold text-[#0B1C30]">
                      Upload Inspection Photos
                    </span>
                    <span className="text-[11px] text-[#0B1C30]/65">
                      JPEG, PNG, WEBP up to 10 MB (max 4)
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      multiple
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                  </label>

                  {photos.length > 0 && (
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      {photos.map((photo) => (
                        <div
                          key={photo.id}
                          className="relative overflow-hidden rounded-lg border border-[#B7C8E1] bg-white"
                        >
                          <img
                            src={photo.previewUrl}
                            alt={photo.name}
                            className="h-20 w-full object-cover"
                          />
                          <button
                            type="button"
                            aria-label={`Remove ${photo.name}`}
                            onClick={() =>
                              setPhotos((prev) => prev.filter((p) => p.id !== photo.id))
                            }
                            className="absolute right-1 top-1 rounded-full bg-white/90 p-1 text-rose-600 shadow"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="rounded-xl border border-dashed border-[#B7C8E1] bg-[#EAF1FF] p-4">
                  <label className="flex cursor-pointer flex-col items-center gap-2 text-center">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-[#134074]">
                      <Video className="h-5 w-5" />
                    </span>
                    <span className="text-xs font-bold text-[#0B1C30]">
                      Upload Inspection Video
                    </span>
                    <span className="text-[11px] text-[#0B1C30]/65">
                      MP4, MOV, WEBM up to 50 MB (max 2)
                    </span>
                    <input
                      type="file"
                      accept="video/mp4,video/quicktime,video/webm"
                      multiple
                      onChange={handleVideoUpload}
                      className="hidden"
                    />
                  </label>

                  {videos.length > 0 && (
                    <div className="mt-3 space-y-2">
                      {videos.map((vid) => (
                        <div
                          key={vid.id}
                          className="flex items-center justify-between gap-2 rounded-lg border border-[#B7C8E1] bg-white px-2.5 py-2 text-[11px]"
                        >
                          <span className="truncate font-medium text-[#0B1C30]">
                            {vid.name} ({vid.sizeMb} MB)
                          </span>
                          <button
                            type="button"
                            aria-label={`Remove ${vid.name}`}
                            onClick={() =>
                              setVideos((prev) => prev.filter((v) => v.id !== vid.id))
                            }
                            className="text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <Button
                type="submit"
                variant="primary"
                disabled={submitting}
                className="min-h-[48px] w-full text-sm"
              >
                <Upload className="h-4 w-4" />
                {submitting
                  ? 'Saving Field Inspection...'
                  : markCompleted
                    ? 'Complete Repair & Submit for Verification'
                    : 'Save Field Inspection Progress'}
              </Button>
            </form>
          </Card>
        </div>
      )}

      <Modal
        isOpen={Boolean(submittedRecord)}
        onClose={() => setSubmittedRecord(null)}
        title={
          submittedRecord?.markCompleted
            ? 'Repair Submitted for Verification'
            : 'Inspection Findings Saved'
        }
        subtitle={
          submittedRecord
            ? `${submittedRecord.incidentCode} • ${submittedRecord.submittedAt}`
            : ''
        }
        footer={
          <div className="flex justify-end gap-2">
            {submittedRecord && (
              <Link href={`/ground-team/incidents/${submittedRecord.incidentId}`}>
                <Button variant="secondary" size="sm">
                  View Incident
                </Button>
              </Link>
            )}
            <Link href="/ground-team/my-tasks">
              <Button variant="secondary" size="sm">
                My Tasks
              </Button>
            </Link>
            <Button variant="primary" size="sm" onClick={() => setSubmittedRecord(null)}>
              Done
            </Button>
          </div>
        }
      >
        {submittedRecord && (
          <div className="space-y-3 text-xs text-[#0B1C30]">
            <div className="flex items-center gap-2 rounded-xl bg-[#EAF1FF] p-3 text-[#134074]">
              <CheckCircle2 className="h-5 w-5 shrink-0" />
              <div>
                <p className="font-bold">
                  {submittedRecord.taskCode} saved in AQUANEX database
                </p>
                <p className="text-[11px]">{submittedRecord.address}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 rounded-xl border border-[#B7C8E1] p-3 text-[11px]">
              <div>
                <span className="font-semibold text-[#134074]">Checklist:</span>{' '}
                {submittedRecord.checkedCount}/{CHECKLIST_ITEMS.length}
              </div>
              <div>
                <span className="font-semibold text-[#134074]">Condition:</span>{' '}
                {submittedRecord.pipelineCondition.replace(/_/g, ' ')}
              </div>
              <div>
                <span className="font-semibold text-[#134074]">Outcome:</span>{' '}
                {submittedRecord.markCompleted ? 'Awaiting Verification' : 'On Site'}
              </div>
              <div>
                <span className="font-semibold text-[#134074]">Media Upload:</span>{' '}
                {submittedRecord.photoCount} photo(s), {submittedRecord.videoCount} video(s) (
                {submittedRecord.mediaSynced ? 'Synced' : 'Pending Retry'})
              </div>
            </div>
            {submittedRecord.repairSummary && (
              <p className="text-[11px] text-[#0B1C30]/85">
                <strong>Repair Summary:</strong> {submittedRecord.repairSummary}
              </p>
            )}
          </div>
        )}
      </Modal>
    </DataStateView>
  );
}

export default function GroundTeamInspectionPage() {
  return (
    <GroundTeamShell
      activeItemId="inspection"
      title="Field Inspection"
      breadcrumbs={[{ label: 'Inspection' }]}
      headerRightSlot={
        <Link href="/ground-team/my-tasks">
          <Button variant="secondary" size="sm">
            My Tasks
          </Button>
        </Link>
      }
    >
      <Suspense fallback={<LoadingSkeleton variant="card" />}>
        <InspectionFormInner />
      </Suspense>
    </GroundTeamShell>
  );
}
