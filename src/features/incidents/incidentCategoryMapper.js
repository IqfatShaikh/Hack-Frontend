/**
 * Centralized mapping between AQUANEX frontend incident category identifiers
 * and verified backend Prisma `IncidentCategory` enum values.
 *
 * Backend Prisma enum (`backend/prisma/schema.prisma`):
 *   PIPE_LEAK, DAMAGED_PIPELINE, WATER_CONTAMINATION, LOW_PRESSURE,
 *   NO_WATER_SUPPLY, OVERFLOW, SEWAGE_MIXING, SENSOR_ANOMALY, OTHER
 *
 * Frontend UI categories:
 *   WATER_LEAKAGE, DAMAGED_PIPELINE, SUSPECTED_CONTAMINATION, FLOODING, OTHER
 */

export const FRONTEND_INCIDENT_CATEGORIES = Object.freeze([
  'WATER_LEAKAGE',
  'DAMAGED_PIPELINE',
  'SUSPECTED_CONTAMINATION',
  'FLOODING',
  'OTHER',
]);

export const BACKEND_INCIDENT_CATEGORIES = Object.freeze([
  'PIPE_LEAK',
  'DAMAGED_PIPELINE',
  'WATER_CONTAMINATION',
  'LOW_PRESSURE',
  'NO_WATER_SUPPLY',
  'OVERFLOW',
  'SEWAGE_MIXING',
  'SENSOR_ANOMALY',
  'OTHER',
]);

export const FRONTEND_TO_BACKEND_CATEGORY_MAP = Object.freeze({
  WATER_LEAKAGE: 'PIPE_LEAK',
  DAMAGED_PIPELINE: 'DAMAGED_PIPELINE',
  SUSPECTED_CONTAMINATION: 'WATER_CONTAMINATION',
  FLOODING: 'OVERFLOW',
  OTHER: 'OTHER',
});

export const BACKEND_TO_FRONTEND_CATEGORY_MAP = Object.freeze({
  PIPE_LEAK: 'WATER_LEAKAGE',
  DAMAGED_PIPELINE: 'DAMAGED_PIPELINE',
  WATER_CONTAMINATION: 'SUSPECTED_CONTAMINATION',
  OVERFLOW: 'FLOODING',
  OTHER: 'OTHER',
});

/**
 * Backend categories without an exact 1:1 equivalent in the compact 5-option Citizen UI dropdown.
 * Documented explicitly instead of silently collapsing them into OTHER.
 */
export const UNMAPPED_BACKEND_CATEGORIES = Object.freeze({
  LOW_PRESSURE: 'Low Water Pressure',
  NO_WATER_SUPPLY: 'No Water Supply',
  SEWAGE_MIXING: 'Sewage Mixing',
  SENSOR_ANOMALY: 'Sensor Anomaly',
});

export const INCIDENT_CATEGORY_LABELS = Object.freeze({
  WATER_LEAKAGE: 'Water Leakage',
  PIPE_LEAK: 'Water Leakage',
  DAMAGED_PIPELINE: 'Damaged Pipeline',
  SUSPECTED_CONTAMINATION: 'Suspected Contamination',
  WATER_CONTAMINATION: 'Suspected Contamination',
  FLOODING: 'Flooding / Overflow',
  OVERFLOW: 'Flooding / Overflow',
  LOW_PRESSURE: 'Low Water Pressure',
  NO_WATER_SUPPLY: 'No Water Supply',
  SEWAGE_MIXING: 'Sewage Mixing',
  SENSOR_ANOMALY: 'Sensor Anomaly',
  OTHER: 'Other Water Issue',
});

const BACKEND_SET = new Set(BACKEND_INCIDENT_CATEGORIES);
const FRONTEND_SET = new Set(FRONTEND_INCIDENT_CATEGORIES);

const normalizeKey = (value) =>
  typeof value === 'string' ? value.trim().toUpperCase() : '';

export const isValidBackendIncidentCategory = (value) => BACKEND_SET.has(normalizeKey(value));
export const isValidFrontendIncidentCategory = (value) => FRONTEND_SET.has(normalizeKey(value));

/**
 * Maps a frontend (or already valid backend) category to a verified Prisma IncidentCategory.
 * Throws when given an unknown category so mismatches are never masked silently.
 *
 * @param {string} category
 * @returns {string}
 */
export const toBackendIncidentCategory = (category) => {
  const key = normalizeKey(category);
  if (Object.prototype.hasOwnProperty.call(FRONTEND_TO_BACKEND_CATEGORY_MAP, key)) {
    return FRONTEND_TO_BACKEND_CATEGORY_MAP[key];
  }
  if (BACKEND_SET.has(key)) {
    return key;
  }
  throw new Error(`Unsupported incident category for backend API: "${category}"`);
};

/**
 * Non-throwing mapping helper returning validation metadata for forms/filters.
 *
 * @param {string} category
 * @returns {{ valid: boolean, value: string|null, exactMatch: boolean, reason?: string }}
 */
export const safeToBackendIncidentCategory = (category) => {
  const key = normalizeKey(category);
  if (!key) {
    return { valid: false, value: null, exactMatch: false, reason: 'Category is required' };
  }
  if (Object.prototype.hasOwnProperty.call(FRONTEND_TO_BACKEND_CATEGORY_MAP, key)) {
    return {
      valid: true,
      value: FRONTEND_TO_BACKEND_CATEGORY_MAP[key],
      exactMatch: true,
    };
  }
  if (BACKEND_SET.has(key)) {
    return {
      valid: true,
      value: key,
      exactMatch: true,
    };
  }
  return {
    valid: false,
    value: null,
    exactMatch: false,
    reason: `Unknown incident category: ${category}`,
  };
};

/**
 * Maps a backend Prisma IncidentCategory to its frontend category when an exact match exists,
 * preserving unmapped backend-only categories explicitly instead of losing specificity.
 *
 * @param {string} backendCategory
 * @returns {{ category: string, exactMatch: boolean, valid: boolean, label: string }}
 */
export const mapBackendIncidentCategory = (backendCategory) => {
  const key = normalizeKey(backendCategory);
  if (Object.prototype.hasOwnProperty.call(BACKEND_TO_FRONTEND_CATEGORY_MAP, key)) {
    const mapped = BACKEND_TO_FRONTEND_CATEGORY_MAP[key];
    return {
      category: mapped,
      exactMatch: true,
      valid: true,
      label: INCIDENT_CATEGORY_LABELS[mapped] || mapped,
    };
  }
  if (BACKEND_SET.has(key)) {
    return {
      category: key,
      exactMatch: false,
      valid: true,
      label: UNMAPPED_BACKEND_CATEGORIES[key] || key,
    };
  }
  return {
    category: key || 'UNKNOWN',
    exactMatch: false,
    valid: false,
    label: key || 'Unknown Category',
  };
};

export const toFrontendIncidentCategory = (backendCategory) =>
  mapBackendIncidentCategory(backendCategory).category;

export const getIncidentCategoryLabel = (category) => {
  const key = normalizeKey(category);
  return INCIDENT_CATEGORY_LABELS[key] || category || 'Unknown';
};
