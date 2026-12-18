import { getIncidentCategoryLabel, toFrontendIncidentCategory } from '../incidents/incidentCategoryMapper.js';
import { formatDateShort, formatDateTime, formatTimeValue, isSimulatedSource } from '../citizen/citizenFormatters.js';

export { formatDateShort, formatDateTime, formatTimeValue, isSimulatedSource };

export const LOCALITY_INCIDENT_PRIORITY_RANK = Object.freeze({
  CRITICAL: 4,
  HIGH: 3,
  MEDIUM: 2,
  LOW: 1,
});

export const ACTIVE_ASSIGNMENT_STATUSES = ['ASSIGNED', 'ACCEPTED', 'EN_ROUTE', 'ON_SITE'];

export const normalizeLocalityIncident = (inc) => {
  if (!inc) return null;
  const assignments = Array.isArray(inc.assignments) ? inc.assignments : [];
  const activeAssignment =
    assignments.find((a) => ACTIVE_ASSIGNMENT_STATUSES.includes(a.taskStatus)) ||
    assignments[0] ||
    null;

  return {
    ...inc,
    incidentCode: `INC-${inc.id}`,
    backendCategory: inc.category,
    category: toFrontendIncidentCategory(inc.category),
    categoryLabel: getIncidentCategoryLabel(inc.category),
    localityName: inc.locality?.name || 'Assigned Locality',
    address: inc.address || inc.locality?.name || 'Reported Site',
    reportedAt: formatDateShort(inc.createdAt),
    createdAtFormatted: formatDateTime(inc.createdAt),
    updatedAtFormatted: formatDateTime(inc.updatedAt),
    citizenName: inc.reporter?.name || 'Citizen Reporter',
    citizenPhone: inc.reporter?.phone || null,
    activeAssignment,
    assignedOfficerId: activeAssignment?.groundTeamId ?? null,
    assignedOfficerName: activeAssignment?.groundTeam?.name || 'Unassigned',
    media: Array.isArray(inc.media) ? inc.media : [],
    statusHistory: Array.isArray(inc.statusHistory) ? inc.statusHistory : [],
  };
};

export const normalizeLocalityAssignment = (assignment) => {
  if (!assignment) return null;
  const inc = assignment.incident || {};
  const incId = assignment.incidentId ?? inc.id ?? null;

  return {
    ...assignment,
    assignmentCode: `ASG-${assignment.id}`,
    incidentId: incId,
    incidentCode: incId ? `INC-${incId}` : '—',
    backendCategory: inc.category || null,
    category: toFrontendIncidentCategory(inc.category),
    categoryLabel: inc.category ? getIncidentCategoryLabel(inc.category) : 'Field Task',
    description: inc.description || '',
    address: inc.address || inc.locality?.name || 'Locality Site',
    localityName: inc.locality?.name || 'Assigned Locality',
    priority: inc.priority || 'MEDIUM',
    incidentStatus: inc.status || null,
    officerId: assignment.groundTeamId ?? assignment.groundTeam?.id ?? null,
    officerName: assignment.groundTeam?.name || 'Assigned Officer',
    officerEmail: assignment.groundTeam?.email || '',
    officerPhone: assignment.groundTeam?.phone || '',
    assignedByName: assignment.assignedByUser?.name || 'Locality Head',
    assignedDate: formatDateShort(assignment.assignedAt),
    assignedAtFormatted: formatDateTime(assignment.assignedAt),
    inspectedAtFormatted: assignment.inspectedAt ? formatDateTime(assignment.inspectedAt) : null,
    completedDate: assignment.completedAt ? formatDateShort(assignment.completedAt) : '—',
    completedAtFormatted: assignment.completedAt ? formatDateTime(assignment.completedAt) : '—',
  };
};

