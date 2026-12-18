'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { getUserErrorMessage } from '../../lib/apiError.js';
import { authSession } from '../../lib/authSession.js';
import { authService } from '../auth/authService.js';
import { notificationService } from '../notifications/notificationService.js';

const LocalityHeadAuthContext = createContext(null);

export const resolveHeadLocality = (user) => {
  if (!user) return { id: null, name: 'Assigned Locality' };
  const headed = Array.isArray(user.headedLocalities) ? user.headedLocalities[0] : null;
  if (headed?.id) return headed;
  if (user.locality?.id) return user.locality;
  if (user.localityId) return { id: user.localityId, name: `Locality #${user.localityId}` };
  return { id: null, name: 'Assigned Locality' };
};

export function LocalityHeadAuthProvider({ children }) {
  const initial = authSession.getSnapshot();
  const initialValid = initial.isAuthenticated && initial.user?.role === 'LOCALITY_HEAD';

  const [authStatus, setAuthStatus] = useState(
    initialValid ? 'authenticated' : 'restoring'
  ); // 'restoring' | 'authenticated' | 'unauthenticated'
  const [user, setUser] = useState(initialValid ? initial.user : null);
  const [token, setToken] = useState(initialValid ? initial.accessToken : '');
  const [authError, setAuthError] = useState('');
  const [unreadCount, setUnreadCount] = useState(0);

  const syncFromStore = useCallback((snapshot) => {
    if (snapshot.isAuthenticated && snapshot.user?.role === 'LOCALITY_HEAD') {
      setUser(snapshot.user);
      setToken(snapshot.accessToken);
      setAuthStatus('authenticated');
    } else if (!snapshot.isAuthenticated) {
      setUser(null);
      setToken('');
      setUnreadCount(0);
      setAuthStatus('unauthenticated');
    }
  }, []);

  const refreshUnreadCount = useCallback(async () => {
    if (!authSession.getAccessToken() || authSession.getRole() !== 'LOCALITY_HEAD') {
      setUnreadCount(0);
      return 0;
    }
    try {
      const res = await notificationService.getUnreadCount();
      const count = Number(res?.data?.unreadCount ?? 0);
      setUnreadCount(count);
      return count;
    } catch {
      return 0;
    }
  }, []);

  useEffect(() => {
    let active = true;

    const unsubscribe = authSession.subscribe((snapshot) => {
      if (!active) return;
      syncFromStore(snapshot);
    });

    const unsubExpired = authSession.onSessionExpired(() => {
      if (!active) return;
      setAuthError('Your session expired. Please sign in again to continue.');
      setUser(null);
      setToken('');
      setUnreadCount(0);
      setAuthStatus('unauthenticated');
    });

    const restore = async () => {
      const snap = authSession.getSnapshot();
      if (snap.isAuthenticated && snap.user?.role === 'LOCALITY_HEAD') {
        setAuthStatus('authenticated');
        await refreshUnreadCount();
        return;
      }

      try {
        const res = await authService.refreshToken(undefined, { sessionStore: authSession });
        if (!active) return;
        const restoredUser = res?.data?.user;
        if (!restoredUser || restoredUser.role !== 'LOCALITY_HEAD') {
          await authService.logout({ allDevices: false }, { sessionStore: authSession }).catch(() => {});
          setAuthStatus('unauthenticated');
          return;
        }
        setUser(restoredUser);
        setToken(res.data.tokens.accessToken);
        setAuthStatus('authenticated');
        await refreshUnreadCount();
      } catch {
        if (!active) return;
        authSession.clearSession({ expired: false });
        setAuthStatus('unauthenticated');
      }
    };

    restore();

    return () => {
      active = false;
      unsubscribe();
      unsubExpired();
    };
  }, [refreshUnreadCount, syncFromStore]);

  const loginLocalityHead = useCallback(
    async ({ email, password }) => {
      setAuthError('');
      try {
        const res = await authService.login({ email, password }, { sessionStore: authSession });
        const signedInUser = res?.data?.user;
        if (!signedInUser || signedInUser.role !== 'LOCALITY_HEAD') {
          await authService.logout({}, { sessionStore: authSession }).catch(() => {});
          const msg = 'Locality Control Center requires an active LOCALITY_HEAD account.';
          setAuthError(msg);
          throw new Error(msg);
        }
        setUser(signedInUser);
        setToken(res.data.tokens.accessToken);
        setAuthStatus('authenticated');
        await refreshUnreadCount();
        return signedInUser;
      } catch (err) {
        const msg = getUserErrorMessage(err);
        setAuthError(msg);
        throw err;
      }
    },
    [refreshUnreadCount]
  );

  const logoutLocalityHead = useCallback(async () => {
    setAuthError('');
    await authService.logout({}, { sessionStore: authSession }).catch(() => {
      authSession.clearSession({ expired: false });
    });
    setUser(null);
    setToken('');
    setUnreadCount(0);
    setAuthStatus('unauthenticated');
  }, []);

  const updateCachedUser = useCallback((nextUser) => {
    if (nextUser) {
      authSession.setUser(nextUser);
      setUser(nextUser);
    }
  }, []);

  const headLocality = resolveHeadLocality(user);

  return (
    <LocalityHeadAuthContext.Provider
      value={{
        authStatus,
        isAuthenticated: authStatus === 'authenticated',
        user,
        localityId: headLocality.id,
        localityName: headLocality.name,
        token,
        authError,
        unreadCount,
        refreshUnreadCount,
        loginLocalityHead,
        logoutLocalityHead,
        updateCachedUser,
      }}
    >
      {children}
    </LocalityHeadAuthContext.Provider>
  );
}

export function useLocalityHeadAuth() {
  const ctx = useContext(LocalityHeadAuthContext);
  if (!ctx) {
    throw new Error('useLocalityHeadAuth must be used within a LocalityHeadAuthProvider');
  }
  return ctx;
}
