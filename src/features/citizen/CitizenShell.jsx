'use client';

import { LogOut } from 'lucide-react';
import { DashboardLayout, PortalAuthLayout } from '../../components/layout/index.js';
import { Button, LoadingSkeleton } from '../../components/ui/index.js';
import { AquanexVoiceAssistant } from '../../components/voice/AquanexVoiceAssistant.jsx';
import { useCitizenAuth } from './CitizenAuthContext.jsx';
import { CitizenAuthGate } from './CitizenAuthGate.jsx';
import { CITIZEN_PROFILE_SAMPLE } from './citizenSampleData.js';

export function CitizenShell({
  activeItemId = 'overview',
  title = 'Citizen Water Portal',
  breadcrumbs = [],
  searchValue,
  onSearchChange,
  headerRightSlot,
  children,
}) {
  const { authStatus, isAuthenticated, user, token, unreadCount, logoutCitizen } =
    useCitizenAuth();

  const resolvedHeaderSlot = isAuthenticated ? (
    <div className="flex flex-wrap items-center gap-2">
      {headerRightSlot}
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={logoutCitizen}
        title="Sign out of Citizen session"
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
      <PortalAuthLayout role="CITIZEN" portalTitle="Citizen Water Portal">
        <div className="space-y-4 rounded-2xl border border-white/10 bg-[#0B2545]/80 p-6">
          <LoadingSkeleton variant="card" />
          <LoadingSkeleton variant="table" rows={3} />
        </div>
      </PortalAuthLayout>
    );
  }

  if (!isAuthenticated) {
    return (
      <PortalAuthLayout role="CITIZEN" portalTitle="Citizen Water Portal">
        <CitizenAuthGate />
      </PortalAuthLayout>
    );
  }

  return (
    <>
      <DashboardLayout
        role="CITIZEN"
        userName={user?.name || 'Citizen Portal'}
        title={title}
        breadcrumbs={[{ label: 'Citizen Portal', href: '/citizen' }, ...breadcrumbs]}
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
        user={user || CITIZEN_PROFILE_SAMPLE}
      />
    </>
  );
}
