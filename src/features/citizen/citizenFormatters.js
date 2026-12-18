import { getIncidentCategoryLabel, toFrontendIncidentCategory } from '../incidents/incidentCategoryMapper.js';

export const formatDateShort = (isoOrDate) => {
  if (!isoOrDate) return '—';
  const d = new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return String(isoOrDate);
  return d.toISOString().slice(0, 10);
};

export const formatDateTime = (isoOrDate) => {
  if (!isoOrDate) return '—';
  const d = new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return String(isoOrDate);
  return `${d.toISOString().slice(0, 16).replace('T', ' ')} UTC`;
};

export const formatTimeValue = (timeInput) => {
  if (!timeInput) return '—';
  const str = String(timeInput);
  if (str.includes('T')) {
    return str.slice(11, 16);
  }
  return str.slice(0, 5);
};

export const normalizeCitizenIncident = (inc) => {
  if (!inc) return null;
  const frontendCat = toFrontendIncidentCategory(inc.category);
  return {
    ...inc,
    backendCategory: inc.category,
    category: frontendCat,
    categoryLabel: getIncidentCategoryLabel(inc.category),
    localityName: inc.locality?.name || inc.localityName || 'Registered Locality',
    reportedDate: formatDateShort(inc.createdAt),
    createdAtFormatted: formatDateTime(inc.createdAt),
    createdAt: formatDateShort(inc.createdAt),
    rawCreatedAt: inc.createdAt,
  };
};

export const buildIncidentChartSeries = (incidents = []) => {
  const monthBuckets = new Map();
  const categoryBuckets = new Map();

  for (const inc of incidents) {
    const d = new Date(inc.rawCreatedAt || inc.createdAt);
    const monthKey = Number.isNaN(d.getTime())
      ? 'Unknown'
      : d.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' });

    if (!monthBuckets.has(monthKey)) {
      monthBuckets.set(monthKey, { month: monthKey, submitted: 0, resolved: 0 });
    }
    const mb = monthBuckets.get(monthKey);
    mb.submitted += 1;
    if (inc.status === 'RESOLVED' || inc.status === 'CLOSED') {
      mb.resolved += 1;
    }

    const catLabel = getIncidentCategoryLabel(inc.backendCategory || inc.category);
    categoryBuckets.set(catLabel, (categoryBuckets.get(catLabel) || 0) + 1);
  }

  return {
    monthlySeries: Array.from(monthBuckets.values()),
    categorySeries: Array.from(categoryBuckets.entries()).map(([category, count]) => ({
      category,
      count,
    })),
  };
};

export const isSimulatedSource = (source) =>
  source === 'SIMULATED' || source === 'SIMULATOR';

export const WATER_QUALITY_PARAM_META = Object.freeze({
  PH: { label: 'pH Level', target: '6.5 – 8.5', min: 6.5, max: 8.5 },
  TURBIDITY: { label: 'Turbidity', target: '< 5.0 NTU', max: 5.0 },
  TDS: { label: 'Total Dissolved Solids (TDS)', target: '< 500 mg/L', max: 500 },
  CHLORINE: { label: 'Residual Chlorine', target: '0.2 – 1.0 mg/L', min: 0.2, max: 1.0 },
  TEMPERATURE: { label: 'Water Temperature', target: '15 – 32 °C', min: 15, max: 32 },
  DISSOLVED_OXYGEN: { label: 'Dissolved Oxygen', target: '> 5.0 mg/L', min: 5.0 },
});

export const evaluateBasicIndicatorStatus = (parameter, value) => {
  const meta = WATER_QUALITY_PARAM_META[parameter];
  const num = Number(value);
  if (!meta || !Number.isFinite(num)) {
    return { status: 'ACTIVE', label: 'Observed' };
  }
  if ((meta.min !== undefined && num < meta.min) || (meta.max !== undefined && num > meta.max)) {
    return { status: 'WARNING', label: 'Out of Target Range' };
  }
  return { status: 'RESOLVED', label: 'Within Nominal Range' };
};
