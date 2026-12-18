import { apiClient } from '../../lib/apiClient.js';

export const sensorService = {
  // Sensor management & readings (/api/v1/sensors/*)
  getSensorHealthSummary: (options = {}) =>
    apiClient.get('/sensors/health/summary', options),
  listSensors: (params = {}, options = {}) =>
    apiClient.get('/sensors', { ...options, params }),
  getSensorById: (id, options = {}) =>
    apiClient.get(`/sensors/${id}`, options),
  createSensor: (payload, options = {}) =>
    apiClient.post('/sensors', payload, options),
  updateSensor: (id, payload, options = {}) =>
    apiClient.patch(`/sensors/${id}`, payload, options),
  updateSensorStatus: (id, deviceStatus, options = {}) =>
    apiClient.patch(`/sensors/${id}/status`, { deviceStatus }, options),
  rotateDeviceToken: (id, options = {}) =>
    apiClient.post(`/sensors/${id}/rotate-token`, {}, options),
  upsertThreshold: (id, payload, options = {}) =>
    apiClient.put(`/sensors/${id}/thresholds`, payload, options),
  getSensorReadings: (id, params = {}, options = {}) =>
    apiClient.get(`/sensors/${id}/readings`, { ...options, params }),
  getLatestSensorReading: (id, options = {}) =>
    apiClient.get(`/sensors/${id}/latest`, options),
  getSensorHealth: (id, options = {}) =>
    apiClient.get(`/sensors/${id}/health`, options),

  // Readings & Admin simulation (/api/v1/readings, /api/v1/iot/readings/simulate)
  listReadings: (params = {}, options = {}) =>
    apiClient.get('/readings', { ...options, params }),
  simulateReading: (payload, options = {}) =>
    apiClient.post('/iot/readings/simulate', payload, options),

  // Sensor alerts & anomaly triage (/api/v1/sensor-alerts/*)
  listSensorAlerts: (params = {}, options = {}) =>
    apiClient.get('/sensor-alerts', { ...options, params }),
  getAnomalyHistory: (params = {}, options = {}) =>
    apiClient.get('/sensor-alerts/anomalies/history', { ...options, params }),
  getSensorAlertById: (id, options = {}) =>
    apiClient.get(`/sensor-alerts/${id}`, options),
  getSuggestedIncidentsForAlert: (id, options = {}) =>
    apiClient.get(`/sensor-alerts/${id}/suggested-incidents`, options),
  acknowledgeSensorAlert: (id, options = {}) =>
    apiClient.patch(`/sensor-alerts/${id}/acknowledge`, {}, options),
  reviewSensorAlert: (id, payload, options = {}) =>
    apiClient.patch(`/sensor-alerts/${id}/review`, payload, options),

  // Live monitoring polling endpoints (/api/v1/monitoring/*)
  getMonitoringOverview: (params = {}, options = {}) =>
    apiClient.get('/monitoring/overview', { ...options, params }),
  getMonitoringLatestSensors: (params = {}, options = {}) =>
    apiClient.get('/monitoring/sensors/latest', { ...options, params }),
  getMonitoringActiveAlerts: (params = {}, options = {}) =>
    apiClient.get('/monitoring/alerts/active', { ...options, params }),
  getMonitoringActivity: (params = {}, options = {}) =>
    apiClient.get('/monitoring/activity', { ...options, params }),
  getMonitoringLocality: (localityId, params = {}, options = {}) =>
    apiClient.get(`/monitoring/localities/${localityId}`, { ...options, params }),
};
