import { apiClient } from '../../lib/apiClient.js';

export const assignmentService = {
  listAssignments: (params = {}, options = {}) =>
    apiClient.get('/assignments', { ...options, params }),

  getAssignmentById: (id, options = {}) =>
    apiClient.get(`/assignments/${id}`, options),

  updateAssignmentStatus: (id, payload, options = {}) =>
    apiClient.patch(`/assignments/${id}/status`, payload, options),

  submitAssignmentInspection: (id, payload, options = {}) =>
    apiClient.post(`/assignments/${id}/inspection`, payload, options),
};
