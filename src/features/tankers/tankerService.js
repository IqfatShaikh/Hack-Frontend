import { apiClient } from '../../lib/apiClient.js';

export const tankerService = {
  // Tanker fleet resource routes (/api/v1/tankers/*)
  checkAvailability: (params = {}, options = {}) =>
    apiClient.get('/tankers/availability', { ...options, params }),
  listTankers: (params = {}, options = {}) =>
    apiClient.get('/tankers', { ...options, params }),
  getTankerById: (id, options = {}) =>
    apiClient.get(`/tankers/${id}`, options),
  createTanker: (payload, options = {}) =>
    apiClient.post('/tankers', payload, options),
  updateTanker: (id, payload, options = {}) =>
    apiClient.patch(`/tankers/${id}`, payload, options),
  updateTankerStatus: (id, payload, options = {}) =>
    apiClient.patch(`/tankers/${id}/status`, payload, options),

  // Tanker booking routes (/api/v1/bookings/*)
  createBooking: (payload, options = {}) =>
    apiClient.post('/bookings', payload, options),
  listBookings: (params = {}, options = {}) =>
    apiClient.get('/bookings', { ...options, params }),
  getBookingById: (id, options = {}) =>
    apiClient.get(`/bookings/${id}`, options),
  updateBooking: (id, payload, options = {}) =>
    apiClient.patch(`/bookings/${id}`, payload, options),
  approveBooking: (id, payload = {}, options = {}) =>
    apiClient.post(`/bookings/${id}/approve`, payload, options),
  rejectBooking: (id, payload, options = {}) =>
    apiClient.post(`/bookings/${id}/reject`, payload, options),
  assignBooking: (id, payload, options = {}) =>
    apiClient.post(`/bookings/${id}/assign`, payload, options),
  dispatchBooking: (id, payload = {}, options = {}) =>
    apiClient.post(`/bookings/${id}/dispatch`, payload, options),
  confirmBookingDelivery: (id, payload = {}, options = {}) =>
    apiClient.post(`/bookings/${id}/delivery`, payload, options),
  cancelBooking: (id, payload, options = {}) =>
    apiClient.post(`/bookings/${id}/cancel`, payload, options),
  getBookingHistory: (id, options = {}) =>
    apiClient.get(`/bookings/${id}/history`, options),
};
