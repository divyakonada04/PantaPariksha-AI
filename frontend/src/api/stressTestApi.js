/**
 * Stress Test API
 */
import { apiFetch } from './client';

export async function calculateStressOnBackend(plan, settings) {
  try {
    const res = await apiFetch('/stress-test/calculate', {
      method: 'POST',
      body: JSON.stringify({ plan, settings }),
    });
    return res.data || null;
  } catch {
    return null; // Frontend uses local calculation as fallback
  }
}

export async function saveStressTest(plan, settings, label = '') {
  try {
    const res = await apiFetch('/stress-test/save', {
      method: 'POST',
      body: JSON.stringify({ plan, settings, label }),
    });
    return res.data || null;
  } catch {
    return null;
  }
}
