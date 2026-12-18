import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { apiClient, apiRequest } from '../src/lib/apiClient.js';
import { ApiClientError, getUserErrorMessage, normalizeHttpError } from '../src/lib/apiError.js';
import { createAuthSessionStore } from '../src/lib/authSession.js';
import {
  DATA_SOURCE,
  DATA_STATUS,
  tagDataSource,
  toErrorState,
  toLoadingState,
  toSuccessState,
} from '../src/lib/dataState.js';
import {
  normalizeApiBaseUrl,
  parseTimeoutMs,
  resolveApiUrl,
  resolveMediaUrl,
} from '../src/lib/env.js';
import { authService } from '../src/features/auth/authService.js';
import {
  BACKEND_INCIDENT_CATEGORIES,
  FRONTEND_INCIDENT_CATEGORIES,
  getIncidentCategoryLabel,
  isValidBackendIncidentCategory,
  isValidFrontendIncidentCategory,
  mapBackendIncidentCategory,
  safeToBackendIncidentCategory,
  toBackendIncidentCategory,
  toFrontendIncidentCategory,
} from '../src/features/incidents/incidentCategoryMapper.js';
import { incidentService } from '../src/features/incidents/incidentService.js';
import { tankerService } from '../src/features/tankers/tankerService.js';
import { sensorService } from '../src/features/sensors/sensorService.js';
import { notificationService } from '../src/features/notifications/notificationService.js';
import { assignmentService } from '../src/features/assignments/assignmentService.js';
import { analyticsService } from '../src/features/analytics/analyticsService.js';
import { userService } from '../src/features/users/userService.js';
import { aiAnalysisService } from '../src/features/ai-analysis/aiAnalysisService.js';

const FRONTEND_ROOT = path.resolve(process.cwd());

const jsonResponse = (status, body, headers = {}) =>
  new Response(body === null ? null : JSON.stringify(body), {
    status,
    headers: {
      ...(body !== null ? { 'content-type': 'application/json' } : {}),
      ...headers,
    },
  });

test('1. JSON requests support GET/POST/PUT/PATCH/DELETE, query params, and 204 responses', async () => {
  const captured = [];
  const mockFetch = async (url, init) => {
    captured.push({ url, method: init.method, headers: init.headers, body: init.body });
    if (init.method === 'DELETE') {
      return new Response(null, { status: 204 });
    }
    return jsonResponse(200, { success: true, data: { ok: true } });
  };

  await apiClient.get('/incidents', {
    params: { status: 'SUBMITTED', localityId: 1, empty: '', ignored: undefined },
    fetchImpl: mockFetch,
  });
  await apiClient.post('/incidents', { address: '12th Main' }, { fetchImpl: mockFetch });
  await apiClient.put('/sensors/1/thresholds', { parameter: 'PH' }, { fetchImpl: mockFetch });
  await apiClient.patch('/users/me', { name: 'Ananya' }, { fetchImpl: mockFetch });
  const delRes = await apiClient.delete('/notifications/9', { fetchImpl: mockFetch });

  assert.match(captured[0].url, /\/incidents\?status=SUBMITTED&localityId=1$/);
  assert.equal(captured[1].method, 'POST');
  assert.equal(captured[1].headers['Content-Type'], 'application/json');
  assert.equal(captured[1].body, JSON.stringify({ address: '12th Main' }));
  assert.equal(captured[2].method, 'PUT');
  assert.equal(captured[3].method, 'PATCH');
  assert.equal(captured[4].method, 'DELETE');
  assert.equal(delRes.data, null);
});

test('2. Multipart FormData uploads omit manual Content-Type boundary and preserve files/fields', async () => {
  let seenInit = null;
  const mockFetch = async (url, init) => {
    seenInit = { url, init };
    return jsonResponse(201, { success: true, data: { media: [{ id: 1 }] } });
  };

  const blob = new Blob([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])], {
    type: 'image/png',
  });
  const file = new File([blob], 'pipe-leak.png', { type: 'image/png' });

  const res = await incidentService.uploadIncidentMedia(
    42,
    { files: [file], evidenceStage: 'REPORT' },
    { token: 'jwt_access_abc', fetchImpl: mockFetch }
  );

  assert.equal(res.status, undefined);
  assert.equal(res.success, true);
  assert.match(seenInit.url, /\/incidents\/42\/media$/);
  assert.equal(seenInit.init.method, 'POST');
  assert.equal(seenInit.init.headers.Authorization, 'Bearer jwt_access_abc');
  assert.equal('Content-Type' in seenInit.init.headers, false);
  assert.equal(seenInit.init.body instanceof FormData, true);
  assert.equal(seenInit.init.body.get('evidenceStage'), 'REPORT');
  assert.equal(seenInit.init.body.getAll('files').length, 1);
});

