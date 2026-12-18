'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { MapPin, RefreshCw, ShieldCheck, Wrench } from 'lucide-react';
import { IncidentTable } from '../../../components/dashboard/index.js';
import { MapCard } from '../../../components/maps/index.js';
import {
  Badge,
  Button,
  Card,
  DataStateView,
  StatusBadge,
} from '../../../components/ui/index.js';
import { useGroundTeamAuth } from '../../../features/ground-team/GroundTeamAuthContext.jsx';
import { GroundTeamShell } from '../../../features/ground-team/GroundTeamShell.jsx';
import { normalizeGroundTeamIncident } from '../../../features/ground-team/groundTeamFormatters.js';
import { incidentService } from '../../../features/incidents/incidentService.js';
import {
  createInitialDataState,
  DATA_SOURCE,
  DATA_STATUS,
  toErrorState,
  toLoadingState,
} from '../../../lib/dataState.js';

function AssignedIncidentsContent() {
  const router = useRouter();
  const { user } = useGroundTeamAuth();
  const [state, setState] = useState(() =>
    createInitialDataState({ source: DATA_SOURCE.LIVE_API })
  );
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);

  const loadIncidents = useCallback(async () => {
    setState((prev) => (prev.data ? prev : toLoadingState(prev)));
    try {
      const res = await incidentService.listIncidents({ limit: 50 });
      const raw = res?.data?.incidents || [];
      const normalized = raw
        .map((item) => normalizeGroundTeamIncident(item, user?.id))
        .filter(Boolean);
      setState({
        status: DATA_STATUS.SUCCESS,
        source: DATA_SOURCE.LIVE_API,
        error: null,
        data: normalized,
        lastUpdatedAt: new Date().toISOString(),
      });
    } catch (err) {
      setState((prev) => toErrorState(err, prev));
    }
  }, [user?.id]);

  useEffect(() => {
    loadIncidents();
  }, [loadIncidents]);

  const incidents = useMemo(() => state.data || [], [state.data]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return incidents.filter((item) => {
      if (statusFilter !== 'ALL' && item.status !== statusFilter) {
        return false;
      }
      if (!q) {
        return true;
      }
      return (
        String(item.id).includes(q) ||
        item.incidentCode.toLowerCase().includes(q) ||
        item.categoryLabel.toLowerCase().includes(q) ||
        item.address.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
      );
    });
  }, [incidents, search, statusFilter]);

  const tableRows = useMemo(
    () =>
      filtered.map((t) => ({
        id: t.id,
        category: t.category,
        localityName: t.localityName,
        address: t.address,
        priority: t.priority,
        status: t.status,
        createdAt: t.reportedDate,
      })),
    [filtered]
  );

  const pageSize = 5;
  const totalPages = Math.max(1, Math.ceil(tableRows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = tableRows.slice((safePage - 1) * pageSize, safePage * pageSize);

  const mapMarkers = useMemo(
    () =>
      filtered
        .filter(
          (item) =>
            item.latitude != null &&
            item.longitude != null &&
            Number.isFinite(Number(item.latitude)) &&
            Number.isFinite(Number(item.longitude))
        )
        .map((item) => ({
          id: item.id,
          title: `${item.incidentCode} • ${item.categoryLabel}`,
          position: [Number(item.latitude), Number(item.longitude)],
          status: item.priority,
          description: `${item.address} (${String(item.status || '').replace(/_/g, ' ')})`,
        })),
    [filtered]
  );

  return (
    <DataStateView
      status={state.status}
      error={state.error}
      onRetry={loadIncidents}
    >
      <Card className="border-[#B7C8E1] bg-[#EAF1FF] p-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5 text-xs text-[#0B1C30]">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#134074]" />
            <span>
              Restricted Ground Team Feed: Showing only incidents assigned to{' '}
              <strong>{user?.name || 'your account'}</strong> (
              {user?.locality?.name || 'Assigned Locality'}). Tap any incident to inspect full evidence, map pin, and assignment notes.
            </span>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter assigned incidents by status"
              className="rounded-xl border border-[#B7C8E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#0B1C30] outline-none focus:border-[#0B2545]"
            >
              <option value="ALL">All Incident Statuses</option>
              <option value="ASSIGNED">Assigned</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="AWAITING_VERIFICATION">Awaiting Verification</option>
              <option value="RESOLVED">Resolved</option>
              <option value="CLOSED">Closed</option>
            </select>
            <Button variant="outline" size="sm" onClick={loadIncidents}>
              <RefreshCw className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <IncidentTable
            title="My Assigned Incidents"
            incidents={paged}
            searchValue={search}
            onSearchChange={(val) => {
              setSearch(val);
              setPage(1);
            }}
            page={safePage}
            totalPages={totalPages}
            totalItems={tableRows.length}
            onPageChange={setPage}
            onRowClick={(inc) => router.push(`/ground-team/incidents/${inc.id}`)}
          />
        </div>

        <div className="space-y-4 lg:col-span-5">
          <MapCard
            title="Assigned Site Map"
            subtitle={
              mapMarkers.length > 0
                ? 'OpenStreetMap pins for your assigned incidents'
                : 'No GPS coordinates attached to matching incidents'
            }
            markers={mapMarkers}
            height={300}
          />

          <Card className="p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#134074]">
              Quick Mobile Access
            </h3>
            {filtered.length === 0 ? (
              <p className="mt-3 text-xs text-[#0B1C30]/65">
                No assigned incidents match your current filter.
              </p>
            ) : (
              <div className="mt-3 space-y-2">
                {filtered.slice(0, 3).map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-[#B7C8E1] bg-[#EAF1FF] p-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[#134074]">
                          {item.incidentCode}
                        </span>
                        <StatusBadge status={item.priority} />
                      </div>
                      <p className="mt-1 truncate text-xs font-semibold text-[#0B1C30]">
                        {item.categoryLabel}
                      </p>
                      <p className="flex items-center gap-1 truncate text-[11px] text-[#0B1C30]/65">
                        <MapPin className="h-3 w-3 shrink-0 text-[#134074]" />
                        {item.address}
                      </p>
                    </div>

                    {item.latestAssignment?.id &&
                    item.latestAssignment.taskStatus !== 'COMPLETED' &&
                    item.latestAssignment.taskStatus !== 'CANCELLED' ? (
                      <Link
                        href={`/ground-team/inspection?assignmentId=${item.latestAssignment.id}`}
                        className="shrink-0"
                      >
                        <Button size="sm" variant="primary" className="min-h-[38px]">
                          <Wrench className="h-3.5 w-3.5" />
                          Inspect
                        </Button>
                      </Link>
                    ) : (
                      <Link
                        href={`/ground-team/incidents/${item.id}`}
                        className="shrink-0"
                      >
                        <Button size="sm" variant="secondary" className="min-h-[38px]">
                          Open
                        </Button>
                      </Link>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </DataStateView>
  );
}

export default function GroundTeamAssignedIncidentsPage() {
  const { user } = useGroundTeamAuth();

  return (
    <GroundTeamShell
      activeItemId="assigned-incidents"
      title="Assigned Incidents"
      breadcrumbs={[{ label: 'Assigned Incidents' }]}
      headerRightSlot={
        user?.locality?.name ? <Badge variant="mint">{user.locality.name}</Badge> : null
      }
    >
      <AssignedIncidentsContent />
    </GroundTeamShell>
  );
}
