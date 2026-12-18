import { getUserErrorMessage } from './apiError.js';

export const DATA_STATUS = Object.freeze({
  IDLE: 'idle',
  LOADING: 'loading',
  SUCCESS: 'success',
  EMPTY: 'empty',
  ERROR: 'error',
  UNAUTHORIZED: 'unauthorized',
  NETWORK_ERROR: 'network_error',
});

/**
 * Explicit origin tags keeping sample/simulated datasets isolated from live MySQL records.
 */
export const DATA_SOURCE = Object.freeze({
  LIVE_API: 'LIVE_API',
  DEMO_SAMPLE: 'DEMO_SAMPLE',
  SIMULATED_IOT: 'SIMULATED_IOT',
});

export const createInitialDataState = ({ data = null, source = DATA_SOURCE.DEMO_SAMPLE } = {}) => ({
  status: DATA_STATUS.IDLE,
  source,
  data,
  error: null,
  lastUpdatedAt: null,
});

export const toLoadingState = (prev = {}) => ({
  ...prev,
  status: DATA_STATUS.LOADING,
  error: null,
});

export const isEmptyPayload = (data) => {
  if (data === null || data === undefined) {
    return true;
  }
  if (Array.isArray(data)) {
    return data.length === 0;
  }
  if (typeof data === 'object' && Array.isArray(data.items)) {
    return data.items.length === 0;
  }
  return false;
};

export const toSuccessState = (data, { source = DATA_SOURCE.LIVE_API } = {}) => ({
  status: isEmptyPayload(data) ? DATA_STATUS.EMPTY : DATA_STATUS.SUCCESS,
  source,
  data,
  error: null,
  lastUpdatedAt: new Date().toISOString(),
});

export const toErrorState = (err, prev = {}) => {
  let status = DATA_STATUS.ERROR;
  if (err?.statusCode === 401) {
    status = DATA_STATUS.UNAUTHORIZED;
  } else if (err?.isNetworkError || err?.isTimeout || err?.code === 'NETWORK_ERROR' || err?.code === 'TIMEOUT_ERROR') {
    status = DATA_STATUS.NETWORK_ERROR;
  }

  return {
    ...prev,
    status,
    error: {
      message: getUserErrorMessage(err),
      statusCode: err?.statusCode || 0,
      code: err?.code || 'HTTP_ERROR',
      details: err?.details || null,
    },
  };
};

/**
 * Explicitly marks records with their provenance so live and simulated data never mix invisibly.
 *
 * @param {Array<object>} records
 * @param {'LIVE_API'|'DEMO_SAMPLE'|'SIMULATED_IOT'} source
 * @returns {Array<object>}
 */
export const tagDataSource = (records, source) => {
  if (!Array.isArray(records)) {
    return [];
  }
  return records.map((item) => ({
    ...item,
    _dataSource: source,
    isSimulated: source !== DATA_SOURCE.LIVE_API,
  }));
};
