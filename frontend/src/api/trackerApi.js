/**
 * Crop Tracker API — with localStorage fallback
 */
import { apiFetch } from './client';
import { getStoredData, setStoredData, KEYS } from '../utils/storage';

export async function fetchTrackerRecord() {
  try {
    const res = await apiFetch('/crop-tracker');
    return res.data || null;
  } catch {
    return null;
  }
}

export async function syncTrackerToBackend(entries, plannedBudget) {
  try {
    const res = await apiFetch('/crop-tracker/sync', {
      method: 'PUT',
      body: JSON.stringify({ entries, plannedBudget }),
    });
    return res.data;
  } catch {
    return null;
  }
}

export async function addTrackerEntry(entry) {
  try {
    const res = await apiFetch('/crop-tracker/entries', {
      method: 'POST',
      body: JSON.stringify(entry),
    });
    return res.data;
  } catch {
    return null;
  }
}

export async function deleteTrackerEntry(entryId) {
  try {
    await apiFetch(`/crop-tracker/entries/${entryId}`, { method: 'DELETE' });
    return true;
  } catch {
    return false;
  }
}
