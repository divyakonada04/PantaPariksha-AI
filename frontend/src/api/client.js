/**
 * PantaPariksha AI - Backend API Client
 * Automatically falls back to localStorage if backend is unreachable.
 */

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const TIMEOUT_MS = 8000;

let _backendAvailable = null; // null = unknown, true/false after first check

/**
 * Check if backend is reachable (cached for 60 seconds)
 */
let _lastHealthCheck = 0;
async function isBackendAvailable() {
  const now = Date.now();
  if (_backendAvailable !== null && now - _lastHealthCheck < 60000) {
    return _backendAvailable;
  }
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 3000);
    const res = await fetch(`${BASE_URL}/health`, { signal: ctrl.signal });
    clearTimeout(timer);
    _backendAvailable = res.ok;
  } catch {
    _backendAvailable = false;
  }
  _lastHealthCheck = now;
  return _backendAvailable;
}

/**
 * Core fetch wrapper with timeout and error handling
 */
async function apiFetch(path, options = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);

  try {
    const res = await fetch(`${BASE_URL}${path}`, {
      ...options,
      signal: ctrl.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
    });
    clearTimeout(timer);

    _backendAvailable = true;
    _lastHealthCheck = Date.now();

    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      throw new Error(errBody.message || `API error ${res.status}`);
    }

    return await res.json();
  } catch (err) {
    clearTimeout(timer);
    if (err.name === 'AbortError') {
      _backendAvailable = false;
      throw new Error('Backend request timed out');
    }
    if (err.message.includes('fetch') || err.message.includes('NetworkError') || err.message.includes('Failed to fetch')) {
      _backendAvailable = false;
    }
    throw err;
  }
}

export { apiFetch, isBackendAvailable, BASE_URL };
