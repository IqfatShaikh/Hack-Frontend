'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Bot,
  Info,
  Mic,
  Send,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { AquanexLogo } from '../../components/brand/AquanexLogo.jsx';
import {
  ActionConfirmationCard,
} from '../../components/voice/ActionConfirmationCard.jsx';
import { ChatTranscript } from '../../components/voice/ChatTranscript.jsx';
import { ConnectionStatus } from '../../components/voice/ConnectionStatus.jsx';
import { SuggestedPrompts } from '../../components/voice/SuggestedPrompts.jsx';
import { VoiceControls } from '../../components/voice/VoiceControls.jsx';
import { VoiceVisualizer } from '../../components/voice/VoiceVisualizer.jsx';
import {
  getCapabilitiesForRole,
} from '../../features/voice-assistant/voiceCapabilities.js';
import { useVoiceAssistant } from '../../hooks/useVoiceAssistant.js';
import { apiRequest } from '../../lib/apiClient.js';

const DEMO_ROLES = ['CITIZEN', 'GROUND_TEAM', 'LOCALITY_HEAD', 'ADMIN'];

export default function VoiceWorkspacePage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authState, setAuthState] = useState({ token: '', user: null });
  const [authError, setAuthError] = useState('');
  const [liveOverview, setLiveOverview] = useState(null);
  const [demoRole, setDemoRole] = useState('CITIZEN');
  const [textInput, setTextInput] = useState('');

  const activeUser = authState.user || {
    name: `Demo ${demoRole.replace(/_/g, ' ')}`,
    role: demoRole,
    isDemoPreview: true,
  };

  const voice = useVoiceAssistant({
    token: authState.token,
    user: activeUser,
  });

  const activeCapabilities = getCapabilitiesForRole(voice.userRole);

  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthError('');
    try {
      const res = await apiRequest('/auth/login', {
        method: 'POST',
        body: { email, password },
      });
      const token = res.data.tokens.accessToken;
      const user = res.data.user;
      setAuthState({ token, user });

      if (['ADMIN', 'LOCALITY_HEAD', 'CITIZEN'].includes(user.role)) {
        const mon = await apiRequest('/monitoring/overview', { token }).catch(() => null);
        setLiveOverview(mon?.data || null);
      }
    } catch (err) {
      setAuthError(err.message || 'Sign-in failed');
    }
  };

  const handleTextSubmit = async (e) => {
    e.preventDefault();
    if (!textInput.trim()) {
      return;
    }
    const outgoing = textInput;
    setTextInput('');
    await voice.sendTextMessage(outgoing);
  };

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#B7C8E1] bg-white/95 p-5 shadow-sm">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <Link href="/" aria-label="Back to AQUANEX Welcome">
              <AquanexLogo variant="dark" subtitle="WATER INTELLIGENCE" />
            </Link>
            <Link
              href="/"
              className="inline-block rounded-full bg-[#EAF1FF] px-3 py-1 text-xs font-bold text-[#134074] hover:bg-[#D5E3FF]"
            >
              ← Back to Welcome
            </Link>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-2xl font-bold text-[#0B1C30]">
              AI Voice Operations Workspace
            </h1>
            <span className="rounded-full bg-[#EAF1FF] px-2.5 py-0.5 text-xs font-bold text-[#134074]">
              {voice.userRole.replace(/_/g, ' ')}
            </span>
          </div>
          <p className="mt-1 text-xs text-[#0B1C30]/70">
            Unified AQUANEX voice assistant sandbox — browser demo simulation when unauthenticated, prepared for OpenAI Realtime WebRTC when backend session credentials are active.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <ConnectionStatus
            status={voice.connectionStatus}
            className="rounded-xl border border-[#B7C8E1] bg-[#EAF1FF] px-3 py-1.5 text-[#0B1C30]"
          />
          {authState.user && (
            <div className="flex items-center gap-3">
              <div className="text-right text-xs">
                <p className="font-bold text-[#0B1C30]">{authState.user.name}</p>
                <p className="text-[#134074]">{authState.user.role}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setAuthState({ token: '', user: null });
                  setLiveOverview(null);
                }}
                className="rounded-xl border border-[#0B2545]/40 px-3 py-1.5 text-xs font-semibold text-[#0B1C30] hover:bg-[#EAF1FF]"
              >
                Sign Out
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Demo Role Switcher Notice */}
      {!authState.user && (
        <section className="rounded-2xl border border-[#B7C8E1] bg-white p-4 shadow-xs">
          <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
            <div className="flex items-start gap-2.5 text-xs text-[#0B1C30]">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#134074]" />
              <div>
                <p className="font-bold">Role Preview Selector (Demo Preview Only)</p>
                <p className="text-[11px] text-[#0B1C30]/70">
                  Switch roles below to test Citizen, Ground Team, Locality Head, and Admin voice prompts. In production, the role is strictly derived from authenticated user credentials on the backend.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {DEMO_ROLES.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => {
                    setDemoRole(r);
                    voice.clearConversation();
                  }}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                    demoRole === r
                      ? 'border-[#0B2545] bg-[#0B2545] text-white'
                      : 'border-[#B7C8E1] bg-[#EAF1FF] text-[#0B1C30] hover:bg-[#EAF1FF]'
                  }`}
                >
                  {r.replace(/_/g, ' ')}
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Main Voice Workspace Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Central Large Visualizer + Conversation */}
        <section className="space-y-4 rounded-2xl border border-[#B7C8E1] bg-white p-5 shadow-sm lg:col-span-8">
          <VoiceVisualizer
            voiceState={voice.voiceState}
            audioLevel={voice.audioLevel}
            isLive={!voice.isDemoMode}
            errorMessage={voice.errorMessage}
            onRetry={voice.retryConnection}
            onInterrupt={voice.interruptPlayback}
            onStartListening={() => voice.connectSession({ withMicrophone: true })}
            size="large"
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() =>
                voice.isListening
                  ? voice.stopMicrophone()
                  : voice.connectSession({ withMicrophone: true })
              }
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-gradient-to-r from-[#0B2545] to-[#134074] px-4 py-2 text-xs font-semibold text-white transition hover:from-[#134074] hover:to-[#0D9488]"
            >
              <Mic className="h-4 w-4" />
              {voice.isListening ? 'Stop Listening' : 'Start Live Conversation'}
            </button>

            <div className="flex items-center gap-2">
              <select
                aria-label="Workspace language"
                value={voice.language}
                onChange={(e) => voice.setLanguage(e.target.value)}
                className="rounded-xl border border-[#B7C8E1] bg-white px-2.5 py-2 text-xs font-semibold text-[#0B1C30]"
              >
                <option value="en">English (EN)</option>
                <option value="hi">Hindi (HI)</option>
                <option value="hinglish">Hinglish</option>
              </select>

              <button
                type="button"
                onClick={voice.clearConversation}
                disabled={voice.messages.length === 0 && !voice.pendingConfirmation}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-xs font-semibold text-[#0B1C30] hover:bg-rose-50 hover:text-rose-700 disabled:opacity-40"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear Conversation
              </button>
            </div>
          </div>

          <VoiceControls
            isListening={voice.isListening}
            isSpeaking={voice.isSpeaking}
            isMuted={voice.isMuted}
            connectionStatus={voice.connectionStatus}
            micPermissionStatus={voice.micPermissionStatus}
            onStartListening={() => voice.connectSession({ withMicrophone: true })}
            onStopListening={voice.stopMicrophone}
            onInterrupt={voice.interruptPlayback}
            onToggleMute={voice.toggleMute}
            onEndConversation={voice.endConversation}
          />

          <SuggestedPrompts
            role={voice.userRole}
            maxItems={5}
            onSelectPrompt={(phrase) => voice.sendTextMessage(phrase)}
          />

          <ActionConfirmationCard
            confirmation={voice.pendingConfirmation}
            selectedOfficer={voice.selectedOfficer}
            onSelectOfficer={voice.setSelectedOfficer}
            onConfirm={() => voice.confirmPendingAction(true)}
            onCancel={() => voice.confirmPendingAction(false)}
          />

          <ChatTranscript
            messages={voice.messages}
            isProcessing={voice.isProcessing}
            onSelectFollowUp={(phrase) => voice.sendTextMessage(phrase)}
            className="max-h-80 min-h-[200px] pr-1"
          />

          {/* Text Input Fallback */}
          <form onSubmit={handleTextSubmit} className="flex items-center gap-2 border-t border-[#B7C8E1]/60 pt-3">
            <input
              type="text"
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder={`Ask AQUANEX as ${voice.userRole.replace(/_/g, ' ')} (Text fallback)...`}
              className="min-w-0 flex-1 rounded-xl border border-[#B7C8E1] bg-white px-3.5 py-2.5 text-xs text-[#0B1C30] placeholder:text-[#68788F] focus:border-[#0B2545] focus:outline-none"
            />
            <button
              type="submit"
              disabled={!textInput.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B2545] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#134074] disabled:opacity-40"
            >
              <Send className="h-3.5 w-3.5" />
              Send
            </button>
          </form>
        </section>

        {/* Right Column: Role Capabilities + AI Separation + Preserved Auth Sign-In */}
        <aside className="space-y-6 lg:col-span-4">
          <div className="rounded-2xl border border-[#B7C8E1] bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2 text-sm font-bold text-[#0B1C30]">
              <Bot className="h-4 w-4 text-[#134074]" />
              <span>{voice.userRole.replace(/_/g, ' ')} Capabilities</span>
            </div>
            <ul className="mt-3 space-y-2 text-xs text-[#0B1C30]/85">
              {activeCapabilities.slice(0, 6).map((cap) => (
                <li
                  key={cap.id}
                  className="rounded-xl border border-[#B7C8E1] bg-[#EAF1FF] p-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#134074]">{cap.label}</span>
                    {cap.requiresConfirmation && (
                      <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                        Confirms
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-[11px] text-[#0B1C30]/70">{cap.description}</p>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-[#B7C8E1] bg-[#EAF1FF] p-5 text-xs text-[#0B1C30]">
            <div className="flex items-center gap-2 font-bold text-[#134074]">
              <ShieldCheck className="h-4 w-4" />
              <span>AI Integration Architecture</span>
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-[#0B1C30]/85">
              <strong>OpenAI Realtime API</strong> handles planned speech-to-speech voice sessions via short-lived backend credentials.{' '}
              <strong>Gemini API</strong> remains separate on the backend for incident risk analysis and recommendations. Neither service is invoked live in this UI phase.
            </p>
          </div>

          {/* Preserved Sign-In Panel for Live Backend Auth */}
          {!authState.user ? (
            <section className="rounded-2xl border border-[#B7C8E1] bg-white p-5 shadow-sm">
              <h2 className="text-sm font-bold text-[#0B1C30]">
                Backend Account Sign-In (Optional)
              </h2>
              <p className="mt-1 text-[11px] text-[#0B1C30]/70">
                Sign in when the Express backend is running to switch from Browser Demo Mode to authenticated voice sessions.
              </p>
              {authError && (
                <p className="mt-2 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">
                  {authError}
                </p>
              )}
              <form onSubmit={handleLogin} className="mt-3 space-y-2.5">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email address"
                  className="w-full rounded-xl border border-[#B7C8E1] px-3 py-2 text-xs focus:border-[#0B2545] focus:outline-none"
                />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  className="w-full rounded-xl border border-[#B7C8E1] px-3 py-2 text-xs focus:border-[#0B2545] focus:outline-none"
                />
                <button
                  type="submit"
                  className="w-full rounded-xl bg-gradient-to-r from-[#0B2545] to-[#134074] py-2 text-xs font-semibold text-white hover:opacity-95"
                >
                  Sign In
                </button>
              </form>
            </section>
          ) : (
            <section className="rounded-2xl border border-[#B7C8E1] bg-white p-5 shadow-sm text-xs">
              <h2 className="font-bold text-[#134074]">Live Monitoring Snapshot</h2>
              {liveOverview ? (
                <div className="mt-2 space-y-1 text-[#0B1C30]">
                  <p>
                    Registered Sensors:{' '}
                    <strong>{liveOverview.sensorHealthSummary?.total ?? 0}</strong>
                  </p>
                  <p>
                    Online Sensors:{' '}
                    <strong>
                      {liveOverview.sensorHealthSummary?.ONLINE ??
                        liveOverview.sensorHealthSummary?.online ??
                        0}
                    </strong>
                  </p>
                </div>
              ) : (
                <p className="mt-2 text-[#0B1C30]/70">
                  Signed in as {authState.user.role}. Use the voice workspace panel on the left.
                </p>
              )}
            </section>
          )}
        </aside>
      </div>
    </main>
  );
}