test('3. Authentication headers and in-memory session storage avoid unsafe browser persistence', async () => {
  const session = createAuthSessionStore();
  let seenAuth = '';
  const mockFetch = async (_url, init) => {
    seenAuth = init.headers.Authorization;
    return jsonResponse(200, {
      success: true,
      data: {
        user: { id: 6, role: 'CITIZEN', name: 'Ananya Verma' },
        tokens: { accessToken: 'access_1', refreshToken: 'refresh_1' },
      },
    });
  };

  await authService.login(
    { email: 'citizen.ananya@aquanex.io', password: 'Password@123' },
    { sessionStore: session, fetchImpl: mockFetch }
  );
  assert.equal(session.getAccessToken(), 'access_1');
  assert.equal(session.getRole(), 'CITIZEN');

  await authService.getMe({ sessionStore: session, fetchImpl: mockFetch });
  assert.equal(seenAuth, 'Bearer access_1');

  const authFileSrc = fs.readFileSync(
    path.join(FRONTEND_ROOT, 'src/lib/authSession.js'),
    'utf8'
  );
  assert.equal(
    /\b(localStorage|sessionStorage)\s*\.\s*(get|set|remove)Item|\bdocument\.cookie\s*=/.test(
      authFileSrc
    ),
    false
  );
});

test('4 & 5. Token expiration triggers single-flight refresh & retry, prevents loops, and clears expired sessions', async () => {
  const session = createAuthSessionStore();
  session.setSession({
    user: { id: 6, role: 'CITIZEN' },
    accessToken: 'expired_access',
    refreshToken: 'valid_refresh_1',
  });

  let refreshCalls = 0;
  const mockFetch = async (url, init) => {
    if (url.endsWith('/auth/refresh')) {
      refreshCalls += 1;
      const body = JSON.parse(init.body);
      assert.equal(body.refreshToken, 'valid_refresh_1');
      return jsonResponse(200, {
        success: true,
        data: {
          user: { id: 6, role: 'CITIZEN' },
          tokens: { accessToken: 'fresh_access_2', refreshToken: 'rotated_refresh_2' },
        },
      });
    }
    if (init.headers.Authorization === 'Bearer expired_access') {
      return jsonResponse(401, { success: false, message: 'Token expired' });
    }
    if (init.headers.Authorization === 'Bearer fresh_access_2') {
      return jsonResponse(200, { success: true, data: { path: url } });
    }
    return jsonResponse(401, { success: false, message: 'Unauthorized' });
  };

  // Concurrent requests hitting 401 must share ONE refresh request
  const [resA, resB] = await Promise.all([
    apiClient.get('/incidents', { sessionStore: session, fetchImpl: mockFetch }),
    apiClient.get('/notifications/unread-count', { sessionStore: session, fetchImpl: mockFetch }),
  ]);

  assert.equal(refreshCalls, 1);
  assert.equal(resA.success, true);
  assert.equal(resB.success, true);
  assert.equal(session.getAccessToken(), 'fresh_access_2');
  assert.equal(session.getRefreshToken(), 'rotated_refresh_2');

  // If refresh fails or retried endpoint still returns 401, loop stops and session clears
  let expiredNotified = 0;
  session.onSessionExpired(() => {
    expiredNotified += 1;
  });

  const alwaysFailFetch = async () =>
    jsonResponse(401, { success: false, message: 'Refresh token invalid' });

  await assert.rejects(
    () => apiClient.get('/incidents', { sessionStore: session, fetchImpl: alwaysFailFetch }),
    (err) => err instanceof ApiClientError && err.statusCode === 401 && err.code === 'UNAUTHORIZED'
  );
  assert.equal(expiredNotified, 1);
  assert.equal(session.getAccessToken(), '');
});

