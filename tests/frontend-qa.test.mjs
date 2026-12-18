import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { ROLE_NAVIGATION, getNavigationForRole } from '../src/lib/navigationConfig.js';
import {
  NEARBY_REPORTS_SAMPLE,
  OFFICIAL_AUTHORITIES_CONFIG,
  SIMULATED_WATER_QUALITY_METRICS,
} from '../src/features/citizen/citizenSampleData.js';
import {
  GROUND_TEAM_ASSIGNED_TASKS,
  GROUND_TEAM_PROFILE_SAMPLE,
} from '../src/features/ground-team/groundTeamSampleData.js';
import {
  LH_OFFICERS_SAMPLE,
  LH_SENSORS_SAMPLE,
} from '../src/features/locality-head/localityHeadSampleData.js';
import {
  ADMIN_AI_ANALYSES_SAMPLE,
  ADMIN_USERS_SAMPLE,
} from '../src/features/admin/adminSampleData.js';
import { getCapabilitiesForRole } from '../src/features/voice-assistant/voiceCapabilities.js';
import { generateDemoAssistantReply } from '../src/features/voice-assistant/voiceDemoResponses.js';
import { buildDemoConfirmationOutcome } from '../src/features/voice-assistant/voiceActionRegistry.js';
import {
  VOICE_INTEGRATION_CONTRACTS,
  VOICE_STATES,
} from '../src/features/voice-assistant/voiceSessionManager.js';

const FRONTEND_ROOT = path.resolve(process.cwd());
const SRC_ROOT = path.join(FRONTEND_ROOT, 'src');

function walkFiles(dir) {
  let out = [];
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) out = out.concat(walkFiles(p));
    else if (/\.(js|jsx)$/.test(ent.name)) out.push(p);
  }
  return out;
}

const ALL_SOURCE_FILES = walkFiles(SRC_ROOT);
const ALL_PAGE_ROUTES = new Set(
  ALL_SOURCE_FILES.filter((f) => f.endsWith('page.jsx')).map((f) => {
    let r =
      '/' +
      path.relative(path.join(SRC_ROOT, 'app'), path.dirname(f)).replace(/\\/g, '/');
    r = r.replace(/\/\([^)]+\)/g, '').replace(/\/+/g, '/');
    return r === '/.' ? '/' : r;
  })
);

test('1. Role navigation configs point only to existing App Router pages and maintain role isolation', () => {
  const expectedRoles = ['CITIZEN', 'GROUND_TEAM', 'LOCALITY_HEAD', 'ADMIN'];
  for (const role of expectedRoles) {
    const items = getNavigationForRole(role);
    assert.ok(items.length >= 7, `${role} should have at least 7 nav items`);
    for (const item of items) {
      const baseHref = item.href.split('#')[0].split('?')[0];
      assert.ok(
        ALL_PAGE_ROUTES.has(baseHref),
        `Broken sidebar href for ${role}: ${item.href}`
      );
    }
  }
  assert.ok(ROLE_NAVIGATION.CITIZEN.every((i) => i.href.startsWith('/citizen')));
  assert.ok(ROLE_NAVIGATION.GROUND_TEAM.every((i) => i.href.startsWith('/ground-team')));
  assert.ok(ROLE_NAVIGATION.LOCALITY_HEAD.every((i) => i.href.startsWith('/locality-head')));
  assert.ok(ROLE_NAVIGATION.ADMIN.every((i) => i.href.startsWith('/admin')));
});

test('2. Every dashboard shell mounts exactly one AquanexVoiceAssistant without duplicates', () => {
  const shells = [
    'src/features/citizen/CitizenShell.jsx',
    'src/features/ground-team/GroundTeamShell.jsx',
    'src/features/locality-head/LocalityHeadShell.jsx',
    'src/features/admin/AdminShell.jsx',
  ];
  for (const rel of shells) {
    const content = fs.readFileSync(path.join(FRONTEND_ROOT, rel), 'utf8');
    const matches = content.match(/<AquanexVoiceAssistant\b/g) || [];
    assert.equal(matches.length, 1, `${rel} must render AquanexVoiceAssistant once`);

    // Unauthenticated visitors and session restoration must render inside PortalAuthLayout BEFORE DashboardLayout
    const authGateIdx = content.indexOf('<PortalAuthLayout');
    const dashIdx = content.indexOf('<DashboardLayout');
    assert.notEqual(authGateIdx, -1, `${rel} must render PortalAuthLayout for unauthenticated login`);
    assert.equal(
      authGateIdx < dashIdx,
      true,
      `${rel} must isolate login screen outside DashboardLayout sidebar`
    );
  }
  const wsContent = fs.readFileSync(
    path.join(FRONTEND_ROOT, 'src/app/voice-workspace/page.jsx'),
    'utf8'
  );
  assert.equal(
    (wsContent.match(/<AquanexVoiceAssistant\b/g) || []).length,
    0,
    'voice-workspace uses inline workspace UI instead of a duplicate floating widget'
  );
});

