import { getIncidentCategoryLabel, toFrontendIncidentCategory } from '../incidents/incidentCategoryMapper.js';
import { formatDateShort, formatDateTime } from '../citizen/citizenFormatters.js';

export { formatDateShort, formatDateTime };

/**
 * Exact Ground Team assignment state machine mirrored from backend
 * (backend/src/constants/incidents.js + backend/src/services/assignment.service.js).
 */
export const ASSIGNMENT_STATUS_TRANSITIONS = Object.freeze({
  ASSIGNED: ['ACCEPTED', 'EN_ROUTE', 'ON_SITE'],
  ACCEPTED: ['EN_ROUTE', 'ON_SITE', 'COMPLETED'],
  EN_ROUTE: ['ON_SITE', 'COMPLETED'],
  ON_SITE: ['COMPLETED'],
  COMPLETED: [],
  CANCELLED: [],
});

export const ASSIGNMENT_ACTION_META = Object.freeze({
  ACCEPTED: { label: 'Accept Task', variant: 'primary' },
  EN_ROUTE: { label: 'Mark En Route', variant: 'outline' },
  ON_SITE: { label: 'Start Work (On Site)', variant: 'primary' },
  COMPLETED: { label: 'Submit for Verification', variant: 'primary' },
});

export const getAllowedAssignmentTargets = (taskStatus) =>
  ASSIGNMENT_STATUS_TRANSITIONS[taskStatus] || [];

export const isActiveTaskStatus = (taskStatus) =>
  taskStatus === 'ASSIGNED' ||
  taskStatus === 'ACCEPTED' ||
  taskStatus === 'EN_ROUTE' ||
  taskStatus === 'ON_SITE';

export const isPendingTaskStatus = (taskStatus) => taskStatus === 'ASSIGNED';

export const isInProgressTaskStatus = (taskStatus) =>
  taskStatus === 'ACCEPTED' || taskStatus === 'EN_ROUTE' || taskStatus === 'ON_SITE';

export const getAssignmentActionButtons = (taskStatus, incidentStatus) => {
  const targets = getAllowedAssignmentTargets(taskStatus);
  const actions = targets.map((status) => ({
    targetType: 'assignment',
    status,
    label: ASSIGNMENT_ACTION_META[status]?.label || status,
    variant: ASSIGNMENT_ACTION_META[status]?.variant || 'outline',
  }));

  // If Locality Head / Admin rejected verification and moved incident back to IN_PROGRESS,
  // allow Ground Team to resubmit the incident directly for verification.
  if (
    actions.length === 0 &&
    incidentStatus === 'IN_PROGRESS' &&
    taskStatus === 'COMPLETED'
  ) {
    actions.push({
      targetType: 'incident',
      status: 'AWAITING_VERIFICATION',
      label: 'Resubmit Incident for Verification',
      variant: 'primary',
    });
  }

  return actions;
};

export const normalizeAssignmentRecord = (assignment) => {
  if (!assignment) return null;
  const incident = assignment.incident || {};
  const frontendCategory = toFrontendIncidentCategory(incident.category);
  const localityName =
    incident.locality?.name ||
    assignment.locality?.name ||
    'Assigned Locality';

  return {
    ...assignment,
    assignmentId: assignment.id,
    taskCode: `TSK-${assignment.id}`,
    incidentId: assignment.incidentId ?? incident.id ?? null,
    incidentCode:
      assignment.incidentId ?? incident.id ? `INC-${assignment.incidentId ?? incident.id}` : '—',
    backendCategory: incident.category || null,
    category: frontendCategory,
    categoryLabel: incident.category
      ? getIncidentCategoryLabel(incident.category)
      : 'Field Assignment',
    description: incident.description || 'Field inspection & repair assignment',
    address: incident.address || localityName,
    localityName,
    latitude: incident.latitude ?? null,
    longitude: incident.longitude ?? null,
    priority: incident.priority || 'MEDIUM',
    incidentStatus: incident.status || null,
    assignedDate: formatDateShort(assignment.assignedAt),
    assignedAtFormatted: formatDateTime(assignment.assignedAt),
    completedDate: assignment.completedAt ? formatDateShort(assignment.completedAt) : '—',
    completedAtFormatted: assignment.completedAt ? formatDateTime(assignment.completedAt) : '—',
    assignedByName: assignment.assignedByUser?.name || 'Locality Head',
    assignedByRole: assignment.assignedByUser?.role || null,
    reporterName: incident.reporter?.name || null,
    reporterPhone: incident.reporter?.phone || null,
  };
};

export const normalizeGroundTeamIncident = (inc, currentUserId = null) => {
  if (!inc) return null;
  const frontendCategory = toFrontendIncidentCategory(inc.category);
  const assignments = Array.isArray(inc.assignments) ? inc.assignments : [];
  const ownAssignment =
    (currentUserId
      ? assignments.find((a) => Number(a.groundTeamId) === Number(currentUserId))
      : null) || assignments[0] || null;

  return {
    ...inc,
    incidentCode: `INC-${inc.id}`,
    backendCategory: inc.category,
    category: frontendCategory,
    categoryLabel: getIncidentCategoryLabel(inc.category),
    localityName: inc.locality?.name || 'Assigned Locality',
    address: inc.address || inc.locality?.name || 'Registered Site',
    reportedDate: formatDateShort(inc.createdAt),
    createdAtFormatted: formatDateTime(inc.createdAt),
    updatedAtFormatted: formatDateTime(inc.updatedAt),
    latestAssignment: ownAssignment ? normalizeAssignmentRecord({ ...ownAssignment, incident: inc }) : null,
    taskStatus: ownAssignment?.taskStatus || null,
    assignedDate: ownAssignment?.assignedAt ? formatDateShort(ownAssignment.assignedAt) : formatDateShort(inc.createdAt),
    media: Array.isArray(inc.media) ? inc.media : [],
    statusHistory: Array.isArray(inc.statusHistory) ? inc.statusHistory : [],
  };
};

export const buildStructuredInspectionNotes = ({
  checklist = [],
  pipelineCondition = 'Not recorded',
  leakageObservation = 'Not recorded',
  flowObservation = 'Not recorded',
  flowNotes = '',
  repairRequired = 'Yes',
  inspectionNotes = '',
}) => {
  const passedCount = checklist.filter((item) => item.checked).length;
  const checkedLabels = checklist
    .filter((item) => item.checked)
    .map((item) => item.label);

  const lines = [
    `Safety Checklist: ${passedCount}/${checklist.length} verified${
      checkedLabels.length > 0 ? ` (${checkedLabels.join('; ')})` : ''
    }`,
    `Pipeline Condition: ${pipelineCondition}`,
    `Leakage Observation: ${leakageObservation}`,
    `Water Flow Observation: ${flowObservation}${
      flowNotes.trim() ? ` — ${flowNotes.trim()}` : ''
    }`,
    `Repair Required: ${repairRequired}`,
  ];

  if (inspectionNotes.trim()) {
    lines.push(`Field Notes: ${inspectionNotes.trim()}`);
  }

  return lines.join('\n').slice(0, 1950);
};