export const buildOfficerWorkloadList = (members = [], assignments = []) => {
  const groundTeamMembers = members.filter((m) => m.role === 'GROUND_TEAM');

  return groundTeamMembers.map((member) => {
    const memberAssignments = assignments.filter(
      (a) => Number(a.groundTeamId) === Number(member.id)
    );
    const activeTasks = memberAssignments.filter((a) =>
      ACTIVE_ASSIGNMENT_STATUSES.includes(a.taskStatus)
    );
    const completedTasks = memberAssignments.filter((a) => a.taskStatus === 'COMPLETED');
    const pendingVerificationTasks = memberAssignments.filter(
      (a) => a.taskStatus === 'COMPLETED' && a.incident?.status === 'AWAITING_VERIFICATION'
    );

    const activeCount = activeTasks.length;
    const workloadPercent = Math.min(100, Math.round((activeCount / 5) * 100));
    const availability =
      member.isActive === false
        ? 'INACTIVE'
        : activeCount >= 3
          ? 'BUSY'
          : 'AVAILABLE';

    return {
      ...member,
      employeeCode: `GT-${member.id}`,
      activeCount,
      completedCount: completedTasks.length,
      pendingVerificationCount: pendingVerificationTasks.length,
      totalAssignments: memberAssignments.length,
      workloadPercent,
      isOverloaded: activeCount >= 4,
      availability,
      assignments: memberAssignments.map(normalizeLocalityAssignment),
    };
  });
};

export const normalizeLocalityBooking = (booking) => {
  if (!booking) return null;
  return {
    ...booking,
    bookingCode: `TBK-${booking.id}`,
    citizenName: booking.citizen?.name || 'Citizen Applicant',
    citizenPhone: booking.citizen?.phone || '',
    citizenEmail: booking.citizen?.email || '',
    localityName: booking.locality?.name || 'Assigned Locality',
    location: booking.deliveryAddress || 'Delivery Address',
    requestedQuantity: Number(booking.quantity || 0),
    bookingDate: formatDateShort(booking.requestedDate),
    requestedTimeFormatted: formatTimeValue(booking.requestedTime),
    createdAtFormatted: formatDateTime(booking.createdAt),
    assignedTanker: booking.allocatedTanker?.tankerName || 'Pending Tanker',
    assignedTankerType: booking.allocatedTanker?.tankerType || booking.tankerType || 'POTABLE',
    assignedOfficerName: booking.assignedGroundTeam?.name || null,
  };
};

export const buildLocalityStatusChart = (byStatus = {}) =>
  Object.entries(byStatus)
    .filter(([, count]) => Number(count) > 0)
    .map(([status, count]) => ({
      status: status.replace(/_/g, ' '),
      count: Number(count),
    }));

export const buildLocalityCategoryChart = (byType = {}) =>
  Object.entries(byType)
    .filter(([, count]) => Number(count) > 0)
    .map(([category, count]) => ({
      category: getIncidentCategoryLabel(category),
      count: Number(count),
    }));

export const buildTimeSeriesChartRows = (reportedOverTime, resolvedOverTime) => {
  const map = new Map();
  const repLabels = reportedOverTime?.labels || [];
  const repData = reportedOverTime?.datasets?.[0]?.data || [];
  for (let i = 0; i < repLabels.length; i += 1) {
    const label = String(repLabels[i]);
    map.set(label, { label, reported: Number(repData[i] || 0), resolved: 0 });
  }
  const resLabels = resolvedOverTime?.labels || [];
  const resData = resolvedOverTime?.datasets?.[0]?.data || [];
  for (let i = 0; i < resLabels.length; i += 1) {
    const label = String(resLabels[i]);
    if (!map.has(label)) {
      map.set(label, { label, reported: 0, resolved: 0 });
    }
    map.get(label).resolved = Number(resData[i] || 0);
  }
  return Array.from(map.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([, val]) => val);
};

export const classifySensorAlertSeverity = (sensor, activeAlerts = []) => {
  const sensorAlerts = activeAlerts.filter(
    (a) => Number(a.deviceId ?? a.sensorId) === Number(sensor.id)
  );
  if (sensorAlerts.some((a) => a.severity === 'CRITICAL')) return 'CRITICAL';
  if (sensorAlerts.length > 0) return 'WARNING';
  if (sensor.healthState === 'OFFLINE') return 'WARNING';
  return 'ONLINE';
};