test('6. Centralized IncidentCategory mapper translates frontend/backend enums and flags unmapped types', () => {
  assert.equal(FRONTEND_INCIDENT_CATEGORIES.length, 5);
  assert.equal(BACKEND_INCIDENT_CATEGORIES.length, 9);

  assert.equal(toBackendIncidentCategory('WATER_LEAKAGE'), 'PIPE_LEAK');
  assert.equal(toBackendIncidentCategory('SUSPECTED_CONTAMINATION'), 'WATER_CONTAMINATION');
  assert.equal(toBackendIncidentCategory('FLOODING'), 'OVERFLOW');
  assert.equal(toBackendIncidentCategory('DAMAGED_PIPELINE'), 'DAMAGED_PIPELINE');
  assert.equal(toBackendIncidentCategory('OTHER'), 'OTHER');
  assert.equal(toBackendIncidentCategory('sewage_mixing'), 'SEWAGE_MIXING');

  assert.equal(toFrontendIncidentCategory('PIPE_LEAK'), 'WATER_LEAKAGE');
  assert.equal(toFrontendIncidentCategory('WATER_CONTAMINATION'), 'SUSPECTED_CONTAMINATION');
  assert.equal(toFrontendIncidentCategory('OVERFLOW'), 'FLOODING');

  const unmapped = mapBackendIncidentCategory('SEWAGE_MIXING');
  assert.equal(unmapped.valid, true);
  assert.equal(unmapped.exactMatch, false);
  assert.equal(unmapped.category, 'SEWAGE_MIXING');
  assert.equal(getIncidentCategoryLabel('PIPE_LEAK'), 'Water Leakage');

  assert.throws(() => toBackendIncidentCategory('NON_EXISTENT_TYPE'), /Unsupported incident category/);
  assert.equal(safeToBackendIncidentCategory('BAD_TYPE').valid, false);
  assert.equal(isValidBackendIncidentCategory('PIPE_LEAK'), true);
  assert.equal(isValidFrontendIncidentCategory('WATER_LEAKAGE'), true);
});

test('7 & 10. Centralized API error normalization & unauthorized/dataState transitions', async () => {
  for (const [status, expectedCode] of [
    [400, 'BAD_REQUEST'],
    [401, 'UNAUTHORIZED'],
    [403, 'FORBIDDEN'],
    [404, 'NOT_FOUND'],
    [409, 'CONFLICT'],
    [422, 'VALIDATION_ERROR'],
    [429, 'RATE_LIMITED'],
    [500, 'SERVER_ERROR'],
  ]) {
    const err = normalizeHttpError({
      statusCode: status,
      payload: {
        message: status === 500 ? 'SELECT * FROM users secret SQL' : 'Operational message',
        errors: [{ field: 'email', message: 'Invalid email', stack: 'internal stack trace' }],
      },
      requestId: 'req-123',
    });
    assert.equal(err.statusCode, status);
    assert.equal(err.code, expectedCode);
    assert.equal(err.requestId, 'req-123');
    assert.equal('stack' in err.details[0], false);
    if (status === 500) {
      assert.equal(err.message.includes('SELECT * FROM'), false);
    }
  }

  const badReqErr = normalizeHttpError({
    statusCode: 400,
    payload: {
      message: 'Request validation failed',
      errors: [{ field: 'address', message: 'Address must be at least 3 characters' }],
    },
  });
  assert.match(getUserErrorMessage(badReqErr), /Address must be at least 3 characters/);

  // Test dataState transitions and strict live/sample isolation
  assert.equal(toLoadingState().status, DATA_STATUS.LOADING);
  assert.equal(toSuccessState([]).status, DATA_STATUS.EMPTY);
  assert.equal(toSuccessState([{ id: 1 }]).status, DATA_STATUS.SUCCESS);
  assert.equal(toErrorState(new ApiClientError('Denied', { statusCode: 401 })).status, DATA_STATUS.UNAUTHORIZED);

  const taggedLive = tagDataSource([{ id: 1 }], DATA_SOURCE.LIVE_API);
  const taggedSim = tagDataSource([{ id: 2 }], DATA_SOURCE.SIMULATED_IOT);
  assert.equal(taggedLive[0].isSimulated, false);
  assert.equal(taggedSim[0].isSimulated, true);

  // Verify unauthorized request surfaces ApiClientError(401)
  await assert.rejects(
    () =>
      apiRequest('/incidents', {
        fetchImpl: async () => jsonResponse(401, { success: false, message: 'Authentication token is required' }),
      }),
    (e) => e instanceof ApiClientError && e.statusCode === 401
  );
});

