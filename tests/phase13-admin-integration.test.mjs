import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  ADMIN_AI_REVIEW_STATUSES,
  ADMIN_INCIDENT_PRIORITIES,
  buildOfficerWorkloadList,
  normalizeAdminAiAnalysis,
  normalizeAdminLocality,
  normalizeAdminSensor,
  normalizeAdminUser,
} from '../src/features/admin/adminFormatters.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FRONTEND_ROOT = path.resolve(__dirname, '..');

function collectPageFiles(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectPageFiles(full));
    } else if (entry.name.endsWith('.jsx') || entry.name.endsWith('.js')) {
      results.push(full);
    }
  }
  return results;
}

test('Phase 13 Admin Integration: adminFormatters normalize users, localities, sensors, and AI analyses safely', () => {
  const user = normalizeAdminUser({
    id: 42,
    name: 'Asha Rao',
    email: 'asha@aquanex.io',
    role: 'LOCALITY_HEAD',
    isActive: true,
    passwordHash: 'SECRET_MUST_NOT_PASS',
    headedLocalities: [{ id: 7, name: 'Koramangala' }],
  });

  assert.equal(user.userCode, 'USR-42');
  assert.equal(user.localityName, 'Koramangala');
  assert.equal(user.statusLabel, 'ACTIVE');
  assert.equal('passwordHash' in user, false);

  const loc = normalizeAdminLocality({
    id: 7,
    name: 'Koramangala',
    localityHeadId: 42,
    localityHead: { name: 'Asha Rao', email: 'asha@aquanex.io' },
    _count: { users: 12, incidents: 5, sensorDevices: 2, tankerResources: 3 },
  });
  assert.equal(loc.localityCode, 'LOC-7');
  assert.equal(loc.headName, 'Asha Rao');
  assert.equal(loc.incidentsCount, 5);

  const sensor = normalizeAdminSensor({
    id: 9,
    assetId: 'AQX-SENS-KRM-002',
    deviceName: 'KRM Reservoir Probe',
    localityId: 7,
    deviceStatus: 'ACTIVE',
    isActive: true,
  });
  assert.equal(sensor.sensorCode, 'AQX-SENS-KRM-002');
  assert.equal(sensor.healthState, 'ONLINE');

  const analysis = normalizeAdminAiAnalysis({
    id: 15,
    incidentId: 3,
    riskLevel: 'HIGH',
    reviewStatus: 'PENDING',
    suggestedPriority: 'CRITICAL',
    confidenceScore: 0.87,
  });
  assert.equal(analysis.analysisCode, 'AI-15');
  assert.equal(analysis.recommendedPriority, 'CRITICAL');
  assert.equal(analysis.confidencePercent, 87);

  assert.deepEqual(ADMIN_INCIDENT_PRIORITIES, ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']);
  assert.deepEqual(ADMIN_AI_REVIEW_STATUSES, ['PENDING', 'ACCEPTED', 'REJECTED']);

  const workload = buildOfficerWorkloadList(
    [{ id: 88, name: 'Rohan', role: 'GROUND_TEAM', isActive: true }],
    [{ id: 1, groundTeamId: 88, taskStatus: 'ON_SITE', incidentId: 10 }]
  );
  assert.equal(workload[0].employeeCode, 'GT-88');
  assert.equal(workload[0].activeCount, 1);
});

test('Phase 13 Admin Integration: All 24 Admin pages avoid sample data and insecure browser token storage', () => {
  const adminAppDir = path.join(FRONTEND_ROOT, 'src', 'app', '(dashboards)', 'admin');
  const pageFiles = collectPageFiles(adminAppDir);
  assert.equal(pageFiles.length >= 24, true, `Expected at least 24 admin route files, found ${pageFiles.length}`);

  for (const file of pageFiles) {
    const src = fs.readFileSync(file, 'utf8');
    assert.equal(
      src.includes('adminSampleData'),
      false,
      `${path.relative(FRONTEND_ROOT, file)} must not import adminSampleData`
    );
    assert.equal(
      src.includes('localStorage') || src.includes('sessionStorage'),
      false,
      `${path.relative(FRONTEND_ROOT, file)} must not touch localStorage or sessionStorage`
    );
  }
});

test('Phase 13 Admin Integration: AdminAuthContext enforces ADMIN role and AdminShell mounts AquanexVoiceAssistant', () => {
  const authCtx = fs.readFileSync(
    path.join(FRONTEND_ROOT, 'src', 'features', 'admin', 'AdminAuthContext.jsx'),
    'utf8'
  );
  assert.equal(authCtx.includes("role === 'ADMIN'"), true);
  assert.equal(authCtx.includes("role !== 'ADMIN'"), true);
  assert.equal(authCtx.includes('localStorage') || authCtx.includes('sessionStorage'), false);

  const shellSrc = fs.readFileSync(
    path.join(FRONTEND_ROOT, 'src', 'features', 'admin', 'AdminShell.jsx'),
    'utf8'
  );
  assert.equal(shellSrc.includes('AquanexVoiceAssistant'), true);
  assert.equal(shellSrc.includes('AdminAuthGate'), true);
});
