const STORAGE_KEY = 'skillswap_state_v1';

/**
 * Load persisted application state from localStorage.
 * Returns null if no saved state exists or if parsing fails.
 */
export function load() {
  if (typeof localStorage === 'undefined') {
    return null;
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    return parsed;
  } catch {
    return null;
  }
}

/**
 * Save application state to localStorage.
 */
export function save(state) {
  if (typeof localStorage === 'undefined') {
    return;
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota or serialization errors in prototype mode
  }
}

/**
 * Clear persisted state (useful for resetting demo data).
 */
export function clear() {
  if (typeof localStorage === 'undefined') {
    return;
  }
  localStorage.removeItem(STORAGE_KEY);
}
