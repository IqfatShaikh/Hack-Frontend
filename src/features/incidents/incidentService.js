import { apiClient } from '../../lib/apiClient.js';
import { toBackendIncidentCategory } from './incidentCategoryMapper.js';

const mapIncidentFilters = (params = {}) => {
  if (!params || !params.category) {
    return params;
  }
  return {
    ...params,
    category: toBackendIncidentCategory(params.category),
  };
};

export const incidentService = {
  createIncident(payload, options = {}) {
    const mappedPayload = {
      ...payload,
      category: toBackendIncidentCategory(payload.category),
    };
    return apiClient.post('/incidents', mappedPayload, options);
  },

  listIncidents(params = {}, options = {}) {
    return apiClient.get('/incidents', {
      ...options,
      params: mapIncidentFilters(params),
    });
  },

  getIncidentById(id, options = {}) {
    return apiClient.get(`/incidents/${id}`, options);
  },

  updateIncident(id, payload, options = {}) {
    const mappedPayload = payload?.category
      ? { ...payload, category: toBackendIncidentCategory(payload.category) }
      : payload;
    return apiClient.patch(`/incidents/${id}`, mappedPayload, options);
  },

  updateIncidentStatus(id, payload, options = {}) {
    return apiClient.patch(`/incidents/${id}/status`, payload, options);
  },

  assignIncident(id, payload, options = {}) {
    return apiClient.post(`/incidents/${id}/assign`, payload, options);
  },

  /**
   * Uploads up to 5 photo/video evidence files using FormData against POST /api/v1/incidents/:id/media.
   * Uses `files` field name and `evidenceStage` ('REPORT' | 'INSPECTION' | 'REPAIR') matching multer middleware.
   */
  uploadIncidentMedia(id, { files = [], evidenceStage = 'REPORT' } = {}, options = {}) {
    const formData = new FormData();
    formData.append('evidenceStage', evidenceStage);
    for (const file of files) {
      formData.append('files', file);
    }
    return apiClient.post(`/incidents/${id}/media`, formData, options);
  },

  getNearbyIncidents(params = {}, options = {}) {
    return apiClient.get('/incidents/nearby', {
      ...options,
      params: mapIncidentFilters(params),
    });
  },

  // Public Complaints tracking routes (/api/v1/public-complaints/*)
  getPublicAuthorities(options = {}) {
    return apiClient.get('/public-complaints/authorities', options);
  },
  getMyPublicComplaints(params = {}, options = {}) {
    return apiClient.get('/public-complaints/my', { ...options, params });
  },
  createPublicComplaint(payload, options = {}) {
    return apiClient.post('/public-complaints', payload, options);
  },
  getPublicComplaintById(id, options = {}) {
    return apiClient.get(`/public-complaints/${id}`, options);
  },
  updateComplaintReference(id, payload, options = {}) {
    return apiClient.patch(`/public-complaints/${id}/reference`, payload, options);
  },
  addComplaintFollowUp(id, remarks, options = {}) {
    return apiClient.patch(`/public-complaints/${id}/follow-up`, { remarks }, options);
  },
  updateComplaintStatus(id, payload, options = {}) {
    return apiClient.patch(`/public-complaints/${id}/status`, payload, options);
  },
};
