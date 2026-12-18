export const SAMPLE_KPI_STATS = [
  {
    id: 'active-incidents',
    label: 'Active Incidents',
    value: '14',
    trend: '+2 today',
    trendDirection: 'up',
    subtitle: 'Sample incidents across monitored sectors',
  },
  {
    id: 'online-sensors',
    label: 'Online IoT Sensors',
    value: '22 / 24',
    trend: '91.7%',
    trendDirection: 'up',
    subtitle: 'ESP32 flow & quality telemetry online',
  },
  {
    id: 'pending-tankers',
    label: 'Tanker Dispatches',
    value: '7',
    trend: 'On schedule',
    trendDirection: 'neutral',
    subtitle: 'Sample potable water allocations',
  },
  {
    id: 'resolved-sla',
    label: 'Resolved This Week',
    value: '31',
    trend: '+14%',
    trendDirection: 'up',
    subtitle: 'Verified field completions (sample)',
  },
];

export const SAMPLE_FLOW_SERIES = [
  { label: 'Mon', flow: 18.2, threshold: 25 },
  { label: 'Tue', flow: 21.4, threshold: 25 },
  { label: 'Wed', flow: 19.6, threshold: 25 },
  { label: 'Thu', flow: 28.9, threshold: 25 },
  { label: 'Fri', flow: 22.1, threshold: 25 },
  { label: 'Sat', flow: 17.8, threshold: 25 },
  { label: 'Sun', flow: 16.5, threshold: 25 },
];

export const SAMPLE_INCIDENTS = [
  {
    id: 101,
    category: 'PIPE_LEAK',
    localityName: 'Indiranagar Zone 4',
    address: '100 Feet Road Junction',
    priority: 'HIGH',
    status: 'IN_PROGRESS',
    createdAt: '2026-12-15 09:40',
  },
  {
    id: 102,
    category: 'DAMAGED_PIPELINE',
    localityName: 'Koramangala Block 3',
    address: '80 Feet Road Feeder',
    priority: 'CRITICAL',
    status: 'ASSIGNED',
    createdAt: '2026-12-15 10:15',
  },
  {
    id: 103,
    category: 'LOW_PRESSURE',
    localityName: 'Whitefield Sector 2',
    address: 'ITPL Main Road Block B',
    priority: 'MEDIUM',
    status: 'UNDER_REVIEW',
    createdAt: '2026-12-15 11:05',
  },
  {
    id: 104,
    category: 'OVERFLOW',
    localityName: 'Indiranagar Zone 4',
    address: '12th Main Overhead Tank',
    priority: 'LOW',
    status: 'RESOLVED',
    createdAt: '2026-12-14 18:20',
  },
];

export const SAMPLE_ACTIVITY_ITEMS = [
  {
    id: 'act-1',
    title: 'Sample Ground Team dispatched to Incident #102',
    description: 'Koramangala Block 3 main feeder valve check.',
    timestamp: '5 mins ago',
    status: 'IN_PROGRESS',
  },
  {
    id: 'act-2',
    title: 'Sample Flow Anomaly detected on AQX-SENS-IND-001',
    description: 'Flow rate observed at 28.9 LPM (sample reading).',
    timestamp: '18 mins ago',
    status: 'WARNING',
  },
  {
    id: 'act-3',
    title: 'Sample Tanker AQX-TANKER-02 marked Available',
    description: 'Delivery completed in Whitefield Sector 2.',
    timestamp: '1 hour ago',
    status: 'AVAILABLE',
  },
];

export const SAMPLE_MAP_MARKERS = [
  {
    id: 'm-1',
    title: 'Pipe Leak #101',
    subtitle: 'Indiranagar Zone 4 (HIGH)',
    latitude: 12.9784,
    longitude: 77.6408,
    severity: 'HIGH',
  },
  {
    id: 'm-2',
    title: 'Damaged Pipe #102',
    subtitle: 'Koramangala Block 3 (CRITICAL)',
    latitude: 12.9345,
    longitude: 77.6264,
    severity: 'CRITICAL',
  },
  {
    id: 'm-3',
    title: 'Sensor AQX-SENS-IND-001',
    subtitle: 'Flow & Quality Node (ONLINE)',
    latitude: 12.981,
    longitude: 77.644,
    type: 'SENSOR',
  },
];
