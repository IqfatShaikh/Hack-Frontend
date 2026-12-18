import {
  ACTIVE_ASSIGNMENT_STATUSES,
  buildLocalityCategoryChart,
  buildLocalityStatusChart,
  buildOfficerWorkloadList,
  buildTimeSeriesChartRows,
  classifySensorAlertSeverity,
  formatDateShort,
  formatDateTime,
  formatTimeValue,
  isSimulatedSource,
  normalizeLocalityAssignment,
  normalizeLocalityBooking,
  normalizeLocalityIncident,
} from '../locality-head/localityHeadFormatters.js';

export {
  ACTIVE_ASSIGNMENT_STATUSES,
  buildLocalityCategoryChart as buildAdminCategoryChart,
  buildLocalityStatusChart as buildAdminStatusChart,
  buildOfficerWorkloadList,
  buildTimeSeriesChartRows,
  classifySensorAlertSeverity,
  formatDateShort,
  formatDateTime,
  formatTimeValue,
  isSimulatedSource,
  normalizeLocalityAssignment as normalizeAdminAssignment,
  normalizeLocalityBooking as normalizeAdminBooking,
  normalizeLocalityIncident as normalizeAdminIncident,
};

export const ADMIN_INCIDENT_PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
export const ADMIN_AI_REVIEW_STATUSES = ['PENDING', 'ACCEPTED', 'REJECTED'];

export const ADMIN_SENSOR_TYPE_PARAMETERS = Object.freeze({
  WATER_FLOW: ['FLOW_RATE', 'PRESSURE'],
  WATER_LEVEL: ['WATER_LEVEL'],
  WATER_QUALITY: ['PH', 'TURBIDITY', 'TDS', 'CHLORINE', 'TEMPERATURE', 'DISSOLVED_OXYGEN'],
  MULTI_PARAMETER: [
    'PH',
    'TURBIDITY',
    'TDS',
    'CHLORINE',
    'FLOW_RATE',
    'PRESSURE',
    'WATER_LEVEL',
    'TEMPERATURE',
    'DISSOLVED_OXYGEN',
  ],
});

export const ADMIN_PARAMETER_ALLOWED_UNITS = Object.freeze({
  FLOW_RATE: ['LPM', 'L/MIN', 'M3/H'],
  WATER_LEVEL: ['%', 'CM', 'M', 'PERCENT'],
  PH: ['pH'],
  TURBIDITY: ['NTU'],
  TDS: ['ppm', 'mg/L'],
  CHLORINE: ['mg/L', 'ppm'],
  TEMPERATURE: ['C', 'CELSIUS'],
  DISSOLVED_OXYGEN: ['mg/L', 'ppm'],
  PRESSURE: ['BAR', 'PSI', 'KPA'],
});

export const ADMIN_ROLE_LABELS = Object.freeze({
  ADMIN: 'Platform Admin',
  LOCALITY_HEAD: 'Locality Head',
  GROUND_TEAM: 'Ground Team',
  CITIZEN: 'Citizen',
});

export const normalizeAdminUser = (user) => {
  if (!user) return null;
  const headed = Array.isArray(user.headedLocalities) ? user.headedLocalities : [];
  const localityName =
    headed[0]?.name ||
    user.locality?.name ||
    (user.localityId ? `Locality #${user.localityId}` : 'Platform-Wide');

  return {
    id: user.id,
    userCode: `USR-${user.id}`,
    name: user.name || 'Unnamed Account',
    email: user.email || '',
    phone: user.phone || '—',
    role: user.role || 'CITIZEN',
    roleLabel: ADMIN_ROLE_LABELS[user.role] || user.role || 'User',
    localityId: user.localityId ?? headed[0]?.id ?? null,
    localityName,
    headedLocalities: headed,
    isActive: user.isActive !== false,
    statusLabel: user.isActive !== false ? 'ACTIVE' : 'INACTIVE',
    createdAt: user.createdAt || null,
    createdDate: formatDateShort(user.createdAt),
    updatedAt: user.updatedAt || null,
    updatedAtFormatted: formatDateTime(user.updatedAt),
  };
};

export const normalizeAdminLocality = (locality) => {
  if (!locality) return null;
  const counts = locality._count || {};
  return {
    ...locality,
    localityCode: `LOC-${locality.id}`,
    name: locality.name || `Locality #${locality.id}`,
    description: locality.description || '',
    headId: locality.localityHeadId ?? locality.localityHead?.id ?? null,
    headName: locality.localityHead?.name || 'Unassigned',
    headEmail: locality.localityHead?.email || '',
    headPhone: locality.localityHead?.phone || '',
    usersCount: Number(counts.users ?? 0),
    incidentsCount: Number(counts.incidents ?? 0),
    sensorsCount: Number(counts.sensorDevices ?? counts.sensors ?? 0),
    tankersCount: Number(counts.tankerResources ?? counts.tankers ?? 0),
    bookingsCount: Number(counts.tankerBookings ?? counts.bookings ?? 0),
    createdDate: formatDateShort(locality.createdAt),
  };
};

export const normalizeAdminSensor = (sensor) => {
  if (!sensor) return null;
  return {
    ...sensor,
    sensorCode: sensor.assetId || `SNS-${sensor.id}`,
    localityName: sensor.locality?.name || (sensor.localityId ? `Locality #${sensor.localityId}` : 'Unassigned'),
    healthState: sensor.healthState || (sensor.deviceStatus === 'INACTIVE' || !sensor.isActive ? 'INACTIVE' : 'ONLINE'),
    lastSeenFormatted: sensor.lastSeenAt ? formatDateTime(sensor.lastSeenAt) : 'Never reported',
  };
};

export const normalizeAdminAiAnalysis = (analysis) => {
  if (!analysis) return null;
  const incident = analysis.incident || {};
  const sensor = analysis.sensor || {};
  return {
    ...analysis,
    analysisCode: `AI-${analysis.id}`,
    scope: analysis.scope || (analysis.incidentId ? 'INCIDENT' : 'SENSOR_PATTERN'),
    incidentCode: analysis.incidentId ? `INC-${analysis.incidentId}` : null,
    sensorCode: sensor.assetId || (analysis.sensorId ? `SNS-${analysis.sensorId}` : null),
    localityName:
      incident.locality?.name ||
      sensor.locality?.name ||
      (analysis.localityId ? `Locality #${analysis.localityId}` : 'Platform'),
    predictedCategory: analysis.predictedCategory || incident.category || null,
    recommendedPriority: analysis.recommendedPriority || analysis.suggestedPriority || 'MEDIUM',
    riskLevel: analysis.riskLevel || 'MEDIUM',
    reviewStatus: analysis.reviewStatus || 'PENDING',
    confidencePercent:
      analysis.confidenceScore != null
        ? Math.round(Number(analysis.confidenceScore) <= 1 ? Number(analysis.confidenceScore) * 100 : Number(analysis.confidenceScore))
        : null,
    createdAtFormatted: formatDateTime(analysis.createdAt),
    reviewedAtFormatted: analysis.reviewedAt ? formatDateTime(analysis.reviewedAt) : null,
  };
};

export const exportRowsToCsv = (filename, headers = [], rows = []) => {
  if (typeof window === 'undefined') return;
  const escapeCell = (val) => {
    const str = val == null ? '' : String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csvContent = [
    headers.map(escapeCell).join(','),
    ...rows.map((r) => r.map(escapeCell).join(',')),
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};
