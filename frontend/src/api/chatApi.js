/**
 * Chat API
 */
import { apiFetch } from './client';

export async function sendChatMessage(message, language = 'en', sessionId = null) {
  try {
    const res = await apiFetch('/chat', {
      method: 'POST',
      body: JSON.stringify({ message, language, sessionId }),
    });
    return res.data;
  } catch (err) {
    // Return a graceful offline response
    return {
      response: language === 'te'
        ? 'సర్వర్ అందుబాటులో లేదు. దయచేసి తర్వాత ప్రయత్నించండి.'
        : 'Server is currently offline. Please check your connection.',
      source: 'offline',
      sessionId,
      language,
    };
  }
}

export async function fetchChatHistory(sessionId) {
  try {
    const res = await apiFetch(`/chat/history?sessionId=${sessionId}`);
    return res.data || [];
  } catch {
    return [];
  }
}
