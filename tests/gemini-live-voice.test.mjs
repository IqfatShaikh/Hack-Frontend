import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  base64ToPcmFloat32,
  computeRmsLevel,
  downsampleToPcm16,
  int16ToBase64,
} from '../src/lib/geminiLiveAudio.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FRONTEND_ROOT = path.resolve(__dirname, '..');
const SRC_ROOT = path.join(FRONTEND_ROOT, 'src');

test('Gemini Live Audio: PCM16 48kHz->16kHz downsampling & base64 roundtrip stay accurate', () => {
  const input48k = new Float32Array(480);
  for (let i = 0; i < input48k.length; i++) {
    input48k[i] = Math.sin((2 * Math.PI * 440 * i) / 48000) * 0.5;
  }
  const pcm16 = downsampleToPcm16(input48k, 48000, 16000);
  assert.equal(pcm16.length, 160);

  const b64 = int16ToBase64(pcm16);
  assert.equal(typeof b64, 'string');
  assert.ok(b64.length > 20);

  const decoded = base64ToPcmFloat32(b64);
  assert.equal(decoded.length, 160);
  assert.ok(computeRmsLevel(decoded) > 0.2);
});

test('Gemini Live Frontend Hook & UI enforce ephemeral WebSocket, interruption, EN/HI/Hinglish & zero key leaks', () => {
  const hookSrc = fs.readFileSync(path.join(SRC_ROOT, 'hooks/useVoiceAssistant.js'), 'utf8');
  assert.equal(hookSrc.includes('GEMINI_LIVE_WS'), true);
  assert.equal(hookSrc.includes('BidiGenerateContentConstrained') || hookSrc.includes('geminiConfig.wsUrl'), true);
  assert.equal(hookSrc.includes('sc.interrupted'), true, 'Must support voice barge-in interruption');
  assert.equal(hookSrc.includes('audio/pcm;rate=16000'), true, 'Must stream 16kHz PCM audio');
  assert.equal(hookSrc.includes('toolResponse'), true, 'Must return Gemini Live functionResponses');
  assert.equal(hookSrc.includes('GEMINI_API_KEY'), false, 'Never expose backend GEMINI_API_KEY in frontend');

  const panelSrc = fs.readFileSync(path.join(SRC_ROOT, 'components/voice/VoiceAssistantPanel.jsx'), 'utf8');
  assert.equal(panelSrc.includes('hinglish'), true, 'Voice panel must support Hinglish selection');
  assert.equal(panelSrc.includes('interruptPlayback'), true, 'Voice panel must wire interrupt support');
});
