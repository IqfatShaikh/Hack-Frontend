import { apiClient } from '../../lib/apiClient.js';

export const userService = {
  getMyProfile: (options = {}) => apiClient.get('/users/me', options),
  updateMyProfile: (payload, options = {}) => apiClient.patch('/users/me', payload, options),
  getMyGroundTeamTasks: (options = {}) => apiClient.get('/users/me/tasks', options),
  getTaskByAssignmentId: (assignmentId, options = {}) =>
    apiClient.get(`/users/tasks/${assignmentId}`, options),
  getLocalityMembers: (localityId, options = {}) =>
    apiClient.get(`/users/localities/${localityId}/members`, options),

  listUsers: (params = {}, options = {}) => apiClient.get('/users', { ...options, params }),
  createUser: (payload, options = {}) => apiClient.post('/users', payload, options),
  getUserById: (id, options = {}) => apiClient.get(`/users/${id}`, options),
  updateUser: (id, payload, options = {}) => apiClient.patch(`/users/${id}`, payload, options),
  updateUserStatus: (id, isActive, options = {}) =>
    apiClient.patch(`/users/${id}/status`, { isActive }, options),
  updateUserRole: (id, roleOrPayload, options = {}) => {
    const body =
      typeof roleOrPayload === 'object' && roleOrPayload !== null
        ? roleOrPayload
        : { role: roleOrPayload };
    return apiClient.patch(`/users/${id}/role`, body, options);
  },

  listLocalities: (params = {}, options = {}) =>
    apiClient.get('/localities', { ...options, params }),
  createLocality: (payload, options = {}) => apiClient.post('/localities', payload, options),
  getLocalityById: (id, options = {}) => apiClient.get(`/localities/${id}`, options),
  updateLocality: (id, payload, options = {}) =>
    apiClient.patch(`/localities/${id}`, payload, options),
  assignLocalityHead: (id, localityHeadId, options = {}) =>
    apiClient.patch(`/localities/${id}/assign-head`, { localityHeadId }, options),
};
