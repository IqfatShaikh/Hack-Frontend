'use client';

import 'leaflet/dist/leaflet.css';
import { CircleMarker, MapContainer, Popup, TileLayer } from 'react-leaflet';

const MARKER_COLORS = {
  CRITICAL: '#DC2626',
  URGENT: '#DC2626',
  HIGH: '#F59E0B',
  WARNING: '#F59E0B',
  MEDIUM: '#5B9BD5',
  LOW: '#16A34A',
  SENSOR: '#134074',
  TANKER: '#5B9BD5',
  WATER_LEAKAGE: '#134074',
  DAMAGED_PIPELINE: '#F59E0B',
  FLOODING: '#5B9BD5',
  SUSPECTED_CONTAMINATION: '#DC2626',
  DEFAULT: '#0B2545',
};

export default function LeafletMapView({ center = [12.9716, 77.5946], zoom = 12, markers = [] }) {
  return (
    <MapContainer
      center={center}
      zoom={zoom}
      scrollWheelZoom={false}
      className="z-0 h-full w-full rounded-lg"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      {markers.map((marker) => {
        const lat = marker.latitude ?? marker.position?.[0];
        const lng = marker.longitude ?? marker.position?.[1];
        if (typeof lat !== 'number' || typeof lng !== 'number') {
          return null;
        }
        const key = String(
          marker.severity || marker.status || marker.category || marker.type || 'DEFAULT'
        ).toUpperCase();
        const color = MARKER_COLORS[key] || MARKER_COLORS.DEFAULT;
        const radius = key === 'SENSOR' ? 7 : key === 'CRITICAL' || key === 'URGENT' ? 11 : 9;

        return (
          <CircleMarker
            key={marker.id}
            center={[lat, lng]}
            radius={radius}
            pathOptions={{
              color,
              fillColor: color,
              fillOpacity: key === 'SENSOR' ? 0.88 : 0.72,
              weight: key === 'SENSOR' ? 3 : 2,
            }}
          >
            <Popup>
              <div className="text-xs text-[#0B1C30]">
                <p className="font-bold text-[#0B2545]">{marker.title}</p>
                {(marker.subtitle || marker.description) && (
                  <p className="mt-0.5 text-[#134074]">{marker.subtitle || marker.description}</p>
                )}
              </div>
            </Popup>
          </CircleMarker>
        );
      })}
    </MapContainer>
  );
}
