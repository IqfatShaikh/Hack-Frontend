export { AquanexVoiceAssistant } from '../../components/voice/AquanexVoiceAssistant.jsx';
export { useVoiceAssistant } from '../../hooks/useVoiceAssistant.js';
export {
  VOICE_ROLE_CAPABILITIES,
  getCapabilitiesForRole,
} from './voiceCapabilities.js';
export { generateDemoAssistantReply } from './voiceDemoResponses.js';
export {
  VOICE_ACTION_CATALOG,
  buildDemoConfirmationOutcome,
} from './voiceActionRegistry.js';
export {
  VOICE_STATES,
  VOICE_INTEGRATION_CONTRACTS,
  detectBrowserVoiceSupport,
} from './voiceSessionManager.js';
