'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PortalAuthLayout } from '../../components/layout/index.js';
import { LoadingSkeleton } from '../../components/ui/index.js';
import { authService } from '../../features/auth/authService.js';
import { ROLE_DASHBOARD_ROUTES, UnifiedLoginForm } from '../../features/auth/UnifiedLoginForm.jsx';
import { authSession } from '../../lib/authSession.js';

export default function UnifiedLoginPage() {
  const router = useRouter();
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let active = true;

    const resolveExistingSession = async () => {
      const snap = authSession.getSnapshot();
      if (snap.isAuthenticated && snap.user?.role) {
        const target = ROLE_DASHBOARD_ROUTES[String(snap.user.role).toUpperCase()];
        if (target) {
          router.replace(target);
          return;
        }
      }

      if (snap.hasRefreshToken) {
        try {
          const res = await authService.refreshToken(undefined, { sessionStore: authSession });
          if (!active) return;
          const role = String(res?.data?.user?.role || '').toUpperCase();
          const target = ROLE_DASHBOARD_ROUTES[role];
          if (target) {
            router.replace(target);
            return;
          }
        } catch {
          if (!active) return;
          authSession.clearSession({ expired: false });
        }
      }

      if (active) {
        setChecking(false);
      }
    };

    resolveExistingSession();
    return () => {
      active = false;
    };
  }, [router]);

  return (
    <PortalAuthLayout role="UNIFIED" portalTitle="Unified Sign-In">
      {checking ? (
        <div className="space-y-4 rounded-2xl border border-white/70 bg-white/75 p-6 backdrop-blur-md">
          <LoadingSkeleton variant="card" />
        </div>
      ) : (
        <UnifiedLoginForm />
      )}
    </PortalAuthLayout>
  );
}