test('3. MapCard enforces client-only Leaflet loading via next/dynamic ssr:false', () => {
  const mapCard = fs.readFileSync(
    path.join(FRONTEND_ROOT, 'src/components/maps/MapCard.jsx'),
    'utf8'
  );
  assert.match(mapCard, /dynamic\(\s*\(\)\s*=>\s*import\(['"]\.\/LeafletMapView\.jsx['"]\)/);
  assert.match(mapCard, /ssr:\s*false/);
});

test('4. Security & Privacy: Zero exposed passwords, API keys, unsafe HTML, or alert() calls', () => {
  for (const user of ADMIN_USERS_SAMPLE) {
    assert.equal('password' in user, false);
    assert.equal('passwordHash' in user, false);
    assert.equal('token' in user, false);
  }
  for (const rep of NEARBY_REPORTS_SAMPLE) {
    assert.equal('reporterEmail' in rep, false);
    assert.equal('reporterPhone' in rep, false);
  }
  for (const file of ALL_SOURCE_FILES) {
    const content = fs.readFileSync(file, 'utf8');
    assert.equal(/dangerouslySetInnerHTML/.test(content), false, `Unsafe HTML in ${file}`);
    assert.equal(/\balert\(/.test(content), false, `Native alert() found in ${file}`);
    assert.equal(/OPENAI_API_KEY\s*=|GEMINI_API_KEY\s*=/.test(content), false, `Secret literal in ${file}`);
  }
});

test('5. Citizen & Public Complaints disclaimers and Ground Team assignment scope integrity', () => {
  for (const auth of OFFICIAL_AUTHORITIES_CONFIG) {
    assert.equal(auth.automatedSubmissionSupported, false);
  }
  assert.equal(SIMULATED_WATER_QUALITY_METRICS.length, 6);
  for (const task of GROUND_TEAM_ASSIGNED_TASKS) {
    assert.equal(
      task.assignmentDetails.teamLead,
      GROUND_TEAM_PROFILE_SAMPLE.name,
      'Ground Team UI should only expose assigned tasks for the officer'
    );
  }
});

test('6. Locality Head sensors & Admin AI risk classification bands match requirements', () => {
  assert.ok(LH_SENSORS_SAMPLE.length >= 6);
  assert.ok(LH_OFFICERS_SAMPLE.some((o) => o.isOverloaded === true));
  for (const ai of ADMIN_AI_ANALYSES_SAMPLE) {
    if (ai.riskScore >= 80) assert.equal(ai.riskLevel, 'CRITICAL');
    else if (ai.riskScore >= 60) assert.equal(ai.riskLevel, 'HIGH');
    else if (ai.riskScore >= 30) assert.equal(ai.riskLevel, 'MEDIUM');
    else assert.equal(ai.riskLevel, 'LOW');
  }
});

test('7. AI Voice Assistant covers all 4 roles, 6 visualizer states, confirmation gates & service separation', () => {
  assert.deepEqual(Object.keys(VOICE_STATES), [
    'IDLE',
    'LISTENING',
    'PROCESSING',
    'SPEAKING',
    'ERROR',
    'DISCONNECTED',
  ]);
  assert.equal(VOICE_INTEGRATION_CONTRACTS.openaiRealtime.connectedInThisPhase, false);
  assert.equal(VOICE_INTEGRATION_CONTRACTS.geminiAnalysis.connectedInThisPhase, false);

  for (const role of ['CITIZEN', 'GROUND_TEAM', 'LOCALITY_HEAD', 'ADMIN']) {
    assert.ok(getCapabilitiesForRole(role).length >= 6);
  }

  const citizenConfirm = generateDemoAssistantReply('CITIZEN', 'Near Indiranagar Main Road.');
  assert.equal(citizenConfirm.confirmation?.actionType, 'SUBMIT_LEAKAGE_REPORT');

  const gtConfirm = generateDemoAssistantReply('GROUND_TEAM', 'Start the leakage repair.');
  assert.equal(gtConfirm.confirmation?.actionType, 'START_GROUND_WORK');

  const lhAssign = generateDemoAssistantReply('LOCALITY_HEAD', 'Assign an available officer.');
  assert.equal(lhAssign.confirmation?.actionType, 'ASSIGN_GROUND_TEAM');
  assert.ok(lhAssign.confirmation.officers.length >= 2);
  const outcome = buildDemoConfirmationOutcome(lhAssign.confirmation, lhAssign.confirmation.officers[0]);
  assert.match(outcome, /Ananya Rao/);

  const admReview = generateDemoAssistantReply('ADMIN', 'Review AI risk analysis.');
  assert.equal(admReview.confirmation?.actionType, 'APPROVE_AI_RECOMMENDATION');
});

test('8. Unified Stitch Design System tokens applied across src/ with zero legacy mixed hexes', () => {
  assert.equal(fs.existsSync(path.join(FRONTEND_ROOT, 'DESIGN.md')), true);
  const tokensCss = fs.readFileSync(path.join(SRC_ROOT, 'styles/tokens.css'), 'utf8');
  assert.match(tokensCss, /#0B2545/);
  assert.match(tokensCss, /#134074/);
  assert.match(tokensCss, /#5B9BD5/);
  assert.match(tokensCss, /#F4F8FC/);
  assert.match(tokensCss, /#B7C8E1/);

  for (const file of ALL_SOURCE_FILES) {
    const content = fs.readFileSync(file, 'utf8');
    assert.equal(
      /45E6C1|20C9C3|087E83|D9FFF2|123D46/i.test(content),
      false,
      `Legacy un-migrated palette hex found in ${file}`
    );
  }
});
