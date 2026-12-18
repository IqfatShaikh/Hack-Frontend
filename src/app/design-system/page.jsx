'use client';

import { useMemo, useState } from 'react';
import { Activity, AlertTriangle, CheckCircle2, Droplets, Truck } from 'lucide-react';
import {
  ActivityFeed,
  ChartCard,
  IncidentTable,
  StatCard,
} from '../../components/dashboard/index.js';
import { DashboardLayout } from '../../components/layout/index.js';
import { MapCard } from '../../components/maps/index.js';
import {
  Badge,
  Button,
  LoadingSkeleton,
  Modal,
  StatusBadge,
} from '../../components/ui/index.js';
import {
  SAMPLE_ACTIVITY_ITEMS,
  SAMPLE_FLOW_SERIES,
  SAMPLE_INCIDENTS,
  SAMPLE_KPI_STATS,
  SAMPLE_MAP_MARKERS,
} from '../../lib/sampleDesignData.js';

const ROLES_LIST = ['ADMIN', 'LOCALITY_HEAD', 'GROUND_TEAM', 'CITIZEN'];
const STAT_ICONS = [AlertTriangle, Activity, Truck, CheckCircle2];

export default function SharedDesignSystemPreviewPage() {
  const [role, setRole] = useState('ADMIN');
  const [activeNav, setActiveNav] = useState('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [showSkeletons, setShowSkeletons] = useState(false);
  const [selectedIncident, setSelectedIncident] = useState(null);

  const filteredIncidents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      return SAMPLE_INCIDENTS;
    }
    return SAMPLE_INCIDENTS.filter(
      (inc) =>
        String(inc.id).includes(q) ||
        inc.localityName.toLowerCase().includes(q) ||
        inc.address.toLowerCase().includes(q) ||
        inc.category.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const pageSize = 2;
  const totalPages = Math.max(1, Math.ceil(filteredIncidents.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedIncidents = filteredIncidents.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  return (
    <DashboardLayout
      role={role}
      userName={role === 'ADMIN' ? 'Aarav Sharma' : role === 'LOCALITY_HEAD' ? 'Meera Nair' : role === 'GROUND_TEAM' ? 'Vikram Singh' : 'Ananya Verma'}
      title="Shared Dashboard Design System (Sample Preview)"
      breadcrumbs={[
        { label: 'Design System' },
        { label: role.replace(/_/g, ' ') },
      ]}
      activeItemId={activeNav}
      onSelectNavItem={(item) => setActiveNav(item.id)}
      unreadCount={3}
      searchValue={searchQuery}
      onSearchChange={(val) => {
        setSearchQuery(val);
        setPage(1);
      }}
      headerRightSlot={
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowSkeletons((prev) => !prev)}
          >
            {showSkeletons ? 'Show Data' : 'Skeletons'}
          </Button>
        </div>
      }
    >
      {/* Role Configuration Switcher (for verifying single reusable DashboardLayout + Sidebar across all 4 roles) */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#B7C8E1] bg-white p-4">
        <div className="flex items-center gap-2">
          <Droplets className="h-4 w-4 text-[#134074]" />
          <span className="text-xs font-semibold text-[#0B1C30]">
            Preview Sidebar &amp; Header Role Config (Sample Data Only):
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {ROLES_LIST.map((r) => (
            <Button
              key={r}
              variant={role === r ? 'primary' : 'outline'}
              size="sm"
              onClick={() => {
                setRole(r);
                setActiveNav('overview');
              }}
            >
              {r.replace(/_/g, ' ')}
            </Button>
          ))}
        </div>
      </div>

      {/* Stat Cards Grid */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {SAMPLE_KPI_STATS.map((stat, idx) => (
          <StatCard
            key={stat.id}
            label={stat.label}
            value={stat.value}
            trend={stat.trend}
            trendDirection={stat.trendDirection}
            subtitle={stat.subtitle}
            icon={STAT_ICONS[idx]}
            loading={showSkeletons}
          />
        ))}
      </section>

      {/* Chart + Map Grid */}
      <section className="grid gap-6 lg:grid-cols-2">
        <ChartCard
          title="Sample Weekly Pipeline Flow Rate"
          subtitle="Recharts ResponsiveContainer (LPM vs Sample Threshold)"
          badgeText="Sample Data"
          chartType="area"
          data={SAMPLE_FLOW_SERIES}
          xKey="label"
          dataKey="flow"
          secondaryDataKey="threshold"
          loading={showSkeletons}
        />

        <MapCard
          title="Sample Spatial Sensor & Incident Map"
          subtitle="Leaflet + React Leaflet (OpenStreetMap)"
          markers={SAMPLE_MAP_MARKERS}
          loading={showSkeletons}
        />
      </section>

      {/* Incident Table + Activity Feed */}
      <section className="grid gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <IncidentTable
            incidents={pagedIncidents}
            loading={showSkeletons}
            searchValue={searchQuery}
            onSearchChange={(val) => {
              setSearchQuery(val);
              setPage(1);
            }}
            page={safePage}
            totalPages={totalPages}
            totalItems={filteredIncidents.length}
            onPageChange={setPage}
            onRowClick={(inc) => setSelectedIncident(inc)}
          />
        </div>

        <ActivityFeed
          subtitle="Live operational timeline sample"
          items={SAMPLE_ACTIVITY_ITEMS}
          loading={showSkeletons}
        />
      </section>

      {/* StatusBadge + LoadingSkeleton Standalone Showcase */}
      <section className="rounded-2xl border border-[#B7C8E1] bg-white p-5">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-display text-sm font-bold text-[#0B1C30]">
            StatusBadge &amp; Skeleton Primitives
          </h3>
          <Badge variant="mint">15 Shared Components Ready</Badge>
        </div>
        <div className="flex flex-wrap gap-2">
          {['SUBMITTED', 'UNDER_REVIEW', 'ASSIGNED', 'IN_PROGRESS', 'AWAITING_VERIFICATION', 'RESOLVED', 'DISPATCHED', 'DELIVERED', 'WARNING', 'CRITICAL', 'ONLINE', 'OFFLINE'].map((st) => (
            <StatusBadge key={st} status={st} />
          ))}
        </div>
        {showSkeletons && (
          <div className="mt-4">
            <LoadingSkeleton variant="text" rows={3} />
          </div>
        )}
      </section>

      {/* Reusable Modal Demo */}
      <Modal
        isOpen={Boolean(selectedIncident)}
        onClose={() => setSelectedIncident(null)}
        title={selectedIncident ? `Sample Incident #${selectedIncident.id}` : ''}
        subtitle={selectedIncident?.localityName}
        footer={
          <Button variant="primary" size="sm" onClick={() => setSelectedIncident(null)}>
            Close Preview
          </Button>
        }
      >
        {selectedIncident && (
          <div className="space-y-2.5">
            <p>
              <strong>Category:</strong> {selectedIncident.category.replace(/_/g, ' ')}
            </p>
            <p>
              <strong>Address:</strong> {selectedIncident.address}
            </p>
            <div className="flex items-center gap-2">
              <strong>Status:</strong>
              <StatusBadge status={selectedIncident.status} />
              <StatusBadge status={selectedIncident.priority} />
            </div>
            <p className="text-xs text-[#0B1C30]/70">
              This modal uses sample data only — no backend endpoints are connected in Phase 1.
            </p>
          </div>
        )}
      </Modal>
    </DashboardLayout>
  );
}
