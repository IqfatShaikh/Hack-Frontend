import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  buildLocalityCategoryChart,
  buildLocalityStatusChart,
  buildOfficerWorkloadList,
  buildTimeSeriesChartRows,
  classifySensorAlertSeverity,
  normalizeLocalityAssignment,
  normalizeLocalityBooking,
  normalizeLocalityIncident,
} from '../src/features/locality-head/localityHeadFormatters.js';

const FRONTEND_ROOT = path.resolve(process.cwd());

test('1. Locality Head formatters normalize incidents, workload, bookings, and analytics charts', () => {
  const incident = normalizeLocalityIncident({
    id: 77,
    category: 'PIPE_LEAK',
    priority: 'CRITICAL',
    status: 'AWAITING_VERIFICATION',
    description: 'Feeder pipe cracked',
    address: '80ft Road',
    createdAt: '2026-12-16T08:00:00.000Z',
    updatedAt: '2026-12-16T09:00:00.000Z',
    locality: { id: 1, name: 'Indiranagar Zone 4' },
    reporter: { name: 'Ravi', phone: '+919999999999' },
    assignments: [{ id: 5, groundTeamId: 4, taskStatus: 'ON_SITE', groundTeam: { id: 4, name: 'Vikram' } }],
  });
  assert.equal(incident.incidentCode, 'INC-77');
  assert.equal(incident.categoryLabel, 'Water Leakage');
  assert.equal(incident.assignedOfficerId, 4);
  assert.equal(incident.assignedOfficerName, 'Vikram');

  const assignment = normalizeLocalityAssignment({
    id: 5,
    incidentId: 77,
    groundTeamId: 4,
    taskStatus: 'COMPLETED',
    assignedAt: '2026-12-16T08:15:00.000Z',
    completedAt: '2026-12-16T09:15:00.000Z',
    groundTeam: { id: 4, name: 'Vikram' },
    incident: { id: 77, category: 'DAMAGED_PIPELINE', priority: 'HIGH', status: 'AWAITING_VERIFICATION' },
  });
  assert.equal(assignment.assignmentCode, 'ASG-5');
  assert.equal(assignment.incidentCode, 'INC-77');

  const officers = buildOfficerWorkloadList(
    [{ id: 4, name: 'Vikram', role: 'GROUND_TEAM', isActive: true }],
    [
      { id: 5, groundTeamId: 4, taskStatus: 'ON_SITE', incident: { status: 'IN_PROGRESS' } },
      { id: 6, groundTeamId: 4, taskStatus: 'COMPLETED', incident: { status: 'AWAITING_VERIFICATION' } },
    ]
  );
  assert.equal(officers.length, 1);
  assert.equal(officers[0].activeCount, 1);
  assert.equal(officers[0].completedCount, 1);
  assert.equal(officers[0].pendingVerificationCount, 1);

  const booking = normalizeLocalityBooking({
    id: 21,
    quantity: 5000,
    status: 'APPROVED',
    deliveryAddress: '12th Main',
    requestedDate: '2026-12-16T00:00:00.000Z',
    requestedTime: '1970-01-01T14:00:00.000Z',
    allocatedTanker: { id: 1, tankerName: 'AQX-TANKER-01', tankerType: 'POTABLE' },
  });
  assert.equal(booking.bookingCode, 'TBK-21');
  assert.equal(booking.assignedTanker, 'AQX-TANKER-01');

  const chartRows = buildTimeSeriesChartRows(
    { labels: ['2026-12-15', '2026-12-16'], datasets: [{ data: [2, 5] }] },
    { labels: ['2026-12-16'], datasets: [{ data: [3] }] }
  );
  assert.deepEqual(chartRows, [
    { label: '2026-12-15', reported: 2, resolved: 0 },
    { label: '2026-12-16', reported: 5, resolved: 3 },
  ]);

  assert.equal(buildLocalityStatusChart({ SUBMITTED: 2, RESOLVED: 0 }).length, 1);
  assert.equal(buildLocalityCategoryChart({ PIPE_LEAK: 3 })[0].category, 'Water Leakage');
  assert.equal(classifySensorAlertSeverity({ id: 9, healthState: 'ONLINE' }, [{ sensorId: 9, severity: 'CRITICAL' }]), 'CRITICAL');
});

test('2. All 13 Locality Head pages use live services & DataStateView with strict isolation checks', () => {
  const pages = [
    'src/app/(dashboards)/locality-head/page.jsx',
    'src/app/(dashboards)/locality-head/incidents/page.jsx',
    'src/app/(dashboards)/locality-head/incidents/[id]/page.jsx',
    'src/app/(dashboards)/locality-head/assignments/page.jsx',
    'src/app/(dashboards)/locality-head/ground-team/page.jsx',
    'src/app/(dashboards)/locality-head/ground-team/[id]/page.jsx',
    'src/app/(dashboards)/locality-head/tankers/page.jsx',
    'src/app/(dashboards)/locality-head/tankers/[id]/page.jsx',
    'src/app/(dashboards)/locality-head/sensors/page.jsx',
    'src/app/(dashboards)/locality-head/sensors/[id]/page.jsx',
    'src/app/(dashboards)/locality-head/monitoring/page.jsx',
    'src/app/(dashboards)/locality-head/notifications/page.jsx',
    'src/app/(dashboards)/locality-head/profile/page.jsx',
  ];

  for (const rel of pages) {
    const src = fs.readFileSync(path.join(FRONTEND_ROOT, rel), 'utf8');
    assert.equal(
      /localityHeadSampleData/.test(src),
      false,
      `${rel} must not render localityHeadSampleData in live integrated views`
    );
    assert.equal(
      /localStorage|sessionStorage/.test(src),
      false,
      `${rel} must never store tokens or session data in browser storage`
    );
    assert.equal(
      /DataStateView/.test(src),
      true,
      `${rel} should use DataStateView for loading/error/empty handling`
    );
  }

  for (const sensorRel of [
    'src/app/(dashboards)/locality-head/sensors/page.jsx',
    'src/app/(dashboards)/locality-head/sensors/[id]/page.jsx',
    'src/app/(dashboards)/locality-head/monitoring/page.jsx',
  ]) {
    const src = fs.readFileSync(path.join(FRONTEND_ROOT, sensorRel), 'utf8');
    assert.equal(
      /tankCapacityLiters/.test(src),
      false,
      `${sensorRel} must not expose restricted tankCapacityLiters`
    );
  }

  const authSrc = fs.readFileSync(
    path.join(FRONTEND_ROOT, 'src/features/locality-head/LocalityHeadAuthContext.jsx'),
    'utf8'
  );
  assert.equal(/role !== 'LOCALITY_HEAD'/.test(authSrc), true);
  assert.equal(/localStorage|sessionStorage/.test(authSrc), false);
});
