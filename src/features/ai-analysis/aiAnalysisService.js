import { apiClient } from '../../lib/apiClient.js';

export const aiAnalysisService = {
  analyzeIncident: (incidentId, options = {}) =>
    apiClient.post(`/ai/incidents/${incidentId}/analyze`, {}, options),
  getIncidentAnalysis: (incidentId, options = {}) =>
    apiClient.get(`/ai/incidents/${incidentId}/analysis`, options),
  analyzeSensor: (sensorId, options = {}) =>
    apiClient.post(`/ai/sensors/${sensorId}/analyze`, {}, options),
  listAnalyses: (params = {}, options = {}) =>
    apiClient.get('/ai/analyses', { ...options, params }),
  reviewAnalysis: (analysisId, payload, options = {}) =>
    apiClient.patch(`/ai/analyses/${analysisId}/review`, payload, options),
};
