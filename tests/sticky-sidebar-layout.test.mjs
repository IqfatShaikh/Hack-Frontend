import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FRONTEND_ROOT = path.resolve(__dirname, '..');

test('Global Sticky Sidebar: Sidebar enforces fixed viewport positioning and independent nav scrolling', () => {
  const sidebar = fs.readFileSync(
    path.join(FRONTEND_ROOT, 'src', 'components', 'layout', 'Sidebar.jsx'),
    'utf8'
  );
  assert.equal(sidebar.includes('lg:fixed'), true);
  assert.equal(sidebar.includes('lg:inset-y-0'), true);
  assert.equal(sidebar.includes('lg:left-0'), true);
  assert.equal(sidebar.includes('lg:h-dvh'), true);
  assert.equal(sidebar.includes('lg:z-40'), true);
  assert.equal(sidebar.includes('min-h-0 flex-1'), true);
  assert.equal(sidebar.includes('overflow-y-auto'), true);
  assert.equal(sidebar.includes('shrink-0'), true);
  assert.equal(sidebar.includes('lg:w-20'), true);
  assert.equal(sidebar.includes('lg:w-64'), true);
});

test('Global Sticky Sidebar: DashboardLayout offsets main column and isolates stacking context across all 4 roles', () => {
  const layout = fs.readFileSync(
    path.join(FRONTEND_ROOT, 'src', 'components', 'layout', 'DashboardLayout.jsx'),
    'utf8'
  );
  assert.equal(layout.includes('lg:ml-64'), true);
  assert.equal(layout.includes('lg:ml-20'), true);
  assert.equal(layout.includes('min-w-0'), true);
  assert.equal(layout.includes('overflow-x-clip'), true);
  assert.equal(layout.includes('relative z-0'), true);

  for (const shellRel of [
    'src/features/citizen/CitizenShell.jsx',
    'src/features/ground-team/GroundTeamShell.jsx',
    'src/features/locality-head/LocalityHeadShell.jsx',
    'src/features/admin/AdminShell.jsx',
  ]) {
    const shell = fs.readFileSync(path.join(FRONTEND_ROOT, shellRel), 'utf8');
    assert.equal(shell.includes('<DashboardLayout'), true, `${shellRel} must use shared DashboardLayout`);
  }
});

test('Global Sticky Sidebar: MobileNavigation preserves responsive drawer and locks background scroll when open', () => {
  const mobileNav = fs.readFileSync(
    path.join(FRONTEND_ROOT, 'src', 'components', 'layout', 'MobileNavigation.jsx'),
    'utf8'
  );
  assert.equal(mobileNav.includes("document.body.style.overflow = 'hidden'"), true);
  assert.equal(mobileNav.includes('fixed inset-0 z-50 lg:hidden'), true);
  assert.equal(mobileNav.includes('min-h-0 flex-1'), true);
});
