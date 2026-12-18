'use client';

import { useCallback, useEffect, useState } from 'react';
import { Activity, AlertTriangle, Database, RefreshCw, Server, ShieldAlert } from 'lucide-react';
import { Badge, Button, Card, DataStateView, StatusBadge } from '../../../../components/ui/index.js';
import { AdminShell } from '../../../../features/admin/AdminShell.jsx';
import { useAdminAuth } from '../../../../features/admin/AdminAuthContext.jsx';
import { analyticsService } from '../../../../features/analytics/analyticsService.js';
import { getUserErrorMessage } from '../../../../lib/apiError.js';
import {
  createInitialDataState,
  DATA_SOURCE,
  DATA_STATUS,
  toErrorState,
  toLoadingState,
} from '../../../../lib/dataState.js';

export default function AdminSettingsPage() {
  const { isAuthenticated } = useAdminAuth();
  const [state, setState] = useState(() =>
    createInitialDataState({ health: null, readiness: null })
  );

  const loadHealth = useCallback(async () => {
    setState((prev) => toLoadingState(prev));
    try {
      const [hRes, rRes] = await Promise.all([
        analyticsService.getSystemHealth(),
        analyticsService.getSystemReadiness(),
      ]);
      setState({
        status: DATA_STATUS.SUCCESS,
        source: DATA_SOURCE.LIVE,
        data: {
          health: hRes || null,
          readiness: rRes?.data || rRes || null,
        },
        error: null,
        lastUpdated: new Date().toISOString(),
      });
    } catch (err) {
      setState((prev) => toErrorState(prev, getUserErrorMessage(err)));
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      loadHealth();
    }
  }, [isAuthenticated, loadHealth]);

  const health = state.data?.health;
  const readiness = state.data?.readiness || {};

  return (
    <AdminShell
      activeItemId="settings"
      title="System Health & Platform Settings"
      breadcrumbs={[{ label: 'Settings & System Health' }]}
      headerRightSlot={
        <Button variant="secondary" size="sm" onClick={loadHealth}>
          <RefreshCw className="h-3.5 w-3.5" />
          Check Health
        </Button>
      }
    >
      <DataStateView status={state.status} error={state.error} onRetry={loadHealth}>
        {/* Live System Health & Database Readiness */}
        <section className="grid gap-6 md:grid-cols-2">
          <Card className="p-6 text-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-display text-sm font-bold text-[#0B1C30]">
                <Server className="h-4 w-4 text-[#134074]" />
                Express Backend Health (`/api/v1/health`)
              </div>
              <StatusBadge status={health?.success ? 'AVAILABLE' : 'WARNING'} label={health?.success ? 'ONLINE' : 'CHECK'} />
            </div>
            <p className="mt-3 text-[#0B1C30]">
              {health?.message || 'AQUANEX backend health status'}
            </p>
            <p className="mt-1 text-[11px] text-[#38485D]">
              Environment: <strong>{readiness.environment || '—'}</strong> • Uptime:{' '}
              <strong>{readiness.uptimeSeconds != null ? `${readiness.uptimeSeconds}s` : '—'}</strong>
            </p>
          </Card>

          <Card className="p-6 text-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-display text-sm font-bold text-[#0B1C30]">
                <Database className="h-4 w-4 text-[#134074]" />
                MySQL Database Readiness (`/api/v1/health/ready`)
              </div>
              <StatusBadge
                status={readiness.database === 'connected' ? 'AVAILABLE' : 'CRITICAL'}
                label={readiness.database === 'connected' ? 'CONNECTED' : 'DEGRADED'}
              />
            </div>
            <p className="mt-3 text-[#0B1C30]">
              Status: <strong>{readiness.status || '—'}</strong>
            </p>
            <p className="mt-1 text-[11px] text-[#38485D]">
              Last Verified: <strong>{readiness.timestamp || state.lastUpdated || '—'}</strong>
            </p>
          </Card>
        </section>

        {/* Honest Unsupported Features Section */}
        <section className="mt-6 grid gap-6 md:grid-cols-2">
          <Card className="border-amber-200 bg-amber-50/70 p-6 text-xs text-amber-900">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-display text-sm font-bold">
                <ShieldAlert className="h-4 w-4 text-amber-700" />
                Platform Settings Configuration
              </div>
              <Badge variant="slate">BLOCKED BY MISSING BACKEND API</Badge>
            </div>
            <p className="mt-3">
              Global platform settings persistence (alert dispatch defaults, SLA timers, maintenance flags) does not currently have a backend storage endpoint in Express/MySQL. AQUANEX does not simulate persisted platform config changes in local browser state.
            </p>
          </Card>

          <Card className="border-amber-200 bg-amber-50/70 p-6 text-xs text-amber-900">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-display text-sm font-bold">
                <AlertTriangle className="h-4 w-4 text-amber-700" />
                Centralized Security Audit Logs
              </div>
              <Badge variant="slate">BLOCKED BY MISSING BACKEND API</Badge>
            </div>
            <p className="mt-3">
              A dedicated global HTTP/security audit-log API does not exist in the current backend. Operational domain records remain tracked through incident status histories, booking timelines, AI review decisions, and sensor alert histories.
            </p>
          </Card>
        </section>

        <Card className="mt-6 p-5 text-xs">
          <div className="flex items-center gap-2 font-display text-sm font-bold text-[#0B1C30]">
            <Activity className="h-4 w-4 text-[#134074]" />
            Per-Module Threshold &amp; Operational Controls
          </div>
          <p className="mt-2 text-[#38485D]">
            Live operational configurations are persisted on each domain resource: sensor warning/critical thresholds under Sensor Management, locality assignments under Locality Management, and AI priority reviews under AI Risk Analysis.
          </p>
        </Card>
      </DataStateView>
    </AdminShell>
  );
}
