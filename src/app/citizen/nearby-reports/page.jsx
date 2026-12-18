'use client';

import { useCallback, useEffect, useState } from 'react';
import { List, Map as MapIcon, MapPin, Navigation } from 'lucide-react';
import { MapCard } from '../../../components/maps/index.js';
import { Badge, Button, Card, DataStateView, Modal, StatusBadge } from '../../../components/ui/index.js';
import { useCitizenAuth } from '../../../features/citizen/CitizenAuthContext.jsx';
import { formatDateTime } from '../../../features/citizen/citizenFormatters.js';
import { CitizenShell } from '../../../features/citizen/CitizenShell.jsx';
import { getIncidentCategoryLabel } from '../../../features/incidents/incidentCategoryMapper.js';
import { incidentService } from '../../../features/incidents/incidentService.js';
import {
  createInitialDataState,
  DATA_SOURCE,
  DATA_STATUS,
  toErrorState,
  toLoadingState,
  toSuccessState,
} from '../../../lib/dataState.js';

function NearbyReportsContent() {
  const { isAuthenticated } = useCitizenAuth();
  const [latitude, setLatitude] = useState('12.9789');
  const [longitude, setLongitude] = useState('77.6412');
  const [radiusKm, setRadiusKm] = useState('10');
  const [category, setCategory] = useState('ALL');
  const [status, setStatus] = useState('ALL');
  const [viewMode, setViewMode] = useState('MAP');
  const [selectedReport, setSelectedReport] = useState(null);
  const [coordError, setCoordError] = useState('');
  const [state, setState] = useState(() =>
    createInitialDataState({ data: [], source: DATA_SOURCE.LIVE_API })
  );

  const loadNearby = useCallback(async () => {
    if (!isAuthenticated) return;
    const lat = Number(latitude);
    const lng = Number(longitude);
    const rad = Number(radiusKm);

    if (Number.isNaN(lat) || lat < -90 || lat > 90 || Number.isNaN(lng) || lng < -180 || lng > 180) {
      setCoordError('Enter valid coordinates (Latitude -90..90, Longitude -180..180).');
      return;
    }
    if (Number.isNaN(rad) || rad < 0.1 || rad > 50) {
      setCoordError('Radius must be between 0.1 and 50 km.');
      return;
    }

    setCoordError('');
    setState((prev) => toLoadingState(prev));
    try {
      const res = await incidentService.getNearbyIncidents({
        latitude: lat,
        longitude: lng,
        radiusKm: rad,
        ...(category !== 'ALL' ? { category } : {}),
        ...(status !== 'ALL' ? { status } : {}),
        limit: 30,
      });
      setState(toSuccessState(res?.data?.incidents || [], { source: DATA_SOURCE.LIVE_API }));
    } catch (err) {
      setState((prev) => toErrorState(err, prev));
    }
  }, [category, isAuthenticated, latitude, longitude, radiusKm, status]);

  useEffect(() => {
    loadNearby();
  }, [loadNearby]);

  const handleUseGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setCoordError('Browser geolocation is unavailable.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(pos.coords.latitude.toFixed(6));
        setLongitude(pos.coords.longitude.toFixed(6));
        setCoordError('');
      },
      () => setCoordError('Could not read GPS location. Enter coordinates manually.')
    );
  };

  const reports = Array.isArray(state.data) ? state.data : [];
  const markers = reports.map((r) => ({
    id: `nearby-${r.id}`,
    title: `#${r.id} ${getIncidentCategoryLabel(r.category)}`,
    subtitle: `${r.address} (${r.distanceKm} km away) — ${r.status}`,
    latitude: Number(r.latitude),
    longitude: Number(r.longitude),
    severity: r.priority,
  }));

  return (
    <>
      <Card className="space-y-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Filter nearby category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-xs font-medium text-[#0B1C30]"
            >
              <option value="ALL">All Categories</option>
              <option value="WATER_LEAKAGE">Water Leakage</option>
              <option value="DAMAGED_PIPELINE">Damaged Pipeline</option>
              <option value="SUSPECTED_CONTAMINATION">Suspected Contamination</option>
              <option value="FLOODING">Flooding</option>
              <option value="OTHER">Other</option>
            </select>

            <select
              aria-label="Filter nearby status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-xs font-medium text-[#0B1C30]"
            >
              <option value="ALL">All Active Statuses</option>
              <option value="SUBMITTED">Submitted</option>
              <option value="UNDER_REVIEW">Under Review</option>
              <option value="ASSIGNED">Assigned</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="RESOLVED">Resolved</option>
            </select>

            <select
              aria-label="Radius in km"
              value={radiusKm}
              onChange={(e) => setRadiusKm(e.target.value)}
              className="rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-xs font-medium text-[#0B1C30]"
            >
              <option value="2">2 km radius</option>
              <option value="5">5 km radius</option>
              <option value="10">10 km radius</option>
              <option value="25">25 km radius</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5 rounded-xl border border-[#B7C8E1] bg-[#EAF1FF] p-1">
            <Button
              size="sm"
              variant={viewMode === 'MAP' ? 'primary' : 'ghost'}
              onClick={() => setViewMode('MAP')}
            >
              <MapIcon className="h-3.5 w-3.5" />
              Map View
            </Button>
            <Button
              size="sm"
              variant={viewMode === 'LIST' ? 'primary' : 'ghost'}
              onClick={() => setViewMode('LIST')}
            >
              <List className="h-3.5 w-3.5" />
              List View
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-[#B7C8E1]/50 pt-3 text-xs">
          <input
            type="text"
            aria-label="Center Latitude"
            value={latitude}
            onChange={(e) => setLatitude(e.target.value)}
            placeholder="Latitude"
            className="w-32 rounded-lg border border-[#B7C8E1] bg-white px-2.5 py-1.5 font-mono text-xs"
          />
          <input
            type="text"
            aria-label="Center Longitude"
            value={longitude}
            onChange={(e) => setLongitude(e.target.value)}
            placeholder="Longitude"
            className="w-32 rounded-lg border border-[#B7C8E1] bg-white px-2.5 py-1.5 font-mono text-xs"
          />
          <Button type="button" size="sm" variant="outline" onClick={handleUseGps}>
            <Navigation className="h-3.5 w-3.5" />
            Use GPS
          </Button>
          <Button type="button" size="sm" variant="secondary" onClick={loadNearby}>
            Search Area
          </Button>
          {coordError && <span className="text-rose-600">{coordError}</span>}
        </div>
      </Card>

      <DataStateView
        status={state.status === DATA_STATUS.IDLE ? DATA_STATUS.LOADING : state.status}
        error={state.error}
        loadingVariant="map"
        emptyTitle="No nearby reports found"
        emptyDescription="No non-rejected incidents exist within the selected radius and filters for your locality."
        onRetry={loadNearby}
      >
        {viewMode === 'MAP' ? (
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <MapCard
                title="Sanitized Locality Incidents Map"
                subtitle="Live incident markers via OpenStreetMap & Leaflet (private user details omitted)"
                center={[Number(latitude) || 12.9789, Number(longitude) || 77.6412]}
                zoom={13}
                height={390}
                markers={markers}
              />
            </div>

            <Card className="space-y-3 p-5">
              <h3 className="font-display text-base font-bold text-[#0B1C30]">
                Visible Nearby Incidents ({reports.length})
              </h3>
              {reports.map((rep) => (
                <button
                  key={rep.id}
                  type="button"
                  onClick={() => setSelectedReport(rep)}
                  className="w-full rounded-xl border border-[#B7C8E1]/60 bg-[#EAF1FF] p-3 text-left transition hover:border-[#B7C8E1]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-[#134074]">#{rep.id}</span>
                    <StatusBadge status={rep.status} />
                  </div>
                  <p className="mt-1 text-sm font-semibold text-[#0B1C30]">
                    {getIncidentCategoryLabel(rep.category)}
                  </p>
                  <p className="text-xs text-[#0B1C30]/70">
                    {rep.address} • {rep.distanceKm} km
                  </p>
                </button>
              ))}
            </Card>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {reports.map((rep) => (
              <Card key={rep.id} className="p-5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-[#134074]" />
                    <span className="font-mono text-xs font-bold text-[#134074]">#{rep.id}</span>
                  </div>
                  <div className="flex gap-1.5">
                    <StatusBadge status={rep.priority} />
                    <StatusBadge status={rep.status} />
                  </div>
                </div>
                <h3 className="mt-2 font-display text-base font-bold text-[#0B1C30]">
                  {getIncidentCategoryLabel(rep.category)}
                </h3>
                <p className="mt-1 text-xs text-[#0B1C30]/70">
                  {rep.locality?.name || 'Registered Locality'} • {formatDateTime(rep.createdAt)}
                </p>
                <div className="mt-3 flex items-center justify-between border-t border-[#B7C8E1]/60 pt-3 text-xs">
                  <span className="text-[#0B1C30]/70">
                    {rep.address} ({rep.distanceKm} km)
                  </span>
                  <Button size="sm" variant="outline" onClick={() => setSelectedReport(rep)}>
                    Details
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </DataStateView>

      <Modal
        isOpen={Boolean(selectedReport)}
        onClose={() => setSelectedReport(null)}
        title={selectedReport ? `Public Report #${selectedReport.id}` : ''}
        subtitle={selectedReport?.locality?.name || 'Sanitized Locality Report'}
        footer={
          <Button variant="primary" size="sm" onClick={() => setSelectedReport(null)}>
            Close
          </Button>
        }
      >
        {selectedReport && (
          <div className="space-y-2.5 text-xs">
            <div className="flex items-center gap-2">
              <StatusBadge status={selectedReport.priority} />
              <StatusBadge status={selectedReport.status} />
              <Badge variant="mint">{selectedReport.distanceKm} km away</Badge>
            </div>
            <p><strong>Category:</strong> {getIncidentCategoryLabel(selectedReport.category)}</p>
            <p><strong>Location:</strong> {selectedReport.address}</p>
            <p><strong>Coordinates:</strong> {selectedReport.latitude}, {selectedReport.longitude}</p>
            <p><strong>Reported:</strong> {formatDateTime(selectedReport.createdAt)}</p>
            <p className="text-[11px] text-[#134074]">
              Sanitized public locality record — complainant identity, private descriptions, and staff notes are excluded by backend privacy enforcement.
            </p>
          </div>
        )}
      </Modal>
    </>
  );
}

export default function NearbyReportsPage() {
  return (
    <CitizenShell
      activeItemId="nearby-reports"
      title="Nearby Community Reports"
      breadcrumbs={[{ label: 'Nearby Reports' }]}
      headerRightSlot={<Badge variant="teal">Sanitized Live Public API</Badge>}
    >
      <NearbyReportsContent />
    </CitizenShell>
  );
}
