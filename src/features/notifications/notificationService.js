import { apiClient } from '../../lib/apiClient.js';

export const notificationService = {
  getUnreadCount: (options = {}) =>
    apiClient.get('/notifications/unread-count', options),
  markAllRead: (options = {}) =>
    apiClient.patch('/notifications/read-all', {}, options),

  listNotifications: (params = {}, options = {}) =>
    apiClient.get('/notifications', { ...options, params }),
  getNotificationById: (id, options = {}) =>
    apiClient.get(`/notifications/${id}`, options),
  markRead: (id, options = {}) =>
    apiClient.patch(`/notifications/${id}/read`, {}, options),
  archiveNotification: (id, options = {}) =>
    apiClient.delete(`/notifications/${id}`, options),

  // Admin announcements
  createAnnouncement: (payload, options = {}) =>
    apiClient.post('/notifications/announcements', payload, options),
  listAnnouncements: (params = {}, options = {}) =>
    apiClient.get('/notifications/announcements', { ...options, params }),
};
