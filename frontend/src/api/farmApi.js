/**
 * Farm API — with localStorage fallback
 */
import { apiFetch } from './client';
import { getStoredData, setStoredData, KEYS, defaultFarmProfile } from '../utils/storage';

export async function fetchFarm() {
  try {
    const res = await apiFetch('/farm');
    return res.data;
  } catch {
    return getStoredData(KEYS.FARM_PROFILE, defaultFarmProfile);
  }
}

export async function saveFarm(profile) {
  // Always persist to localStorage immediately
  setStoredData(KEYS.FARM_PROFILE, profile);
  try {
    const res = await apiFetch('/farm', {
      method: 'PUT',
      body: JSON.stringify(profile),
    });
    return res.data;
  } catch {
    return profile; // Return local version on failure
  }
}
