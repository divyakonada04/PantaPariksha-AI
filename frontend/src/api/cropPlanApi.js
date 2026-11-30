/**
 * Crop Planner API — with localStorage fallback
 */
import { apiFetch } from './client';
import { getStoredData, setStoredData, KEYS, defaultCropPlan } from '../utils/storage';

export async function fetchActivePlan() {
  try {
    const res = await apiFetch('/crop-planner');
    return res.data || getStoredData(KEYS.CROP_PLAN, defaultCropPlan);
  } catch {
    return getStoredData(KEYS.CROP_PLAN, defaultCropPlan);
  }
}

export async function saveCropPlan(planData) {
  setStoredData(KEYS.CROP_PLAN, planData);
  try {
    const res = await apiFetch('/crop-planner', {
      method: 'POST',
      body: JSON.stringify(planData),
    });
    return res.data;
  } catch {
    return planData;
  }
}

export async function fetchCropRecommendations() {
  try {
    const res = await apiFetch('/crop-planner/recommendations');
    return res.data || [];
  } catch {
    return [];
  }
}

export async function fetchCropDefaults(cropId) {
  try {
    const res = await apiFetch(`/crop-planner/defaults/${cropId}`);
    return res.data || null;
  } catch {
    return null;
  }
}
