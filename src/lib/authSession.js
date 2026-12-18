/**
 * In-memory authentication session store for AQUANEX frontend.
 *
 * Security rationale:
 * Backend /api/v1/auth/login and /api/v1/auth/refresh return JWT accessToken and
 * refreshToken in JSON (no HTTP-only cookie). Keeping tokens strictly in memory avoids
 * exposing refresh credentials to persistent browser storage (localStorage / document.cookie).
 */
export function createAuthSessionStore() {
  let state = {
    accessToken: '',
    refreshToken: '',
    user: null,
  };

  let inFlightRefresh = null;
  const listeners = new Set();
  const expiredListeners = new Set();

  const notify = () => {
    const snapshot = getSnapshot();
    for (const listener of listeners) {
      listener(snapshot);
    }
  };

  const getSnapshot = () => ({
    accessToken: state.accessToken,
    hasRefreshToken: Boolean(state.refreshToken),
    user: state.user,
    role: state.user?.role || null,
    isAuthenticated: Boolean(state.accessToken && state.user),
  });

  const setSession = ({ user = null, tokens = null, accessToken = '', refreshToken = '' } = {}) => {
    const nextAccess = tokens?.accessToken ?? accessToken ?? '';
    const nextRefresh = tokens?.refreshToken ?? refreshToken ?? '';
    state = {
      accessToken: String(nextAccess || ''),
      refreshToken: String(nextRefresh || ''),
      user: user ?? state.user,
    };
    notify();
    return getSnapshot();
  };

  const setUser = (user) => {
    state = { ...state, user };
    notify();
  };

  const clearSession = ({ expired = false } = {}) => {
    const hadSession = Boolean(state.accessToken || state.refreshToken || state.user);
    state = { accessToken: '', refreshToken: '', user: null };
    notify();
    if (expired && hadSession) {
      for (const listener of expiredListeners) {
        listener();
      }
    }
  };

  /**
   * Executes a single-flight refresh operation so concurrent 401 responses never trigger
   * backend refresh-token reuse detection by sending the same rotated token twice.
   *
   * @param {(refreshToken: string) => Promise<{ user?: object, tokens?: { accessToken: string, refreshToken?: string } }>} refreshFn
   * @returns {Promise<string|null>}
   */
  const refreshAccessToken = async (refreshFn) => {
    if (!state.refreshToken || typeof refreshFn !== 'function') {
      return null;
    }

    if (inFlightRefresh) {
      return inFlightRefresh;
    }

    const tokenToRotate = state.refreshToken;
    inFlightRefresh = (async () => {
      try {
        const result = await refreshFn(tokenToRotate);
        const nextAccess = result?.tokens?.accessToken;
        const nextRefresh = result?.tokens?.refreshToken ?? tokenToRotate;
        if (!nextAccess) {
          clearSession({ expired: true });
          return null;
        }
        setSession({
          user: result?.user ?? state.user,
          accessToken: nextAccess,
          refreshToken: nextRefresh,
        });
        return nextAccess;
      } catch (err) {
        clearSession({ expired: true });
        throw err;
      } finally {
        inFlightRefresh = null;
      }
    })();

    return inFlightRefresh;
  };

  return {
    getSnapshot,
    getAccessToken: () => state.accessToken,
    getRefreshToken: () => state.refreshToken,
    getUser: () => state.user,
    getRole: () => state.user?.role || null,
    setSession,
    setUser,
    clearSession,
    refreshAccessToken,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    onSessionExpired(listener) {
      expiredListeners.add(listener);
      return () => expiredListeners.delete(listener);
    },
  };
}

export const authSession = createAuthSessionStore();
