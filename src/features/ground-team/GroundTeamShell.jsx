'use client';

import { LogOut } from 'lucide-react';
import { DashboardLayout, PortalAuthLayout } from '../../components/layout/index.js';
import { Button, LoadingSkeleton } from '../../components/ui/index.js';
import { AquanexVoiceAssistant } from '../../components/voice/AquanexVoiceAssistant.jsx';
import { useGroundTeamAuth } from './GroundTeamAuthContext.jsx';
import { GroundTeamAuthGate } from './GroundTeamAuthGate.jsx';
import { GROUND_TEAM_PROFILE_SAMPLE } from './groundTeamSampleData.js';

export function GroundTeamShell({
  activeItemId = 'overview',
  title = 'Ground Team Field Portal',
  breadcrumbs = [],
  searchValue,
  onSearchChange,
  headerRightSlot,
  children,
}) {
  const { authStatus, isAuthenticated, user, token, unreadCount, logoutGroundTeam } =
    useGroundTeamAuth();

  const resolvedHeaderSlot = isAuthenticated ? (
    <div className="flex flex-wrap items-center gap-2">
      {headerRightSlot}
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={logoutGroundTeam}
        title="Sign out of Ground Team session"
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
      <PortalAuthLayout role="GROUND_TEAM" portalTitle="Ground Team Field Portal">
        <div className="space-y-4 rounded-2xl border border-white/10 bg-[#0B2545]/80 p-6">
          <LoadingSkeleton variant="card" />
          <LoadingSkeleton variant="table" rows={3} />
        </div>
      </PortalAuthLayout>
    );
  }

  if (!isAuthenticated) {
    return (
      <PortalAuthLayout role="GROUND_TEAM" portalTitle="Ground Team Field Portal">
        <GroundTeamAuthGate />
      </PortalAuthLayout>
    );
  }

  return (
    <>
      <DashboardLayout
        role="GROUND_TEAM"
        userName={user?.name || 'Ground Team Portal'}
        title={title}
        breadcrumbs={[{ label: 'Ground Team', href: '/ground-team' }, ...breadcrumbs]}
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
        user={user || GROUND_TEAM_PROFILE_SAMPLE}
      />
    </>
  );
}
