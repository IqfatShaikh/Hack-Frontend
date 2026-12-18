import { apiRequest } from './apiClient.js';

export const createVoiceAssistantSession = (token, { language = 'en', requireRealtime = false } = {}) =>
  apiRequest('/voice/sessions', {
    method: 'POST',
    token,
    body: { language, requireRealtime },
  });

export const executeVoiceAssistantTool = (
  token,
  { conversationId, toolName, args = {}, confirmed = false }
) =>
  apiRequest('/voice/tools/execute', {
    method: 'POST',
    token,
    body: { conversationId, toolName, args, confirmed },
  });

export const sendVoiceFallbackMessage = (token, conversationId, transcript) =>
  apiRequest(`/voice/conversations/${conversationId}/messages`, {
    method: 'POST',
    token,
    body: { sender: 'USER', inputMode: 'TEXT', transcript },
  });

export const endVoiceAssistantSession = (token, conversationId) =>
  apiRequest(`/voice/conversations/${conversationId}/end`, {
    method: 'POST',
    token,
    body: {},
  });
