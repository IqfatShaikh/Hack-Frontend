'use client';

import { LogOut } from 'lucide-react';
import { DashboardLayout, PortalAuthLayout } from '../../components/layout/index.js';
import { Button, LoadingSkeleton } from '../../components/ui/index.js';
import { AquanexVoiceAssistant } from '../../components/voice/AquanexVoiceAssistant.jsx';
import { useAdminAuth } from './AdminAuthContext.jsx';
import { AdminAuthGate } from './AdminAuthGate.jsx';
import { ADMIN_PROFILE_SAMPLE } from './adminSampleData.js';

export function AdminShell({
  activeItemId = 'overview',
  title = 'Admin Command Centre',
  breadcrumbs = [],
  searchValue,
  onSearchChange,
  headerRightSlot,
  children,
}) {
  const { authStatus, isAuthenticated, user, token, unreadCount, logoutAdmin } =
    useAdminAuth();

  const resolvedHeaderSlot = isAuthenticated ? (
    <div className="flex flex-wrap items-center gap-2">
      {headerRightSlot}
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={logoutAdmin}
        title="Sign out of Admin session"
      >
        <LogOut className="h-3.5 w-3.5" />
        Sign Out
      </Button>
    </div>
  ) : (
    headerRightSlot
  );

  if (authStatus === 'restoring') {
    return (
      <PortalAuthLayout role="ADMIN" portalTitle="Admin Command Centre">
        <div className="space-y-4 rounded-2xl border border-white/10 bg-[#0B2545]/80 p-6">
          <LoadingSkeleton variant="card" />
          <LoadingSkeleton variant="table" rows={3} />
        </div>
      </PortalAuthLayout>
    );
  }

  if (!isAuthenticated) {
    return (
      <PortalAuthLayout role="ADMIN" portalTitle="Admin Command Centre">
        <AdminAuthGate />
      </PortalAuthLayout>
    );
  }

  return (
    <>
      <DashboardLayout
        role="ADMIN"
        userName={user?.name || 'Admin Command Centre'}
        title={title}
        breadcrumbs={[{ label: 'Admin Command Centre', href: '/admin' }, ...breadcrumbs]}
        activeItemId={activeItemId}
        unreadCount={unreadCount}
        searchValue={searchValue}
        onSearchChange={onSearchChange}
        headerRightSlot={resolvedHeaderSlot}
      >
        {children}
      </DashboardLayout>

      {/* Preserved unified Voice Assistant mounted cleanly */}
      <AquanexVoiceAssistant
        token={token || ''}
        user={user || ADMIN_PROFILE_SAMPLE}
      />
    </>
  );
}
