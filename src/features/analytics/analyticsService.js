import { apiClient } from '../../lib/apiClient.js';
import { toBackendIncidentCategory } from '../incidents/incidentCategoryMapper.js';

const mapIncidentAnalyticsParams = (params = {}) => {
  if (!params || !params.incidentType) {
    return params;
  }
  return {
    ...params,
    incidentType: toBackendIncidentCategory(params.incidentType),
  };
};

export const analyticsService = {
  // Admin analytics (/api/v1/analytics/admin/*)
  getAdminOverview: (params = {}, options = {}) =>
    apiClient.get('/analytics/admin/overview', { ...options, params }),
  getAdminIncidents: (params = {}, options = {}) =>
    apiClient.get('/analytics/admin/incidents', {
      ...options,
      params: mapIncidentAnalyticsParams(params),
    }),
  getAdminTankers: (params = {}, options = {}) =>
    apiClient.get('/analytics/admin/tankers', { ...options, params }),
  getAdminSensors: (params = {}, options = {}) =>
    apiClient.get('/analytics/admin/sensors', { ...options, params }),
  getAdminWater: (params = {}, options = {}) =>
    apiClient.get('/analytics/admin/water', { ...options, params }),
  getAdminLocalities: (params = {}, options = {}) =>
    apiClient.get('/analytics/admin/localities', { ...options, params }),
  getAdminTrends: (params = {}, options = {}) =>
    apiClient.get('/analytics/admin/trends', { ...options, params }),

  // Locality Head analytics (/api/v1/analytics/locality/*)
  getLocalityOverview: (params = {}, options = {}) =>
    apiClient.get('/analytics/locality/overview', { ...options, params }),
  getLocalityIncidents: (params = {}, options = {}) =>
    apiClient.get('/analytics/locality/incidents', {
      ...options,
      params: mapIncidentAnalyticsParams(params),
    }),
  getLocalityTankers: (params = {}, options = {}) =>
    apiClient.get('/analytics/locality/tankers', { ...options, params }),
  getLocalitySensors: (params = {}, options = {}) =>
    apiClient.get('/analytics/locality/sensors', { ...options, params }),
  getLocalityWater: (params = {}, options = {}) =>
    apiClient.get('/analytics/locality/water', { ...options, params }),
  getLocalityTrends: (params = {}, options = {}) =>
    apiClient.get('/analytics/locality/trends', { ...options, params }),

  // Ground Team analytics (/api/v1/analytics/ground-team/*)
  getGroundTeamOverview: (params = {}, options = {}) =>
    apiClient.get('/analytics/ground-team/overview', { ...options, params }),
  getGroundTeamAssignments: (params = {}, options = {}) =>
    apiClient.get('/analytics/ground-team/assignments', { ...options, params }),
  getGroundTeamPerformance: (params = {}, options = {}) =>
    apiClient.get('/analytics/ground-team/performance', { ...options, params }),
  getGroundTeamDeliveries: (params = {}, options = {}) =>
    apiClient.get('/analytics/ground-team/deliveries', { ...options, params }),

  // Citizen analytics (/api/v1/analytics/citizen/*)
  getCitizenOverview: (params = {}, options = {}) =>
    apiClient.get('/analytics/citizen/overview', { ...options, params }),
  getCitizenIncidents: (params = {}, options = {}) =>
    apiClient.get('/analytics/citizen/incidents', {
      ...options,
      params: mapIncidentAnalyticsParams(params),
    }),
  getCitizenBookings: (params = {}, options = {}) =>
    apiClient.get('/analytics/citizen/bookings', { ...options, params }),
  getCitizenLocalityWater: (params = {}, options = {}) =>
    apiClient.get('/analytics/citizen/locality-water', { ...options, params }),

  // Platform System Health (/api/v1/health & /api/v1/health/ready)
  getSystemHealth: (options = {}) => apiClient.get('/health', options),
  getSystemReadiness: (options = {}) => apiClient.get('/health/ready', options),
};
