import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FRONTEND_ROOT = path.resolve(__dirname, '..');
const SRC_ROOT = path.join(FRONTEND_ROOT, 'src');
const PUBLIC_MEDIA = path.join(FRONTEND_ROOT, 'public', 'media');

test('Unified Login Gate removes portal-switcher nav, enforces anti-autofill safeguards, and routes by role', () => {
  const unifiedSrc = fs.readFileSync(path.join(SRC_ROOT, 'features/auth/UnifiedLoginForm.jsx'), 'utf8');
  assert.equal(unifiedSrc.includes('autoComplete="off"'), true, 'UnifiedLoginForm must disable form/email autofill');
  assert.equal(unifiedSrc.includes('autoComplete="new-password"'), true, 'UnifiedLoginForm must prevent saved password autofill');
  assert.equal(unifiedSrc.includes("removeAttribute('readOnly')"), true, 'UnifiedLoginForm must unlock readOnly safely on focus');
  for (const route of ['/citizen', '/ground-team', '/locality-head', '/admin']) {
    assert.equal(unifiedSrc.includes(route), true, `UnifiedLoginForm must map role route ${route}`);
  }

  const loginPage = fs.readFileSync(path.join(SRC_ROOT, 'app/login/page.jsx'), 'utf8');
  assert.equal(loginPage.includes('<UnifiedLoginForm'), true, '/login must render UnifiedLoginForm');

  const gates = [
    'features/citizen/CitizenAuthGate.jsx',
    'features/ground-team/GroundTeamAuthGate.jsx',
    'features/locality-head/LocalityHeadAuthGate.jsx',
    'features/admin/AdminAuthGate.jsx',
  ];

  for (const rel of gates) {
    const src = fs.readFileSync(path.join(SRC_ROOT, rel), 'utf8');
    assert.equal(src.includes('UnifiedLoginForm'), true, `${rel} must delegate to UnifiedLoginForm`);
  }

  const portalLayout = fs.readFileSync(path.join(SRC_ROOT, 'components/layout/PortalAuthLayout.jsx'), 'utf8');
  assert.equal(portalLayout.includes('key={role}'), true, 'PortalAuthLayout must reset form mount when role context changes');
  assert.equal(portalLayout.includes('Portal Switcher'), false, 'PortalAuthLayout must not render dashboard switcher navbar');
});

test('Phase B Hero Foundation: Verified licensed real water/facility media, replaceable logo, and scroll-safe GSAP animation', () => {
  for (const mediaName of ['water-splash.mp4', 'water-splash-poster.jpg', 'water-facility.jpg', 'MEDIA_ATTRIBUTION.md']) {
    const abs = path.join(PUBLIC_MEDIA, mediaName);
    assert.equal(fs.existsSync(abs), true, `Missing verified Phase B asset: public/media/${mediaName}`);
  }

  const attribution = fs.readFileSync(path.join(PUBLIC_MEDIA, 'MEDIA_ATTRIBUTION.md'), 'utf8');
  assert.equal(attribution.includes('Mixkit Stock Video Free License'), true);
  assert.equal(attribution.includes('CC BY-SA 4.0'), true);

  const requiredFiles = [
    'components/brand/AquanexLogo.jsx',
    'components/hero/AquanexHeroNavbar.jsx',
    'components/hero/RealWaterVideoBackdrop.jsx',
    'components/hero/HeroPhaseBSection.jsx',
    'components/animations/gsapConfig.js',
    'components/animations/ScrollAnimationProvider.jsx',
  ];

  for (const rel of requiredFiles) {
    const abs = path.join(SRC_ROOT, rel);
    assert.equal(fs.existsSync(abs), true, `Missing required file: ${rel}`);
    const content = fs.readFileSync(abs, 'utf8');
    assert.equal(/45E6C1|20C9C3|087E83|D9FFF2|123D46/i.test(content), false, `Forbidden legacy hex in ${rel}`);
  }

  const videoComp = fs.readFileSync(path.join(SRC_ROOT, 'components/hero/RealWaterVideoBackdrop.jsx'), 'utf8');
  assert.equal(videoComp.includes('prefersReducedMotion()'), true);
  assert.equal(videoComp.includes('pointer-events-none'), true);
  assert.equal(videoComp.includes('onError'), true);

  const heroSrc = fs.readFileSync(path.join(SRC_ROOT, 'components/hero/HeroPhaseBSection.jsx'), 'utf8');
  const navSrc = fs.readFileSync(path.join(SRC_ROOT, 'components/hero/AquanexHeroNavbar.jsx'), 'utf8');
  const bundle = [heroSrc, navSrc, fs.readFileSync(path.join(SRC_ROOT, 'app/page.jsx'), 'utf8')].join('\n');

  assert.equal(bundle.includes('SMARTER WATER.'), true);
  assert.equal(bundle.includes('INTELLIGENT INFRASTRUCTURE.'), true);
  assert.equal(bundle.includes('Every Drop Matters. Every Alert Counts.'), true);
  assert.equal(heroSrc.includes('ctx.revert()'), true);
  assert.equal(heroSrc.includes('ScrollTrigger.refresh()'), true);

  for (const href of ['/citizen', '/ground-team', '/locality-head', '/admin', '/design-system', '/voice-workspace']) {
    assert.equal(bundle.includes(href), true, `Hero/Navbar must preserve route ${href}`);
  }
});

