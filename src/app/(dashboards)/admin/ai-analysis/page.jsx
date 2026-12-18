'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Bot, Eye, Info, RefreshCw } from 'lucide-react';
import { StatCard } from '../../../../components/dashboard/index.js';
import { Badge, Button, Card, DataStateView, SearchBar, StatusBadge } from '../../../../components/ui/index.js';
import { AdminShell } from '../../../../features/admin/AdminShell.jsx';
import { useAdminAuth } from '../../../../features/admin/AdminAuthContext.jsx';
import { normalizeAdminAiAnalysis } from '../../../../features/admin/adminFormatters.js';
import { aiAnalysisService } from '../../../../features/ai-analysis/aiAnalysisService.js';
import { incidentService } from '../../../../features/incidents/incidentService.js';
import { getUserErrorMessage } from '../../../../lib/apiError.js';
import {
  createInitialDataState,
  DATA_SOURCE,
  DATA_STATUS,
  toErrorState,
  toLoadingState,
} from '../../../../lib/dataState.js';

export default function AdminAiAnalysisPage() {
  const { isAuthenticated } = useAdminAuth();
  const [state, setState] = useState(() =>
    createInitialDataState({ analyses: [], openIncidents: [] })
  );

  const [search, setSearch] = useState('');
  const [riskFilter, setRiskFilter] = useState('ALL');
  const [reviewFilter, setReviewFilter] = useState('ALL');
  const [selectedIncidentId, setSelectedIncidentId] = useState('');
  const [running, setRunning] = useState(false);
  const [message, setMessage] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const loadAnalyses = useCallback(async () => {
    setState((prev) => toLoadingState(prev));
    try {
      const [aiRes, incRes] = await Promise.all([
        aiAnalysisService.listAnalyses(),
        incidentService.listIncidents({ limit: 50 }),
      ]);
      const analyses = (aiRes?.data?.analyses || []).map(normalizeAdminAiAnalysis);
      const openIncidents = (incRes?.data?.incidents || []).filter(
        (i) => !['RESOLVED', 'REJECTED'].includes(i.status)
      );
      setState({
        status: DATA_STATUS.SUCCESS,
        source: DATA_SOURCE.LIVE,
        data: { analyses, openIncidents },
        error: null,
        lastUpdated: new Date().toISOString(),
      });
    } catch (err) {
      setState((prev) => toErrorState(err, prev));
    }
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const sp = new URLSearchParams(window.location.search);
      const reviewed = sp.get('reviewed');
      const code = sp.get('code');
      if (reviewed) {
        setMessage(`${code || 'AI recommendation'} marked as ${reviewed}.`);
        window.history.replaceState({}, '', '/admin/ai-analysis');
      }
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      loadAnalyses();
    }
  }, [isAuthenticated, loadAnalyses]);

  const analyses = state.data?.analyses || [];
  const openIncidents = state.data?.openIncidents || [];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return analyses.filter((a) => {
      if (riskFilter !== 'ALL' && a.riskLevel !== riskFilter) return false;
      if (reviewFilter !== 'ALL' && a.reviewStatus !== reviewFilter) return false;
      if (!q) return true;
      return (
        a.analysisCode.toLowerCase().includes(q) ||
        (a.incidentCode || '').toLowerCase().includes(q) ||
        a.localityName.toLowerCase().includes(q) ||
        (a.summary || '').toLowerCase().includes(q)
      );
    });
  }, [analyses, reviewFilter, riskFilter, search]);

  const handleAnalyzeIncident = async (e) => {
    e.preventDefault();
    if (!selectedIncidentId) return;
    setRunning(true);
    setMessage('');
    setErrorMsg('');
    try {
      await aiAnalysisService.analyzeIncident(selectedIncidentId);
      setMessage(`AI risk assessment completed for Incident #${selectedIncidentId}.`);
      setSelectedIncidentId('');
      await loadAnalyses();
    } catch (err) {
      setErrorMsg(getUserErrorMessage(err));
    } finally {
      setRunning(false);
    }
  };

  return (
    <AdminShell
      activeItemId="ai-analysis"
      title="AI Risk Analysis & Review"
      breadcrumbs={[{ label: 'AI Risk Analysis' }]}
      headerRightSlot={
        <div className="flex items-center gap-2">
          <Badge variant="mint">Gemini Advisory • Live API</Badge>
          <Button variant="secondary" size="sm" onClick={loadAnalyses}>
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </Button>
        </div>
      }
    >
      <DataStateView status={state.status} error={state.error} onRetry={loadAnalyses}>
        {message && (
          <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900">
            {message}
          </div>
        )}
        {errorMsg && (
          <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-900">
            {errorMsg}
          </div>
        )}

        <Card className="mb-6 border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-900">
          <div className="flex items-start gap-2.5">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <span>
              <strong>Advisory AI Notice:</strong> Incident classifications, priority suggestions, and risk scores are advisory recommendations only. Operational incident priorities change only when an Administrator explicitly approves them.
            </span>
          </div>
        </Card>

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard label="Total AI Assessments" value={analyses.length} icon={Bot} />
          <StatCard
            label="Pending Admin Review"
            value={analyses.filter((a) => a.reviewStatus === 'PENDING').length}
            icon={Bot}
          />
          <StatCard
            label="Accepted Recommendations"
            value={analyses.filter((a) => a.reviewStatus === 'ACCEPTED').length}
            icon={Bot}
          />
        </section>

        {/* Trigger new analysis + Filters */}
        <Card className="mt-6 p-4">
          <form onSubmit={handleAnalyzeIncident} className="mb-4 flex flex-wrap items-center gap-2 border-b border-[#DCEAF7] pb-4 text-xs">
            <select
              value={selectedIncidentId}
              onChange={(e) => setSelectedIncidentId(e.target.value)}
              className="min-w-[260px] flex-1 rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-[#0B1C30]"
            >
              <option value="">Select open incident for AI Risk Assessment...</option>
              {openIncidents.map((i) => (
                <option key={i.id} value={i.id}>
                  INC-{i.id} • {i.category} ({i.locality?.name || `Loc #${i.localityId}`})
                </option>
              ))}
            </select>
            <Button type="submit" variant="primary" size="sm" disabled={running || !selectedIncidentId}>
              <Bot className="h-3.5 w-3.5" />
              {running ? 'Analyzing...' : 'Run AI Assessment'}
            </Button>
          </form>

          <div className="grid gap-3 md:grid-cols-4">
            <SearchBar
              value={search}
              onChange={setSearch}
              placeholder="Search AI ID, incident, locality, or summary..."
              className="md:col-span-2"
            />
            <select
              value={riskFilter}
              onChange={(e) => setRiskFilter(e.target.value)}
              className="rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-xs text-[#0B1C30]"
            >
              <option value="ALL">All Risk Levels</option>
              <option value="CRITICAL">CRITICAL</option>
              <option value="HIGH">HIGH</option>
              <option value="MEDIUM">MEDIUM</option>
              <option value="LOW">LOW</option>
            </select>
            <select
              value={reviewFilter}
              onChange={(e) => setReviewFilter(e.target.value)}
              className="rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-xs text-[#0B1C30]"
            >
              <option value="ALL">All Review States</option>
              <option value="PENDING">PENDING</option>
              <option value="ACCEPTED">ACCEPTED</option>
              <option value="REJECTED">REJECTED</option>
            </select>
          </div>
        </Card>

        <section className="mt-6 grid gap-4 md:grid-cols-2">
          {filtered.length === 0 ? (
            <Card className="p-8 text-center text-xs text-[#38485D] md:col-span-2">
              No AI analyses found matching your filters.
            </Card>
          ) : (
            filtered.map((a) => (
              <Card key={a.id} className="p-5 text-xs">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <span className="font-mono font-bold text-[#134074]">
                      {a.analysisCode} • {a.incidentCode || a.sensorCode || a.scope}
                    </span>
                    <h3 className="mt-0.5 text-sm font-bold text-[#0B1C30]">
                      {a.localityName} {a.predictedCategory ? `• ${a.predictedCategory}` : ''}
                    </h3>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <StatusBadge status={a.riskLevel} />
                    <StatusBadge status={a.reviewStatus} />
                  </div>
                </div>
                <p className="mt-2 line-clamp-2 text-[#0B1C30]/85">{a.summary || a.reasoning}</p>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#DCEAF7] pt-3">
                  <span>
                    Suggested Priority: <strong>{a.recommendedPriority}</strong>
                    {a.confidencePercent != null ? ` • Confidence ${a.confidencePercent}%` : ''}
                  </span>
                  <Link href={`/admin/ai-analysis/${a.id}`}>
                    <Button variant="primary" size="sm">
                      <Eye className="h-3.5 w-3.5" />
                      Review Decision
                    </Button>
                  </Link>
                </div>
              </Card>
            ))
          )}
        </section>
      </DataStateView>
    </AdminShell>
  );
}
