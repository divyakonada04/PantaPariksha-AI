/**
 * PantaPariksha AI — Voice & Chat API client
 * All backend calls for the Voice Assistant and Chat features.
 * Gracefully falls back to local behaviour when backend is unreachable.
 */

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const TIMEOUT_MS = 20000;

async function apiFetch(path, options = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${BASE_URL}${path}`, {
      ...options,
      signal: ctrl.signal,
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    });
    clearTimeout(timer);
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error(body.message || `API error ${res.status}`);
    }
    return res;
  } catch (err) {
    clearTimeout(timer);
    throw err;
  }
}

/**
 * Send a chat message to the backend Gemini AI.
 * Returns { response, source, sessionId, detectedLanguage }
 */
export async function sendChatMessage({ message, language, sessionId, conversationHistory, farmContext }) {
  const res = await apiFetch('/chat', {
    method: 'POST',
    body: JSON.stringify({ message, language, sessionId, conversationHistory, farmContext }),
  });
  const json = await res.json();
  return json.data;
}

/**
 * Request server-side TTS audio.
 * Returns an ArrayBuffer (MP3) or null if server TTS is not configured.
 */
export async function requestServerTTS(text, language) {
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 15000);

    const res = await fetch(`${BASE_URL}/voice/synthesize`, {
      method: 'POST',
      signal: ctrl.signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, language }),
    });
    clearTimeout(timer);

    if (res.status === 503) {
      // Server TTS not configured — use browser fallback
      return { audioBuffer: null, useBrowserTTS: true };
    }
    if (!res.ok) return { audioBuffer: null, useBrowserTTS: true };

    const audioBuffer = await res.arrayBuffer();
    const detectedLanguage = res.headers.get('X-Detected-Language') || language;
    return { audioBuffer, useBrowserTTS: false, detectedLanguage };
  } catch {
    return { audioBuffer: null, useBrowserTTS: true };
  }
}

/**
 * Check if the backend is currently available.
 */
export async function checkBackendHealth() {
  try {
    const ctrl = new AbortController();
    setTimeout(() => ctrl.abort(), 4000);
    const res = await fetch(`${BASE_URL}/health`, { signal: ctrl.signal });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}
