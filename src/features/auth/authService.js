import { apiClient } from '../../lib/apiClient.js';
import { authSession } from '../../lib/authSession.js';

export const authService = {
  /**
   * Registers a Citizen account via POST /api/v1/auth/register.
   * Never supplies privileged roles on public registration.
   */
  async registerCitizen(payload, { persistSession = true, sessionStore = authSession, ...options } = {}) {
    const cleanPayload = {
      name: payload.name,
      email: payload.email,
      password: payload.password,
      ...(payload.phone ? { phone: payload.phone } : {}),
      ...(payload.localityId ? { localityId: payload.localityId } : {}),
    };
    const res = await apiClient.post('/auth/register', cleanPayload, {
      ...options,
      sessionStore,
      skipAuthRefresh: true,
    });
    if (persistSession && res?.data?.tokens) {
      sessionStore.setSession(res.data);
    }
    return res;
  },

  /**
   * Authenticates any AQUANEX user via POST /api/v1/auth/login.
   */
  async login({ email, password }, { persistSession = true, sessionStore = authSession, ...options } = {}) {
    const res = await apiClient.post(
      '/auth/login',
      { email, password },
      { ...options, sessionStore, skipAuthRefresh: true }
    );
    if (persistSession && res?.data?.tokens) {
      sessionStore.setSession(res.data);
    }
    return res;
  },

  /**
   * Rotates a refresh token via POST /api/v1/auth/refresh.
   * When refreshToken is omitted in memory (e.g. after browser reload), the backend reads the HttpOnly cookie.
   */
  async refreshToken(refreshToken, { persistSession = true, sessionStore = authSession, ...options } = {}) {
    const tokenToUse = refreshToken || sessionStore.getRefreshToken();
    const res = await apiClient.post(
      '/auth/refresh',
      tokenToUse ? { refreshToken: tokenToUse } : {},
      { ...options, sessionStore, skipAuthRefresh: true }
    );
    if (persistSession && res?.data?.tokens) {
      sessionStore.setSession(res.data);
    }
    return res;
  },

  /**
   * Revokes active refresh token(s) via POST /api/v1/auth/logout and clears in-memory session.
   */
  async logout({ refreshToken, allDevices = false } = {}, { sessionStore = authSession, ...options } = {}) {
    const tokenToRevoke = refreshToken || sessionStore.getRefreshToken();
    const payload = allDevices
      ? { allDevices: true }
      : tokenToRevoke
        ? { refreshToken: tokenToRevoke, allDevices: false }
        : { allDevices: false };
    try {
      return await apiClient.post(
        '/auth/logout',
        payload,
        { ...options, sessionStore, skipAuthRefresh: true }
      );
    } finally {
      sessionStore.clearSession({ expired: false });
    }
  },

  /**
   * Fetches the authenticated user's profile from GET /api/v1/auth/me.
   */
  async getMe({ sessionStore = authSession, ...options } = {}) {
    const res = await apiClient.get('/auth/me', { ...options, sessionStore });
    if (res?.data?.user && sessionStore.getAccessToken()) {
      sessionStore.setUser(res.data.user);
    }
    return res;
  },

  /**
   * Updates the caller's password via PATCH /api/v1/auth/change-password and clears rotated tokens.
   */
  async changePassword({ currentPassword, newPassword }, { sessionStore = authSession, ...options } = {}) {
    const res = await apiClient.patch(
      '/auth/change-password',
      { currentPassword, newPassword },
      { ...options, sessionStore }
    );
    sessionStore.clearSession({ expired: false });
    return res;
  },
};
