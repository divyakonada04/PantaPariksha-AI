/**
 * Decision Passport API — with localStorage fallback
 */
import { apiFetch } from './client';
import { getStoredData, setStoredData, KEYS } from '../utils/storage';

export async function saveDecisionToBackend(passport) {
  setStoredData(KEYS.DECISION_PASSPORT, passport);
  try {
    const res = await apiFetch('/decisions', {
      method: 'POST',
      body: JSON.stringify(passport),
    });
    return res.data;
  } catch {
    return passport;
  }
}

export async function fetchDecisionHistory() {
  try {
    const res = await apiFetch('/decisions');
    return res.data || [];
  } catch {
    return [];
  }
}

export async function fetchDecision(passportId) {
  try {
    const res = await apiFetch(`/decisions/${passportId}`);
    return res.data || null;
  } catch {
    return null;
  }
}
