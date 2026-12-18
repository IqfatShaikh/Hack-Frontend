/**
 * Normalized API Client Error preserving status codes and safe validation feedback
 * without leaking stack traces or internal backend details.
 */
export class ApiClientError extends Error {
  constructor(
    message,
    {
      statusCode = 0,
      code = 'HTTP_ERROR',
      details = null,
      requestId = null,
      isNetworkError = false,
      isTimeout = false,
      isAborted = false,
    } = {}
  ) {
    super(message);
    this.name = 'ApiClientError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.requestId = requestId;
    this.isNetworkError = isNetworkError;
    this.isTimeout = isTimeout;
    this.isAborted = isAborted;
  }
}

const DEFAULT_MESSAGES_BY_STATUS = Object.freeze({
  400: 'Please check your input and try again.',
  401: 'Your session is missing or has expired. Please sign in again.',
  403: 'You do not have permission to perform this action.',
  404: 'The requested record or endpoint was not found.',
  409: 'This request conflicts with an existing record or current state.',
  422: 'Submitted data could not be validated.',
  429: 'Too many requests. Please wait a moment and try again.',
  500: 'An unexpected server error occurred. Please try again later.',
  502: 'AQUANEX backend gateway is temporarily unavailable.',
  503: 'AQUANEX service is temporarily unavailable. Please try again shortly.',
});

const STATUS_CODES_ENUM = Object.freeze({
  400: 'BAD_REQUEST',
  401: 'UNAUTHORIZED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  409: 'CONFLICT',
  422: 'VALIDATION_ERROR',
  429: 'RATE_LIMITED',
});

/**
 * Strips internal-only keys (e.g. stack traces) from error detail payloads.
 *
 * @param {unknown} rawErrors
 * @returns {Array|object|null}
 */
export const sanitizeErrorDetails = (rawErrors) => {
  if (!rawErrors || typeof rawErrors !== 'object') {
    return null;
  }
  if (Array.isArray(rawErrors)) {
    return rawErrors.map((entry) => {
      if (entry && typeof entry === 'object') {
        const { stack: _ignored, ...safeEntry } = entry;
        return safeEntry;
      }
      return entry;
    });
  }
  const { stack: _ignored, ...rest } = rawErrors;
  return Object.keys(rest).length > 0 ? rest : null;
};

/**
 * Maps an HTTP error response from the Express backend into ApiClientError.
 *
 * @param {{ statusCode: number, payload: object|null, requestId?: string|null }} params
 * @returns {ApiClientError}
 */
export const normalizeHttpError = ({ statusCode, payload, requestId = null }) => {
  const code =
    STATUS_CODES_ENUM[statusCode] ||
    (statusCode >= 500 ? 'SERVER_ERROR' : 'HTTP_ERROR');

  const safeDetails = sanitizeErrorDetails(payload?.errors);
  const rawMessage = typeof payload?.message === 'string' ? payload.message.trim() : '';

  // Never leak raw 5xx internal error messages to UI users
  const message =
    statusCode >= 500
      ? DEFAULT_MESSAGES_BY_STATUS[statusCode] || DEFAULT_MESSAGES_BY_STATUS[500]
      : rawMessage || DEFAULT_MESSAGES_BY_STATUS[statusCode] || `Request failed (${statusCode})`;

  return new ApiClientError(message, {
    statusCode,
    code,
    details: safeDetails,
    requestId,
  });
};

/**
 * Maps fetch / AbortController failures into safe ApiClientError instances.
 *
 * @param {unknown} error
 * @param {{ timedOut?: boolean }} [options]
 * @returns {ApiClientError}
 */
export const normalizeNetworkError = (error, { timedOut = false } = {}) => {
  if (error instanceof ApiClientError) {
    return error;
  }

  if (timedOut || error?.name === 'TimeoutError') {
    return new ApiClientError('Request timed out while waiting for the AQUANEX server.', {
      statusCode: 0,
      code: 'TIMEOUT_ERROR',
      isTimeout: true,
    });
  }

  if (error?.name === 'AbortError') {
    return new ApiClientError('Request was cancelled.', {
      statusCode: 0,
      code: 'ABORTED_ERROR',
      isAborted: true,
    });
  }

  return new ApiClientError(
    'Unable to connect to the AQUANEX server. Please check your network and try again.',
    {
      statusCode: 0,
      code: 'NETWORK_ERROR',
      isNetworkError: true,
    }
  );
};

/**
 * Extracts a concise, UI-safe error summary (including first field validation message if available).
 *
 * @param {unknown} error
 * @returns {string}
 */
export const getUserErrorMessage = (error) => {
  if (!error) {
    return DEFAULT_MESSAGES_BY_STATUS[500];
  }
  if (Array.isArray(error.details) && error.details.length > 0 && error.details[0]?.message) {
    return `${error.message}: ${error.details[0].message}`;
  }
  return error.message || DEFAULT_MESSAGES_BY_STATUS[500];
};
