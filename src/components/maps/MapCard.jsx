'use client';

import dynamic from 'next/dynamic';
import { MapPin } from 'lucide-react';
import { cn } from '../../lib/cn.js';
import { Badge } from '../ui/Badge.jsx';
import { Card } from '../ui/Card.jsx';
import { LoadingSkeleton } from '../ui/LoadingSkeleton.jsx';

const LeafletMapView = dynamic(() => import('./LeafletMapView.jsx'), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center rounded-lg bg-[#EAF1FF] text-xs text-[#134074]">
      Initializing interactive map...
    </div>
  ),
});

export function MapCard({
  title = 'Locality Spatial Map',
  subtitle = 'OpenStreetMap & Leaflet monitoring layer',
  center = [12.9781, 77.6409],
  zoom = 13,
  markers = [],
  height = 280,
  loading = false,
  className = '',
}) {
  if (loading) {
    return <LoadingSkeleton variant="map" className={className} />;
  }

  return (
    <Card className={cn('p-5', className)}>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-display text-base font-semibold text-[#0B2545]">{title}</h3>
          {subtitle && <p className="mt-0.5 text-xs text-[#38485D]">{subtitle}</p>}
        </div>
        <Badge variant="mint">
          <MapPin className="h-3 w-3" />
          {markers.length} Markers
        </Badge>
      </div>

      <div
        style={{ height }}
        className="w-full overflow-hidden rounded-lg border border-[#B7C8E1] bg-[#F4F8FC]"
      >
        <LeafletMapView center={center} zoom={zoom} markers={markers} />
      </div>

      {markers.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {markers.map((m) => (
            <span
              key={m.id}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#B7C8E1]/80 bg-[#EAF1FF] px-2.5 py-1 text-[11px] font-medium text-[#0B1C30]"
            >
              <span className="h-2 w-2 rounded-full bg-[#134074]" />
              {m.title}
            </span>
          ))}
        </div>
      )}
    </Card>
  );
}
