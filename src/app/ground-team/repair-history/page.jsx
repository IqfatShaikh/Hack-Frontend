'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Camera,
  CheckCircle2,
  Eye,
  MapPin,
  RefreshCw,
  Video,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  DataStateView,
  Modal,
  SearchBar,
  StatusBadge,
} from '../../../components/ui/index.js';
import { assignmentService } from '../../../features/assignments/assignmentService.js';
import { useGroundTeamAuth } from '../../../features/ground-team/GroundTeamAuthContext.jsx';
import { GroundTeamShell } from '../../../features/ground-team/GroundTeamShell.jsx';
import {
  formatDateTime,
  normalizeAssignmentRecord,
} from '../../../features/ground-team/groundTeamFormatters.js';
import { incidentService } from '../../../features/incidents/incidentService.js';
import {
  createInitialDataState,
  DATA_SOURCE,
  DATA_STATUS,
  toErrorState,
  toLoadingState,
} from '../../../lib/dataState.js';
import { resolveMediaUrl } from '../../../lib/env.js';

function RepairHistoryContent() {
  const { user } = useGroundTeamAuth();
  const [state, setState] = useState(() =>
    createInitialDataState({ source: DATA_SOURCE.LIVE_API })
  );
  const [search, setSearch] = useState('');
  const [selectedRepair, setSelectedRepair] = useState(null);

  const loadHistory = useCallback(async () => {
    setState((prev) => (prev.data ? prev : toLoadingState(prev)));
    try {
      const [assignmentsRes, incidentsRes] = await Promise.all([
        assignmentService.listAssignments({ taskStatus: 'COMPLETED' }),
        incidentService.listIncidents({ limit: 50 }).catch(() => null),
      ]);

      const incidentMediaMap = new Map();
      for (const inc of incidentsRes?.data?.incidents || []) {
        incidentMediaMap.set(inc.id, inc.media || []);
      }

      const raw = assignmentsRes?.data?.assignments || [];
      const merged = raw
        .map(normalizeAssignmentRecord)
        .filter(Boolean)
        .map((item) => ({
          ...item,
          media: incidentMediaMap.get(item.incidentId) || [],
        }));

      setState({
        status: DATA_STATUS.SUCCESS,
        source: DATA_SOURCE.LIVE_API,
        error: null,
        data: merged,
        lastUpdatedAt: new Date().toISOString(),
      });
    } catch (err) {
      setState((prev) => toErrorState(err, prev));
    }
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const historyItems = useMemo(() => state.data || [], [state.data]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) {
      return historyItems;
    }
    return historyItems.filter(
      (item) =>
        String(item.incidentId).includes(q) ||
        item.taskCode.toLowerCase().includes(q) ||
        item.address.toLowerCase().includes(q) ||
        (item.repairSummary || '').toLowerCase().includes(q) ||
        (item.inspectionNotes || '').toLowerCase().includes(q)
    );
  }, [historyItems, search]);

  return (
    <DataStateView
      status={state.status}
      error={state.error}
      onRetry={loadHistory}
    >
      <Card className="p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="Search completed incident ID, street, or repair summary..."
            className="w-full sm:max-w-md"
          />
          <div className="flex items-center gap-2">
            <Badge variant="mint">{historyItems.length} Completed Repairs</Badge>
            <Button variant="outline" size="sm" onClick={loadHistory}>
              <RefreshCw className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </Card>

      {filtered.length === 0 ? (
        <Card className="p-8 text-center text-xs text-[#0B1C30]/65">
          {historyItems.length === 0
            ? `No completed repair records recorded yet for ${user?.name || 'your account'}.`
            : 'No completed repair records matched your search.'}
        </Card>
      ) : (
        <div className="space-y-4">
          {filtered.map((item) => (
            <Card key={item.id} className="p-5">
              <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#134074]">
                      {item.taskCode} • {item.incidentCode}
                    </span>
                    <StatusBadge status={item.taskStatus} />
                    {item.incidentStatus && <StatusBadge status={item.incidentStatus} />}
                    <Badge variant="teal">{item.categoryLabel}</Badge>
                  </div>

                  <p className="flex items-center gap-1.5 text-xs font-semibold text-[#0B1C30]">
                    <MapPin className="h-3.5 w-3.5 text-[#134074]" />
                    {item.address} ({item.localityName})
                  </p>

                  <p className="text-xs text-[#0B1C30]/85">
                    <strong>Resolution:</strong>{' '}
                    {item.repairSummary ||
                      item.inspectionNotes ||
                      'Completed on site and submitted for Locality Head verification.'}
                  </p>

                  <div className="flex flex-wrap items-center gap-4 text-[11px] text-[#0B1C30]/65">
                    <span>Completed: {item.completedAtFormatted}</span>
                    <span>Assigned By: {item.assignedByName}</span>
                    <span>Evidence Files: {item.media.length}</span>
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    className="min-h-[40px]"
                    onClick={() => setSelectedRepair(item)}
                  >
                    <Eye className="h-4 w-4" />
                    View Summary
                  </Button>
                  <Link href={`/ground-team/incidents/${item.incidentId}`}>
                    <Button variant="secondary" size="sm" className="min-h-[40px]">
                      Incident #{item.incidentId}
                    </Button>
                  </Link>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        isOpen={Boolean(selectedRepair)}
        onClose={() => setSelectedRepair(null)}
        title={selectedRepair ? `${selectedRepair.taskCode} • Repair Record` : ''}
        subtitle={
          selectedRepair
            ? `${selectedRepair.incidentCode} • ${selectedRepair.address}`
            : ''
        }
        footer={
          <div className="flex justify-end gap-2">
            {selectedRepair && (
              <Link href={`/ground-team/incidents/${selectedRepair.incidentId}`}>
                <Button variant="secondary" size="sm">
                  Open Incident Detail
                </Button>
              </Link>
            )}
            <Button variant="primary" size="sm" onClick={() => setSelectedRepair(null)}>
              Close
            </Button>
          </div>
        }
      >
        {selectedRepair && (
          <div className="space-y-4 text-xs text-[#0B1C30]">
            <div className="flex items-center gap-2 rounded-xl bg-[#EAF1FF] p-3 text-[#134074]">
              <CheckCircle2 className="h-5 w-5 shrink-0" />
              <div>
                <p className="font-bold">
                  Completed at {selectedRepair.completedAtFormatted}
                </p>
                <p className="text-[11px]">
                  Incident status:{' '}
                  {String(selectedRepair.incidentStatus || 'COMPLETED').replace(/_/g, ' ')}
                </p>
              </div>
            </div>

            {selectedRepair.inspectionNotes && (
              <div className="rounded-xl border border-[#B7C8E1] p-3.5">
                <p className="font-bold text-[#134074]">Inspection Findings</p>
                <pre className="mt-2 whitespace-pre-wrap font-sans text-xs text-[#0B1C30]/85">
                  {selectedRepair.inspectionNotes}
                </pre>
              </div>
            )}

            <div>
              <p className="font-bold text-[#0B1C30]">Final Resolution</p>
              <p className="mt-1 text-[#0B1C30]/80">
                {selectedRepair.repairSummary ||
                  'No separate repair summary recorded; check inspection notes and incident timeline.'}
              </p>
            </div>

            <div>
              <p className="mb-2 font-bold text-[#0B1C30]">Uploaded Evidence</p>
              {selectedRepair.media.length === 0 ? (
                <p className="text-[11px] text-[#0B1C30]/65">
                  No uploaded photos or videos attached to this incident.
                </p>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {selectedRepair.media.map((ev) => {
                    const url = resolveMediaUrl(ev.mediaUrl);
                    return (
                      <a
                        key={ev.id}
                        href={url}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-3 rounded-xl border border-[#B7C8E1] bg-white p-3 hover:bg-[#EAF1FF]"
                      >
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF1FF] text-[#134074]">
                          {ev.mediaType === 'VIDEO' ? (
                            <Video className="h-4 w-4" />
                          ) : (
                            <Camera className="h-4 w-4" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-[#0B1C30]">
                            {ev.evidenceStage || 'REPAIR'} {ev.mediaType}
                          </p>
                          <p className="text-[11px] text-[#0B1C30]/60">
                            {formatDateTime(ev.createdAt)}
                          </p>
                        </div>
                      </a>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </DataStateView>
  );
}

export default function GroundTeamRepairHistoryPage() {
  return (
    <GroundTeamShell
      activeItemId="repair-history"
      title="Repair History"
      breadcrumbs={[{ label: 'Repair History' }]}
    >
      <RepairHistoryContent />
    </GroundTeamShell>
  );
}
