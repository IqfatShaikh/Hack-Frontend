'use client';

import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, Droplets, RefreshCw } from 'lucide-react';
import { Badge, Button, Card, DataStateView, StatusBadge } from '../../../components/ui/index.js';
import { analyticsService } from '../../../features/analytics/analyticsService.js';
import { useCitizenAuth } from '../../../features/citizen/CitizenAuthContext.jsx';
import {
  evaluateBasicIndicatorStatus,
  formatDateTime,
  isSimulatedSource,
  WATER_QUALITY_PARAM_META,
} from '../../../features/citizen/citizenFormatters.js';
import { CitizenShell } from '../../../features/citizen/CitizenShell.jsx';
import { sensorService } from '../../../features/sensors/sensorService.js';
import {
  createInitialDataState,
  DATA_SOURCE,
  DATA_STATUS,
  toErrorState,
  toLoadingState,
  toSuccessState,
} from '../../../lib/dataState.js';

const QUALITY_PARAMS = Object.keys(WATER_QUALITY_PARAM_META);

function CitizenWaterQualityContent() {
  const { isAuthenticated } = useCitizenAuth();
  const [state, setState] = useState(() =>
    createInitialDataState({ source: DATA_SOURCE.LIVE_API })
  );

  const loadQuality = useCallback(async () => {
    if (!isAuthenticated) return;
    setState((prev) => toLoadingState(prev));
    try {
      const [waterRes, monRes] = await Promise.all([
        analyticsService.getCitizenLocalityWater(),
        sensorService.getMonitoringOverview().catch(() => null),
      ]);
      setState(
        toSuccessState(
          {
            water: waterRes?.data || {},
            monitoring: monRes?.data || null,
          },
          { source: DATA_SOURCE.LIVE_API }
        )
      );
    } catch (err) {
      setState((prev) => toErrorState(err, prev));
    }
  }, [isAuthenticated]);

  useEffect(() => {
    loadQuality();
  }, [loadQuality]);

  const indicators = state.data?.water?.latestIndicators || [];
  const locality = state.data?.water?.locality;
  const activeAdvisories = state.data?.water?.activeAlertSummary?.advisories || [];

  const qualityMetrics = QUALITY_PARAMS.map((param) => {
    const actual = indicators.find((i) => i.parameter === param && !isSimulatedSource(i.source));
    const simulated = indicators.find((i) => i.parameter === param && isSimulatedSource(i.source));
    const chosen = actual || simulated || null;
    const meta = WATER_QUALITY_PARAM_META[param];
    const evaluation = chosen ? evaluateBasicIndicatorStatus(param, chosen.value) : null;
    return {
      key: param,
      label: meta.label,
      target: meta.target,
      reading: chosen,
      hasActual: Boolean(actual),
      hasSimulated: Boolean(simulated),
      evaluation,
    };
  });

  const qualityRows = indicators.filter((i) => QUALITY_PARAMS.includes(i.parameter));

  return (
    <DataStateView
      status={state.status === DATA_STATUS.IDLE ? DATA_STATUS.LOADING : state.status}
      error={state.error}
      loadingVariant="card"
      onRetry={loadQuality}
    >
      {/* Non-Certification & Source Distinction Notice */}
      <div className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900">
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
          <div>
            <p className="font-bold">
              Locality Telemetry Advisory — {locality?.name || 'Registered Locality'}
            </p>
            <p className="mt-0.5">
              Actual hardware readings (`ACTUAL`/`MQTT`/`HTTP_WEBHOOK`) and simulated readings
              (`SIMULATED`/`SIMULATOR`) are explicitly badged below. Basic sensor indicators do{' '}
              <strong>not</strong> certify drinking-water potability or official safety; abnormal
              values require qualified laboratory and field inspection.
            </p>
          </div>
        </div>
        <Button size="sm" variant="outline" onClick={loadQuality}>
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </Button>
      </div>

      {/* 6 Metric Cards */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {qualityMetrics.map((metric) => (
          <Card key={metric.key} className="p-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <Droplets className="h-4 w-4 text-[#134074]" />
                  <h2 className="font-display text-sm font-bold text-[#0B1C30]">{metric.label}</h2>
                </div>
                <p className="mt-0.5 text-[11px] text-[#0B1C30]/65">
                  Advisory range: {metric.target}
                </p>
              </div>
              <Badge variant={metric.hasActual ? 'teal' : 'mint'}>
                {metric.reading
                  ? isSimulatedSource(metric.reading.source)
                    ? 'SIMULATED'
                    : 'ACTUAL'
                  : 'NO READING'}
              </Badge>
            </div>

            <div className="mt-3 flex items-baseline gap-2">
              {metric.reading ? (
                <>
                  <span className="font-display text-3xl font-bold text-[#0B1C30]">
                    {metric.reading.value}
                  </span>
                  <span className="text-sm font-medium text-[#134074]">{metric.reading.unit}</span>
                </>
              ) : (
                <span className="text-sm font-medium text-[#38485D]">No reading available</span>
              )}
            </div>

            <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#B7C8E1]/60 pt-3 text-[11px]">
              {metric.evaluation ? (
                <StatusBadge status={metric.evaluation.status} label={metric.evaluation.label} />
              ) : (
                <span className="text-[#38485D]">Awaiting telemetry</span>
              )}
              <span className="text-[#0B1C30]/65">
                {metric.reading ? formatDateTime(metric.reading.recordedAt) : '—'}
              </span>
            </div>
          </Card>
        ))}
      </section>

      {/* Active Advisories + Latest Readings Table */}
      <section className="grid gap-6 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-base font-bold text-[#0B1C30]">
              Latest Water Quality Readings (Actual vs Simulated)
            </h3>
            <Badge variant="mint">{qualityRows.length} reading(s)</Badge>
          </div>
          {qualityRows.length === 0 ? (
            <div className="mt-3 rounded-xl border border-dashed border-[#B7C8E1] bg-[#F4F8FC] p-5 text-xs text-[#38485D]">
              No water-quality sensor readings have been ingested for your registered locality yet.
            </div>
          ) : (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#B7C8E1]/60 font-bold uppercase text-[#134074]">
                    <th className="py-2 pr-4">Parameter</th>
                    <th className="py-2 pr-4">Observed</th>
                    <th className="py-2 pr-4">Source</th>
                    <th className="py-2">Recorded</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#B7C8E1]/40">
                  {qualityRows.map((row, idx) => (
                    <tr key={`${row.parameter}-${row.source}-${idx}`}>
                      <td className="py-2.5 pr-4 font-semibold text-[#0B1C30]">
                        {WATER_QUALITY_PARAM_META[row.parameter]?.label || row.parameter}
                      </td>
                      <td className="py-2.5 pr-4 font-mono">
                        {row.value} {row.unit}
                      </td>
                      <td className="py-2.5 pr-4">
                        <Badge variant={isSimulatedSource(row.source) ? 'mint' : 'teal'}>
                          {row.source}
                        </Badge>
                      </td>
                      <td className="py-2.5 text-[#38485D]">{formatDateTime(row.recordedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="mt-3 text-[11px] text-[#38485D]">
            Note: Granular historical telemetry time-series queries (`/api/v1/readings`) are restricted to Locality Head and Admin roles by backend policy.
          </p>
        </Card>

        <Card className="p-5">
          <h3 className="font-display text-base font-bold text-[#0B1C30]">
            Active Sensor Advisories ({activeAdvisories.length})
          </h3>
          {activeAdvisories.length === 0 ? (
            <p className="mt-3 text-xs text-[#38485D]">
              No active sensor threshold advisories in your locality.
            </p>
          ) : (
            <div className="mt-3 space-y-2.5">
              {activeAdvisories.map((adv, idx) => (
                <div
                  key={`${adv.parameter}-${idx}`}
                  className="rounded-xl border border-[#B7C8E1] bg-[#EAF1FF] p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#0B1C30]">{adv.parameter}</span>
                    <StatusBadge status={adv.severity} />
                  </div>
                  <p className="mt-1 text-[11px] text-[#38485D]">
                    Detected: {formatDateTime(adv.lastDetectedAt)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </Card>
      </section>
    </DataStateView>
  );
}

export default function CitizenWaterQualityPage() {
  return (
    <CitizenShell
      activeItemId="water-quality"
      title="Locality Water Quality Indicators"
      breadcrumbs={[{ label: 'Water Quality' }]}
      headerRightSlot={<Badge variant="teal">Live Advisory API</Badge>}
    >
      <CitizenWaterQualityContent />
    </CitizenShell>
  );
}
