'use client';

import { LogOut } from 'lucide-react';
import { DashboardLayout, PortalAuthLayout } from '../../components/layout/index.js';
import { Button, LoadingSkeleton } from '../../components/ui/index.js';
import { AquanexVoiceAssistant } from '../../components/voice/AquanexVoiceAssistant.jsx';
import { useLocalityHeadAuth } from './LocalityHeadAuthContext.jsx';
import { LocalityHeadAuthGate } from './LocalityHeadAuthGate.jsx';
import { LH_PROFILE_SAMPLE } from './localityHeadSampleData.js';

export function LocalityHeadShell({
  activeItemId = 'overview',
  title = 'Locality Control Dashboard',
  breadcrumbs = [],
  searchValue,
  onSearchChange,
  headerRightSlot,
  children,
}) {
  const { authStatus, isAuthenticated, user, token, unreadCount, logoutLocalityHead } =
    useLocalityHeadAuth();

  const resolvedHeaderSlot = isAuthenticated ? (
    <div className="flex flex-wrap items-center gap-2">
      {headerRightSlot}
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={logoutLocalityHead}
        title="Sign out of Locality Head session"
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
      <PortalAuthLayout role="LOCALITY_HEAD" portalTitle="Locality Control Dashboard">
        <div className="space-y-4 rounded-2xl border border-white/10 bg-[#0B2545]/80 p-6">
          <LoadingSkeleton variant="card" />
          <LoadingSkeleton variant="table" rows={3} />
        </div>
      </PortalAuthLayout>
    );
  }

  if (!isAuthenticated) {
    return (
      <PortalAuthLayout role="LOCALITY_HEAD" portalTitle="Locality Control Dashboard">
        <LocalityHeadAuthGate />
      </PortalAuthLayout>
    );
  }

  return (
    <>
      <DashboardLayout
        role="LOCALITY_HEAD"
        userName={user?.name || 'Locality Control Center'}
        title={title}
        breadcrumbs={[{ label: 'Locality Head', href: '/locality-head' }, ...breadcrumbs]}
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
        user={user || LH_PROFILE_SAMPLE}
      />
    </>
  );
}
