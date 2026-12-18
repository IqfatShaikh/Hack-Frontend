'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { getUserErrorMessage } from '../../lib/apiError.js';
import { authSession } from '../../lib/authSession.js';
import { authService } from '../auth/authService.js';
import { notificationService } from '../notifications/notificationService.js';

const CitizenAuthContext = createContext(null);

export function CitizenAuthProvider({ children }) {
  const initial = authSession.getSnapshot();
  const initialCitizenValid = initial.isAuthenticated && initial.user?.role === 'CITIZEN';

  const [authStatus, setAuthStatus] = useState(
    initialCitizenValid ? 'authenticated' : 'restoring'
  ); // 'restoring' | 'authenticated' | 'unauthenticated'
  const [user, setUser] = useState(initialCitizenValid ? initial.user : null);
  const [token, setToken] = useState(initialCitizenValid ? initial.accessToken : '');
  const [authError, setAuthError] = useState('');
  const [unreadCount, setUnreadCount] = useState(0);

  const syncFromStore = useCallback((snapshot) => {
    if (snapshot.isAuthenticated && snapshot.user?.role === 'CITIZEN') {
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
    if (!authSession.getAccessToken() || authSession.getRole() !== 'CITIZEN') {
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

  // Attempt secure HttpOnly refresh-cookie restoration once on initial mount if memory is empty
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
      if (snap.isAuthenticated && snap.user?.role === 'CITIZEN') {
        setAuthStatus('authenticated');
        await refreshUnreadCount();
        return;
      }

      try {
        const res = await authService.refreshToken(undefined, { sessionStore: authSession });
        if (!active) return;
        const restoredUser = res?.data?.user;
        if (!restoredUser || restoredUser.role !== 'CITIZEN') {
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

  const loginCitizen = useCallback(
    async ({ email, password }) => {
      setAuthError('');
      try {
        const res = await authService.login({ email, password }, { sessionStore: authSession });
        const signedInUser = res?.data?.user;
        if (!signedInUser || signedInUser.role !== 'CITIZEN') {
          await authService.logout({}, { sessionStore: authSession }).catch(() => {});
          const msg = 'Citizen portal access requires an active CITIZEN account.';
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

  const registerCitizen = useCallback(
    async (payload) => {
      setAuthError('');
      try {
        const res = await authService.registerCitizen(payload, { sessionStore: authSession });
        const createdUser = res?.data?.user;
        setUser(createdUser);
        setToken(res.data.tokens.accessToken);
        setAuthStatus('authenticated');
        await refreshUnreadCount();
        return createdUser;
      } catch (err) {
        const msg = getUserErrorMessage(err);
        setAuthError(msg);
        throw err;
      }
    },
    [refreshUnreadCount]
  );

  const logoutCitizen = useCallback(async () => {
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

  return (
    <CitizenAuthContext.Provider
      value={{
        authStatus,
        isAuthenticated: authStatus === 'authenticated',
        user,
        token,
        authError,
        unreadCount,
        refreshUnreadCount,
        loginCitizen,
        registerCitizen,
        logoutCitizen,
        updateCachedUser,
      }}
    >
      {children}
    </CitizenAuthContext.Provider>
  );
}

export function useCitizenAuth() {
  const ctx = useContext(CitizenAuthContext);
  if (!ctx) {
    throw new Error('useCitizenAuth must be used within a CitizenAuthProvider');
  }
  return ctx;
}