test('Phase C Smart Water Infrastructure: Verified water flow media, industrial PBR pipeline, telemetry labels, and ScrollTrigger safety', () => {
  for (const mediaName of ['water-flow.mp4', 'water-flow-poster.jpg']) {
    const abs = path.join(PUBLIC_MEDIA, mediaName);
    assert.equal(fs.existsSync(abs), true, `Missing verified Phase C asset: public/media/${mediaName}`);
  }

  const attribution = fs.readFileSync(path.join(PUBLIC_MEDIA, 'MEDIA_ATTRIBUTION.md'), 'utf8');
  assert.equal(attribution.includes('waves-in-the-water-1164'), true);

  const phaseCFiles = [
    'components/infrastructure/IndustrialPipelineModel.jsx',
    'components/infrastructure/PhaseCSmartInfrastructure.jsx',
  ];

  for (const rel of phaseCFiles) {
    const abs = path.join(SRC_ROOT, rel);
    assert.equal(fs.existsSync(abs), true, `Missing Phase C component: ${rel}`);
    const content = fs.readFileSync(abs, 'utf8');
    assert.equal(/45E6C1|20C9C3|087E83|D9FFF2|123D46/i.test(content), false, `Forbidden legacy hex in ${rel}`);
  }

  const infraSrc = fs.readFileSync(
    path.join(SRC_ROOT, 'components/infrastructure/PhaseCSmartInfrastructure.jsx'),
    'utf8'
  );
  const modelSrc = fs.readFileSync(
    path.join(SRC_ROOT, 'components/infrastructure/IndustrialPipelineModel.jsx'),
    'utf8'
  );

  for (const metric of ['pH', 'TDS', 'Turbidity', 'Water Flow', 'Water Level', 'Sensor Status']) {
    assert.equal(infraSrc.includes(metric), true, `Phase C telemetry matrix missing ${metric}`);
  }
  assert.equal(infraSrc.includes('Illustrative Demonstration Values'), true);
  assert.equal(infraSrc.includes('prefersReducedMotion()'), true);
  assert.equal(infraSrc.includes('ctx.revert()'), true);
  assert.equal(infraSrc.includes('ScrollTrigger.refresh()'), true);
  assert.equal(infraSrc.includes('/citizen/report-issue'), true);
  assert.equal(infraSrc.includes('/ground-team'), true);
  assert.equal(modelSrc.includes('materials.flangeSteel'), true);
  assert.equal(modelSrc.includes('valveWheelRef'), true);
  assert.equal(modelSrc.includes('leakSeepage'), true);
});
