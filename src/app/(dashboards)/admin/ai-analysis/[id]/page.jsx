'use client';

import { use, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, CheckCircle2, Info, XCircle } from 'lucide-react';
import { Badge, Button, Card, DataStateView, StatusBadge } from '../../../../../components/ui/index.js';
import { AdminShell } from '../../../../../features/admin/AdminShell.jsx';
import { useAdminAuth } from '../../../../../features/admin/AdminAuthContext.jsx';
import { normalizeAdminAiAnalysis } from '../../../../../features/admin/adminFormatters.js';
import { aiAnalysisService } from '../../../../../features/ai-analysis/aiAnalysisService.js';
import { getUserErrorMessage } from '../../../../../lib/apiError.js';
import {
  createInitialDataState,
  DATA_SOURCE,
  DATA_STATUS,
  toErrorState,
  toLoadingState,
} from '../../../../../lib/dataState.js';

export default function AdminAiAnalysisDetailPage({ params }) {
  const { id } = use(params);
  const router = useRouter();
  const { isAuthenticated } = useAdminAuth();

  const [state, setState] = useState(() => createInitialDataState({ analysis: null }));
  const [reviewNote, setReviewNote] = useState('');
  const [applyPriority, setApplyPriority] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const loadItem = useCallback(async () => {
    setState((prev) => toLoadingState(prev));
    try {
      const res = await aiAnalysisService.listAnalyses();
      const rawList = res?.data?.analyses || [];
      const found = rawList.find((item) => Number(item.id) === Number(id)) || null;
      if (!found) {
        throw new Error(`AI Analysis #${id} not found`);
      }
      const analysis = normalizeAdminAiAnalysis(found);
      setReviewNote(analysis.reviewNote || '');
      setState({
        status: DATA_STATUS.SUCCESS,
        source: DATA_SOURCE.LIVE,
        data: { analysis },
        error: null,
        lastUpdated: new Date().toISOString(),
      });
    } catch (err) {
      setState((prev) => toErrorState(err, prev));
    }
  }, [id]);

  useEffect(() => {
    if (isAuthenticated && id) {
      loadItem();
    }
  }, [id, isAuthenticated, loadItem]);

  const analysis = state.data?.analysis;

  const submitReview = async (reviewStatus) => {
    if (!analysis) return;
    setSaving(true);
    setMessage('');
    setErrorMsg('');
    try {
      await aiAnalysisService.reviewAnalysis(analysis.id, {
        reviewStatus,
        ...(reviewNote.trim() ? { reviewNote: reviewNote.trim() } : {}),
        ...(reviewStatus === 'ACCEPTED' ? { applySuggestedPriority: applyPriority } : {}),
      });
      setMessage(`AI recommendation marked as ${reviewStatus}. Returning to AI Risk Analysis...`);
      router.push(`/admin/ai-analysis?reviewed=${encodeURIComponent(reviewStatus)}&code=${encodeURIComponent(analysis.analysisCode)}`);
    } catch (err) {
      setErrorMsg(getUserErrorMessage(err));
      setSaving(false);
    }
  };

  return (
    <AdminShell
      activeItemId="ai-analysis"
      title={analysis ? `${analysis.analysisCode} • AI Risk Review` : `AI Analysis #${id}`}
      breadcrumbs={[
        { label: 'AI Risk Analysis', href: '/admin/ai-analysis' },
        { label: analysis ? analysis.analysisCode : `#${id}` },
      ]}
      headerRightSlot={
        <Link href="/admin/ai-analysis">
          <Button variant="secondary" size="sm">
            <ArrowLeft className="h-4 w-4" />
            All AI Analyses
          </Button>
        </Link>
      }
    >
      <DataStateView status={state.status} error={state.error} onRetry={loadItem}>
        {analysis && (
          <div className="space-y-6">
            {message && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900">
                {message}
              </div>
            )}
            {errorMsg && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-900">
                {errorMsg}
              </div>
            )}

            <Card className="border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-900">
              <div className="flex items-start gap-2.5">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                <span>
                  Human review is mandatory. Selecting &ldquo;Accept&rdquo; optionally applies the suggested priority to the linked incident.
                </span>
              </div>
            </Card>

            <Card className="p-6 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-sm font-bold text-[#134074]">
                  {analysis.analysisCode} • {analysis.localityName}
                </span>
                <div className="flex items-center gap-2">
                  <StatusBadge status={analysis.riskLevel} />
                  <StatusBadge status={analysis.reviewStatus} />
                </div>
              </div>

              <h2 className="mt-3 text-base font-bold text-[#0B1C30]">
                {analysis.summary || 'AI Risk Assessment'}
              </h2>
              {analysis.reasoning && (
                <p className="mt-2 whitespace-pre-line text-[#0B1C30]/85">{analysis.reasoning}</p>
              )}

              <div className="mt-4 grid gap-3 rounded-xl border border-[#B7C8E1] bg-[#EAF1FF] p-4 sm:grid-cols-3">
                <div>
                  <span className="text-[#38485D]">Suggested Priority</span>
                  <p className="mt-1 font-bold text-[#0B1C30]">{analysis.recommendedPriority}</p>
                </div>
                <div>
                  <span className="text-[#38485D]">Confidence Score</span>
                  <p className="mt-1 font-bold text-[#0B1C30]">
                    {analysis.confidencePercent != null ? `${analysis.confidencePercent}%` : '—'}
                  </p>
                </div>
                <div>
                  <span className="text-[#38485D]">Linked Record</span>
                  <p className="mt-1">
                    {analysis.incidentId ? (
                      <Link href={`/admin/incidents/${analysis.incidentId}`} className="font-bold text-[#134074] underline">
                        {analysis.incidentCode}
                      </Link>
                    ) : (
                      <Badge variant="mint">{analysis.scope}</Badge>
                    )}
                  </p>
                </div>
              </div>

              <div className="mt-5 border-t border-[#DCEAF7] pt-4">
                <label className="mb-1 block font-semibold text-[#0B1C30]">
                  Admin Review Remarks
                </label>
                <textarea
                  rows={3}
                  value={reviewNote}
                  onChange={(e) => setReviewNote(e.target.value)}
                  placeholder="Optional justification recorded in AI review log..."
                  className="w-full rounded-xl border border-[#B7C8E1] px-3 py-2 text-[#0B1C30]"
                />
                {analysis.incidentId && (
                  <label className="mt-3 flex items-center gap-2 text-xs font-medium text-[#0B1C30]">
                    <input
                      type="checkbox"
                      checked={applyPriority}
                      onChange={(e) => setApplyPriority(e.target.checked)}
                    />
                    Apply suggested priority ({analysis.recommendedPriority}) to Incident #{analysis.incidentId} upon acceptance
                  </label>
                )}
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button variant="primary" size="sm" onClick={() => submitReview('ACCEPTED')} disabled={saving}>
                    <CheckCircle2 className="h-4 w-4" />
                    Accept Recommendation
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => submitReview('REJECTED')} disabled={saving}>
                    <XCircle className="h-4 w-4" />
                    Reject Recommendation
                  </Button>
                </div>
              </div>
            </Card>
          </div>
        )}
      </DataStateView>
    </AdminShell>
  );
}
