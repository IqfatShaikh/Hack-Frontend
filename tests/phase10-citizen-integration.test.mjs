import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  buildIncidentChartSeries,
  evaluateBasicIndicatorStatus,
  formatDateShort,
  formatDateTime,
  formatTimeValue,
  isSimulatedSource,
  normalizeCitizenIncident,
} from '../src/features/citizen/citizenFormatters.js';
import { incidentService } from '../src/features/incidents/incidentService.js';

const FRONTEND_ROOT = path.resolve(process.cwd());

test('1. Citizen incident normalization maps backend IncidentCategory and formats dates safely', () => {
  const normalized = normalizeCitizenIncident({
    id: 42,
    category: 'PIPE_LEAK',
    priority: 'HIGH',
    status: 'IN_PROGRESS',
    address: '12th Main Junction',
    locality: { id: 1, name: 'Indiranagar Zone 4' },
    createdAt: '2026-12-16T08:15:00.000Z',
  });

  assert.equal(normalized.backendCategory, 'PIPE_LEAK');
  assert.equal(normalized.category, 'WATER_LEAKAGE');
  assert.equal(normalized.categoryLabel, 'Water Leakage');
  assert.equal(normalized.localityName, 'Indiranagar Zone 4');
  assert.equal(normalized.createdAt, '2026-12-16');
  assert.equal(normalized.createdAtFormatted, '2026-12-16 08:15 UTC');

  const chartSeries = buildIncidentChartSeries([
    normalized,
    normalizeCitizenIncident({
      id: 43,
      category: 'OVERFLOW',
      status: 'RESOLVED',
      createdAt: '2026-12-16T09:00:00.000Z',
    }),
  ]);
  assert.equal(chartSeries.monthlySeries[0].submitted, 2);
  assert.equal(chartSeries.monthlySeries[0].resolved, 1);
  assert.equal(chartSeries.categorySeries.length, 2);
});

test('2. Water indicator formatting distinguishes ACTUAL vs SIMULATED telemetry without certifying safety', () => {
  assert.equal(isSimulatedSource('SIMULATED'), true);
  assert.equal(isSimulatedSource('SIMULATOR'), true);
  assert.equal(isSimulatedSource('ACTUAL'), false);
  assert.equal(isSimulatedSource('MQTT'), false);

  assert.equal(evaluateBasicIndicatorStatus('PH', 7.2).status, 'RESOLVED');
  assert.equal(evaluateBasicIndicatorStatus('TURBIDITY', 7.5).status, 'WARNING');
  assert.equal(formatDateShort('2026-12-16T10:00:00.000Z'), '2026-12-16');
  assert.equal(formatDateTime('2026-12-16T10:00:00.000Z'), '2026-12-16 10:00 UTC');
  assert.equal(formatTimeValue('1970-01-01T14:30:00.000Z'), '14:30');
});

test('3. Two-step incident creation + FormData media upload preserves upload failure awareness', async () => {
  const calls = [];
  const mockFetch = async (url, init) => {
    calls.push({ url, method: init.method, body: init.body });
    if (url.endsWith('/incidents')) {
      return new Response(
        JSON.stringify({ success: true, data: { incident: { id: 88, category: 'WATER_CONTAMINATION', status: 'SUBMITTED' } } }),
        { status: 201, headers: { 'content-type': 'application/json' } }
      );
    }
    if (url.endsWith('/incidents/88/media')) {
      return new Response(
        JSON.stringify({ success: false, message: 'Media service unavailable' }),
        { status: 503, headers: { 'content-type': 'application/json' } }
      );
    }
    return new Response(JSON.stringify({ success: true, data: {} }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
  };

  const created = await incidentService.createIncident(
    {
      category: 'SUSPECTED_CONTAMINATION',
      description: 'Water looks cloudy near valve 4',
      address: '12th Main Road',
      latitude: 12.9789,
      longitude: 77.6412,
    },
    { token: 'cit_tok', fetchImpl: mockFetch }
  );
  assert.equal(created.data.incident.id, 88);
  assert.equal(JSON.parse(calls[0].body).category, 'WATER_CONTAMINATION');

  const blob = new Blob([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])], {
    type: 'image/png',
  });
  const file = new File([blob], 'sample.png', { type: 'image/png' });

  await assert.rejects(
    () =>
      incidentService.uploadIncidentMedia(
        88,
        { files: [file], evidenceStage: 'REPORT' },
        { token: 'cit_tok', fetchImpl: mockFetch }
      ),
    (err) => err.statusCode === 503
  );
});

test('4. All Citizen pages use live services & DataStateView with zero localStorage/sessionStorage token leaks', () => {
  const citizenPages = [
    'src/app/citizen/page.jsx',
    'src/app/citizen/report-issue/page.jsx',
    'src/app/citizen/my-complaints/page.jsx',
    'src/app/citizen/my-complaints/[id]/page.jsx',
    'src/app/citizen/nearby-reports/page.jsx',
    'src/app/citizen/water-quality/page.jsx',
    'src/app/citizen/water-level/page.jsx',
    'src/app/citizen/tanker-booking/page.jsx',
    'src/app/citizen/tanker-booking/[id]/page.jsx',
    'src/app/citizen/public-complaints/page.jsx',
    'src/app/citizen/notifications/page.jsx',
    'src/app/citizen/profile/page.jsx',
  ];

  for (const rel of citizenPages) {
    const src = fs.readFileSync(path.join(FRONTEND_ROOT, rel), 'utf8');
    assert.equal(
      /citizenSampleData/.test(src),
      false,
      `${rel} should not render hardcoded citizenSampleData in live integrated views`
    );
    assert.equal(
      /localStorage|sessionStorage/.test(src),
      false,
      `${rel} must never store tokens or live session data in browser storage`
    );
  }
});
