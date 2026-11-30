// LocalStorage persistence helpers for PantaPariksha AI

const KEYS = {
  FARM_PROFILE: "pantapariksha_farm_profile",
  CROP_PLAN: "pantapariksha_crop_plan",
  STRESS_TEST: "pantapariksha_stress_test",
  DECISION_PASSPORT: "pantapariksha_decision_passport",
  CROP_TRACKER: "pantapariksha_crop_tracker_entries",
  TRACKER_BUDGET: "pantapariksha_crop_tracker_budget",
  VOICE_HISTORY: "pantapariksha_voice_history",
  LANGUAGE: "pantapariksha_language",
};

export const defaultFarmProfile = {
  name: "Ramesh Reddy",
  village: "Kothapalli",
  district: "Warangal",
  landArea: 5,
  soilType: "Red Loam",
  irrigationSource: "Borewell & Canal",
  waterAvailability: "Medium",
  previousCrops: "Cotton, Maize",
  preferredLanguage: "te",
};

export const defaultCropPlan = {
  cropId: "cotton",
  cropName: "Cotton (Kapas)",
  cropNameTe: "పత్తి (White Gold)",
  acres: 3,
  seed: 2200,
  fertilizer: 6500,
  labour: 12000,
  pesticides: 4500,
  machinery: 4000,
  irrigation: 2500,
  other: 2800,
  expectedYield: 11,
  expectedPrice: 7520,
};

export function getStoredData(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch (err) {
    console.warn(`Error reading localStorage key "${key}":`, err);
    return fallback;
  }
}

export function setStoredData(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.warn(`Error writing to localStorage key "${key}":`, err);
  }
}

export { KEYS };
