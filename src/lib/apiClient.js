import {
  ApiClientError,
  normalizeHttpError,
  normalizeNetworkError,
} from './apiError.js';
import { authSession } from './authSession.js';
import { REQUEST_TIMEOUT_MS, resolveApiUrl } from './env.js';

const AUTH_SKIP_REFRESH_PATHS = ['/auth/login', '/auth/register', '/auth/refresh'];

const buildQueryString = (params) => {
  if (!params || typeof params !== 'object') {
    return '';
  }
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') {
      continue;
    }
    if (Array.isArray(value)) {
      for (const item of value) {
        if (item !== undefined && item !== null && item !== '') {
          search.append(key, String(item));
        }
      }
    } else {
      search.set(key, String(value));
    }
  }
  const qs = search.toString();
  return qs ? `?${qs}` : '';
};

const isFormDataBody = (body) =>
  typeof FormData !== 'undefined' && body instanceof FormData;

const shouldAttemptRefresh = ({
  path,
  statusCode,
  skipAuthRefresh,
  _retried,
  token,
  sessionStore,
}) => {
  if (statusCode !== 401 || skipAuthRefresh || _retried || !sessionStore) {
    return false;
  }
  const cleanPath = String(path || '').split('?')[0];
  if (AUTH_SKIP_REFRESH_PATHS.some((p) => cleanPath.endsWith(p))) {
    return false;
  }
  const sessionToken = sessionStore.getAccessToken();
  if (!sessionStore.getRefreshToken()) {
    return false;
  }
  if (token && sessionToken && token !== sessionToken) {
    return false;
  }
  return true;
};

/**
 * Executes a configured HTTP request against the AQUANEX Express backend.
 * Supports JSON & FormData multipart payloads, timeouts, cancellation, normalized errors,
 * and single-flight refresh-token retry for active sessions.
 *
 * @param {string} path
 * @param {object} [options]
 * @returns {Promise<any>}
 */
export const apiRequest = async (
  path,
  {
    method = 'GET',
    body,
    params,
    token,
    headers: customHeaders = {},
    signal,
    timeoutMs = REQUEST_TIMEOUT_MS,
    skipAuthRefresh = false,
    credentials = 'include',
    sessionStore = authSession,
    fetchImpl = globalThis.fetch,
    _retried = false,
  } = {}
) => {
  if (typeof fetchImpl !== 'function') {
    throw new ApiClientError('Fetch API is unavailable in this environment.', {
      code: 'NETWORK_ERROR',
      isNetworkError: true,
    });
  }

  const effectiveToken = token ?? sessionStore?.getAccessToken?.() ?? '';
  const multipart = isFormDataBody(body);

  const headers = { ...customHeaders };
  if (effectiveToken) {
    headers.Authorization = `Bearer ${effectiveToken}`;
  }

  let serializedBody;
  if (body !== undefined && body !== null && method !== 'GET' && method !== 'HEAD') {
    if (multipart || typeof body === 'string') {
      // For FormData, omit Content-Type so the browser/fetch sets multipart boundary cleanly
      if (multipart) {
        delete headers['Content-Type'];
        delete headers['content-type'];
      }
      serializedBody = body;
    } else {
      headers['Content-Type'] = headers['Content-Type'] || 'application/json';
      serializedBody = JSON.stringify(body);
    }
  }

  const controller = new AbortController();
  let timedOut = false;
  const timeoutHandle =
    timeoutMs > 0
      ? setTimeout(() => {
          timedOut = true;
          controller.abort();
        }, timeoutMs)
      : null;

  const onExternalAbort = () => controller.abort();
  if (signal) {
    if (signal.aborted) {
      if (timeoutHandle) clearTimeout(timeoutHandle);
      throw normalizeNetworkError(Object.assign(new Error('Aborted'), { name: 'AbortError' }));
    }
    signal.addEventListener('abort', onExternalAbort, { once: true });
  }

  const url = `${resolveApiUrl(path)}${buildQueryString(params)}`;

  let response;
  try {
    response = await fetchImpl(url, {
      method,
      headers,
      body: serializedBody,
      credentials,
      signal: controller.signal,
    });
  } catch (err) {
    if (timeoutHandle) clearTimeout(timeoutHandle);
    if (signal) signal.removeEventListener('abort', onExternalAbort);
    throw normalizeNetworkError(err, { timedOut });
  }

  if (timeoutHandle) clearTimeout(timeoutHandle);
  if (signal) signal.removeEventListener('abort', onExternalAbort);

  const requestId = response.headers?.get?.('x-request-id') || null;
  if (response.status === 204) {
    return { success: true, data: null };
  }

  const contentType = response.headers?.get?.('content-type') || '';
  const payload = contentType.includes('application/json') || !contentType
    ? await response.json().catch(() => null)
    : await response.text().catch(() => null);

  if (!response.ok) {
    if (
      shouldAttemptRefresh({
        path,
        statusCode: response.status,
        skipAuthRefresh,
        _retried,
        token,
        sessionStore,
      }) &&
      sessionStore
    ) {
      try {
        const refreshedAccessToken = await sessionStore.refreshAccessToken(
          async (refreshToken) => {
            const refreshRes = await apiRequest('/auth/refresh', {
              method: 'POST',
              body: refreshToken ? { refreshToken } : {},
              skipAuthRefresh: true,
              credentials,
              sessionStore,
              fetchImpl,
              timeoutMs,
            });
            return refreshRes.data;
          }
        );

        if (refreshedAccessToken) {
          return apiRequest(path, {
            method,
            body,
            params,
            token: refreshedAccessToken,
            headers: customHeaders,
            signal,
            timeoutMs,
            skipAuthRefresh: true,
            credentials,
            sessionStore,
            fetchImpl,
            _retried: true,
          });
        }
      } catch {
        // Refresh failed and sessionStore cleared; surface normalized 401 below
      }
    }

    throw normalizeHttpError({
      statusCode: response.status,
      payload: typeof payload === 'object' ? payload : { message: String(payload || '') },
      requestId,
    });
  }

  return payload;
};

export const apiClient = Object.freeze({
  request: apiRequest,
  get: (path, options = {}) => apiRequest(path, { ...options, method: 'GET' }),
  post: (path, body, options = {}) => apiRequest(path, { ...options, method: 'POST', body }),
  put: (path, body, options = {}) => apiRequest(path, { ...options, method: 'PUT', body }),
  patch: (path, body, options = {}) => apiRequest(path, { ...options, method: 'PATCH', body }),
  delete: (path, options = {}) => apiRequest(path, { ...options, method: 'DELETE' }),
});
