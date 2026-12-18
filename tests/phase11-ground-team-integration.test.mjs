import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  ASSIGNMENT_STATUS_TRANSITIONS,
  buildStructuredInspectionNotes,
  getAllowedAssignmentTargets,
  getAssignmentActionButtons,
  isActiveTaskStatus,
  normalizeAssignmentRecord,
  normalizeGroundTeamIncident,
} from '../src/features/ground-team/groundTeamFormatters.js';
import { assignmentService } from '../src/features/assignments/assignmentService.js';
import { incidentService } from '../src/features/incidents/incidentService.js';

const FRONTEND_ROOT = path.resolve(process.cwd());

test('1. Ground Team formatters normalize backend assignments & enforce workflow transitions', () => {
  const normalized = normalizeAssignmentRecord({
    id: 15,
    incidentId: 91,
    groundTeamId: 4,
    taskStatus: 'ASSIGNED',
    assignedAt: '2026-12-16T08:00:00.000Z',
    assignedByUser: { id: 2, name: 'Ananya Sharma', role: 'LOCALITY_HEAD' },
    incident: {
      id: 91,
      category: 'PIPE_LEAK',
      priority: 'URGENT',
      status: 'ASSIGNED',
      description: 'Main feeder split near gate',
      address: '100 Feet Road, Zone 4',
      latitude: 12.9789,
      longitude: 77.6412,
      locality: { id: 1, name: 'Indiranagar Zone 4' },
    },
  });

  assert.equal(normalized.taskCode, 'TSK-15');
  assert.equal(normalized.incidentCode, 'INC-91');
  assert.equal(normalized.category, 'WATER_LEAKAGE');
  assert.equal(normalized.categoryLabel, 'Water Leakage');
  assert.equal(normalized.localityName, 'Indiranagar Zone 4');
  assert.equal(isActiveTaskStatus('ASSIGNED'), true);
  assert.equal(isActiveTaskStatus('COMPLETED'), false);

  assert.deepEqual(ASSIGNMENT_STATUS_TRANSITIONS.ASSIGNED, [
    'ACCEPTED',
    'EN_ROUTE',
    'ON_SITE',
  ]);
  assert.deepEqual(getAllowedAssignmentTargets('ON_SITE'), ['COMPLETED']);
  assert.deepEqual(getAllowedAssignmentTargets('COMPLETED'), []);

  // Verification rejected recovery: assignment COMPLETED but incident moved back to IN_PROGRESS
  const recoveryActions = getAssignmentActionButtons('COMPLETED', 'IN_PROGRESS');
  assert.equal(recoveryActions.length, 1);
  assert.equal(recoveryActions[0].targetType, 'incident');
  assert.equal(recoveryActions[0].status, 'AWAITING_VERIFICATION');

  const normalizedIncident = normalizeGroundTeamIncident(
    {
      id: 91,
      category: 'OVERFLOW',
      priority: 'HIGH',
      status: 'IN_PROGRESS',
      address: '80 Feet Road',
      createdAt: '2026-12-16T08:00:00.000Z',
      updatedAt: '2026-12-16T09:00:00.000Z',
      assignments: [{ id: 15, groundTeamId: 4, taskStatus: 'ON_SITE', assignedAt: '2026-12-16T08:05:00.000Z' }],
    },
    4
  );
  assert.equal(normalizedIncident.incidentCode, 'INC-91');
  assert.equal(normalizedIncident.latestAssignment.id, 15);
  assert.equal(normalizedIncident.taskStatus, 'ON_SITE');
});

test('2. Two-step inspection submission + FormData repair evidence preserves failure retry awareness', async () => {
  const calls = [];
  const mockFetch = async (url, init) => {
    calls.push({ url, method: init.method, body: init.body });
    if (url.endsWith('/assignments/15/inspection')) {
      return new Response(
        JSON.stringify({
          success: true,
          data: { assignment: { id: 15, taskStatus: 'COMPLETED', inspectedAt: '2026-12-16T10:00:00.000Z' } },
        }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      );
    }
    if (url.endsWith('/incidents/91/media')) {
      return new Response(
        JSON.stringify({ success: false, message: 'Temporary storage error' }),
        { status: 503, headers: { 'content-type': 'application/json' } }
      );
    }
    return new Response(JSON.stringify({ success: true, data: {} }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
  };

  const notes = buildStructuredInspectionNotes({
    checklist: [{ label: 'Safety cones', checked: true }],
    pipelineCondition: 'CRACKED JOINT',
    leakageObservation: 'Flange gasket weeping',
    flowObservation: 'HIGH SEEPAGE',
    repairRequired: 'COMPLETED ON SITE',
    inspectionNotes: 'Fitted 150mm stainless repair clamp and tested line.',
  });
  assert.ok(notes.length >= 20 && notes.length <= 1950);

  const inspectionRes = await assignmentService.submitAssignmentInspection(
    15,
    {
      inspectionNotes: notes,
      repairSummary: 'Installed 150mm SS clamp and pressure tested',
      markCompleted: true,
    },
    { token: 'gt_tok', fetchImpl: mockFetch }
  );
  assert.equal(inspectionRes.data.assignment.taskStatus, 'COMPLETED');
  assert.equal(JSON.parse(calls[0].body).markCompleted, true);

  const blob = new Blob([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])], {
    type: 'image/png',
  });
  const file = new File([blob], 'repair.png', { type: 'image/png' });

  await assert.rejects(
    () =>
      incidentService.uploadIncidentMedia(
        91,
        { files: [file], evidenceStage: 'REPAIR' },
        { token: 'gt_tok', fetchImpl: mockFetch }
      ),
    (err) => err.statusCode === 503
  );
});

test('3. All 8 Ground Team pages use live services without sample data or browser-storage tokens', () => {
  const groundTeamPages = [
    'src/app/ground-team/page.jsx',
    'src/app/ground-team/my-tasks/page.jsx',
    'src/app/ground-team/incidents/page.jsx',
    'src/app/ground-team/incidents/[id]/page.jsx',
    'src/app/ground-team/inspection/page.jsx',
    'src/app/ground-team/repair-history/page.jsx',
    'src/app/ground-team/notifications/page.jsx',
    'src/app/ground-team/profile/page.jsx',
  ];

  for (const rel of groundTeamPages) {
    const src = fs.readFileSync(path.join(FRONTEND_ROOT, rel), 'utf8');
    assert.equal(
      /groundTeamSampleData/.test(src),
      false,
      `${rel} should not render hardcoded groundTeamSampleData in live integrated views`
    );
    assert.equal(
      /localStorage|sessionStorage/.test(src),
      false,
      `${rel} must never store tokens or session data in browser storage`
    );
    assert.equal(
      /DataStateView/.test(src),
      true,
      `${rel} should render unified DataStateView for loading/error/empty handling`
    );
  }

  const authSrc = fs.readFileSync(
    path.join(FRONTEND_ROOT, 'src/features/ground-team/GroundTeamAuthContext.jsx'),
    'utf8'
  );
  assert.equal(/role !== 'GROUND_TEAM'/.test(authSrc), true);
  assert.equal(/localStorage|sessionStorage/.test(authSrc), false);
});
