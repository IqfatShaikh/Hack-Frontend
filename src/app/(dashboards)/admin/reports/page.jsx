'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { BarChart3, CheckCircle2, Download, Printer, RefreshCw, Truck } from 'lucide-react';
import { ChartCard, StatCard } from '../../../../components/dashboard/index.js';
import { Badge, Button, Card, DataStateView } from '../../../../components/ui/index.js';
import { AdminShell } from '../../../../features/admin/AdminShell.jsx';
import { useAdminAuth } from '../../../../features/admin/AdminAuthContext.jsx';
import {
  buildAdminCategoryChart,
  buildAdminStatusChart,
  buildOfficerWorkloadList,
  exportRowsToCsv,
} from '../../../../features/admin/adminFormatters.js';
import { analyticsService } from '../../../../features/analytics/analyticsService.js';
import { assignmentService } from '../../../../features/assignments/assignmentService.js';
import { userService } from '../../../../features/users/userService.js';
import { getUserErrorMessage } from '../../../../lib/apiError.js';
import {
  createInitialDataState,
  DATA_SOURCE,
  DATA_STATUS,
  toErrorState,
  toLoadingState,
} from '../../../../lib/dataState.js';

export default function AdminReportsPage() {
  const { isAuthenticated } = useAdminAuth();
  const [state, setState] = useState(() =>
    createInitialDataState({
      overview: null,
      incidents: null,
      localities: [],
      tankers: null,
      sensors: null,
      water: null,
      officers: [],
      assignments: [],
    })
  );

  const loadReports = useCallback(async () => {
    setState((prev) => toLoadingState(prev));
    try {
      const [ovRes, incRes, locRes, tnkRes, senRes, watRes, gtRes, asgRes] = await Promise.all([
        analyticsService.getAdminOverview(),
        analyticsService.getAdminIncidents(),
        analyticsService.getAdminLocalities(),
        analyticsService.getAdminTankers(),
        analyticsService.getAdminSensors(),
        analyticsService.getAdminWater(),
        userService.listUsers({ role: 'GROUND_TEAM' }),
        assignmentService.listAssignments({ limit: 150 }),
      ]);
      setState({
        status: DATA_STATUS.SUCCESS,
        source: DATA_SOURCE.LIVE,
        data: {
          overview: ovRes?.data?.summary || null,
          incidents: incRes?.data || null,
          localities: locRes?.data?.localities || [],
          tankers: tnkRes?.data || null,
          sensors: senRes?.data || null,
          water: watRes?.data || null,
          officers: gtRes?.data?.users || [],
          assignments: asgRes?.data?.assignments || [],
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
      loadReports();
    }
  }, [isAuthenticated, loadReports]);

  const data = state.data || {};
  const overview = data.overview || {};
  const incSummary = overview.incidents || {};
  const tankerSummary = overview.tankers || {};
  const localityRows = data.localities || [];

  const categoryChart = useMemo(
    () => buildAdminCategoryChart(data.incidents?.byType || incSummary.byType || {}),
    [data.incidents?.byType, incSummary.byType]
  );

  const statusChart = useMemo(
    () => buildAdminStatusChart(data.incidents?.byStatus || {}),
    [data.incidents?.byStatus]
  );

  const officerPerformance = useMemo(
    () => buildOfficerWorkloadList(data.officers, data.assignments),
    [data.assignments, data.officers]
  );

  const localityChart = useMemo(
    () =>
      localityRows.map((l) => ({
        locality: l.name || l.localityName,
        total: Number(l.totalIncidents ?? l.incidentsCount ?? 0),
        resolved: Number(l.resolvedIncidents ?? 0),
      })),
    [localityRows]
  );

  const exportLocalityCsv = () => {
    exportRowsToCsv(
      `aquanex-locality-report-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Locality ID', 'Locality Name', 'Total Incidents', 'Resolved Incidents', 'Active Sensors', 'Tankers'],
      localityRows.map((l) => [
        l.id,
        l.name || l.localityName,
        l.totalIncidents ?? l.incidentsCount ?? 0,
        l.resolvedIncidents ?? 0,
        l.sensorsCount ?? l.totalSensors ?? 0,
        l.tankersCount ?? l.totalTankers ?? 0,
      ])
    );
  };

  const exportTeamCsv = () => {
    exportRowsToCsv(
      `aquanex-ground-team-report-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Officer Code', 'Name', 'Email', 'Active Tasks', 'Completed Tasks', 'Availability'],
      officerPerformance.map((o) => [
        o.employeeCode,
        o.name,
        o.email,
        o.activeCount,
        o.completedCount,
        o.availability,
      ])
    );
  };

  return (
    <AdminShell
      activeItemId="reports"
      title="Platform Reports & Analytics"
      breadcrumbs={[{ label: 'Reports & Analytics' }]}
      headerRightSlot={
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={loadReports}>
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </Button>
          <Button variant="outline" size="sm" onClick={() => typeof window !== 'undefined' && window.print()}>
            <Printer className="h-3.5 w-3.5" />
            Print Report
          </Button>
        </div>
      }
    >
      <DataStateView status={state.status} error={state.error} onRetry={loadReports}>
        <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard label="Total Incidents" value={Number(incSummary.total ?? 0)} icon={BarChart3} />
          <StatCard label="Resolved Incidents" value={Number(incSummary.resolved ?? 0)} icon={CheckCircle2} />
          <StatCard label="Delivered Tankers" value={Number(tankerSummary.deliveredBookings ?? 0)} icon={Truck} />
          <StatCard label="Ground Team Roster" value={officerPerformance.length} icon={CheckCircle2} />
        </section>

        <Card className="mt-6 p-5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-sm font-bold text-[#0B1C30]">
                Export Live Analytical Datasets (CSV)
              </h2>
              <p className="text-[#38485D]">
                Exports reflect real MySQL aggregations returned by `/api/v1/analytics/admin/*`.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="primary" size="sm" onClick={exportLocalityCsv}>
                <Download className="h-4 w-4" />
                Export Locality CSV
              </Button>
              <Button variant="secondary" size="sm" onClick={exportTeamCsv}>
                <Download className="h-4 w-4" />
                Export Ground Team CSV
              </Button>
            </div>
          </div>
        </Card>

        <section className="mt-6 grid gap-6 lg:grid-cols-2">
          <ChartCard
            title="Locality Incident Comparison"
            subtitle="Total vs resolved incidents per locality"
            badgeText="LIVE"
            chartType="bar"
            data={localityChart}
            dataKey="total"
            secondaryDataKey="resolved"
            xAxisKey="locality"
          />
          <ChartCard
            title="Incident Status Breakdown"
            subtitle="Distribution across workflow stages"
            badgeText="LIVE"
            chartType="bar"
            data={statusChart}
            dataKey="count"
            xAxisKey="status"
          />
          <ChartCard
            title="Incident Category Breakdown"
            subtitle="Distribution across water event categories"
            badgeText="LIVE"
            chartType="bar"
            data={categoryChart}
            dataKey="count"
            xAxisKey="category"
          />
          <Card className="p-5 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-bold text-[#0B1C30]">
                Ground Team Resolution Summary
              </h3>
              <Badge variant="mint">Live</Badge>
            </div>
            <div className="mt-3 space-y-2">
              {officerPerformance.map((o) => (
                <div key={o.id} className="flex items-center justify-between rounded-xl border border-[#DCEAF7] p-2.5">
                  <div>
                    <p className="font-semibold text-[#0B1C30]">{o.name}</p>
                    <p className="text-[11px] text-[#38485D]">{o.employeeCode}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-[#134074]">{o.completedCount} completed</p>
                    <p className="text-[11px] text-[#38485D]">{o.activeCount} active</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </section>
      </DataStateView>
    </AdminShell>
  );
}