test('8. Network failure, request timeout, and caller abort cancellation are handled cleanly', async () => {
  await assert.rejects(
    () =>
      apiRequest('/health', {
        fetchImpl: async () => {
          throw new TypeError('fetch failed');
        },
      }),
    (e) => e instanceof ApiClientError && e.code === 'NETWORK_ERROR' && e.isNetworkError === true
  );

  await assert.rejects(
    () =>
      apiRequest('/health', {
        timeoutMs: 25,
        fetchImpl: (_url, init) =>
          new Promise((_, reject) => {
            init.signal.addEventListener('abort', () => {
              const abortErr = new Error('The operation was aborted');
              abortErr.name = 'AbortError';
              reject(abortErr);
            });
          }),
      }),
    (e) => e instanceof ApiClientError && e.code === 'TIMEOUT_ERROR' && e.isTimeout === true
  );

  const externalController = new AbortController();
  externalController.abort();
  await assert.rejects(
    () =>
      apiRequest('/health', {
        signal: externalController.signal,
        fetchImpl: async () => jsonResponse(200, { success: true }),
      }),
    (e) => e instanceof ApiClientError && e.code === 'ABORTED_ERROR' && e.isAborted === true
  );
});

test('9. Environment configuration & all feature services map cleanly to verified backend paths', async () => {
  assert.equal(normalizeApiBaseUrl('https://api.aquanex.example/api/v1/'), 'https://api.aquanex.example/api/v1');
  assert.equal(parseTimeoutMs('abc'), 15000);
  assert.equal(parseTimeoutMs('8000'), 8000);
  assert.match(resolveApiUrl('/health'), /\/api\/v1\/health$/);
  assert.match(resolveMediaUrl('/uploads/incidents/test.png'), /^https?:\/\/.*\/uploads\/incidents\/test\.png$/);
  assert.equal(resolveMediaUrl('https://res.cloudinary.com/demo/image/upload/v1/pipe.png'), 'https://res.cloudinary.com/demo/image/upload/v1/pipe.png');

  const envExample = fs.readFileSync(path.join(FRONTEND_ROOT, '.env.example'), 'utf8');
  assert.match(envExample, /NEXT_PUBLIC_API_BASE_URL=http:\/\/localhost:5000\/api\/v1/);
  assert.equal(/OPENAI_API_KEY|GEMINI_API_KEY|JWT_/.test(envExample), false);

  // Verify feature services construct exact endpoints & translated incident category payloads
  const calls = [];
  const spyFetch = async (url, init) => {
    calls.push({ url, method: init.method, body: init.body });
    return jsonResponse(200, { success: true, data: {} });
  };

  await incidentService.createIncident(
    { category: 'WATER_LEAKAGE', description: 'Pipe leaking heavily', address: '12th Main', latitude: 12.97, longitude: 77.64 },
    { fetchImpl: spyFetch }
  );
  await tankerService.checkAvailability({ localityId: 1 }, { fetchImpl: spyFetch });
  await sensorService.getMonitoringOverview({ localityId: 1 }, { fetchImpl: spyFetch });
  await notificationService.getUnreadCount({ fetchImpl: spyFetch });
  await assignmentService.listAssignments({ taskStatus: 'ASSIGNED' }, { fetchImpl: spyFetch });
  await analyticsService.getCitizenIncidents({ incidentType: 'FLOODING' }, { fetchImpl: spyFetch });
  await userService.getMyProfile({ fetchImpl: spyFetch });
  await aiAnalysisService.listAnalyses({ page: 1 }, { fetchImpl: spyFetch });

  assert.equal(JSON.parse(calls[0].body).category, 'PIPE_LEAK');
  assert.match(calls[1].url, /\/tankers\/availability\?localityId=1$/);
  assert.match(calls[2].url, /\/monitoring\/overview\?localityId=1$/);
  assert.match(calls[3].url, /\/notifications\/unread-count$/);
  assert.match(calls[4].url, /\/assignments\?taskStatus=ASSIGNED$/);
  assert.match(calls[5].url, /\/analytics\/citizen\/incidents\?incidentType=OVERFLOW$/);
  assert.match(calls[6].url, /\/users\/me$/);
  assert.match(calls[7].url, /\/ai\/analyses\?page=1$/);
});
