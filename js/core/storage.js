import { DEFAULT_CONFIG } from '../config/defaults.js';

const STORAGE_KEY = 'chromasense_config_v5';
const PROFILE_KEY = 'chromasense_profile_id';

// A random local id, never sent anywhere. It lets saved runs be grouped without an account.
export function getProfileId() {
  try {
    const existing = localStorage.getItem(PROFILE_KEY);
    if (existing) return existing;
    const id = crypto.randomUUID?.() ?? `local-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(PROFILE_KEY, id);
    return id;
  } catch {
    return null;
  }
}

export function loadConfig() {
  const config = structuredClone(DEFAULT_CONFIG);
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!saved) return config;
    return { ...config, ...saved };
  } catch {
    return config;
  }
}

export function saveConfig(config) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch {
    console.warn('Storage is unavailable; settings last only for this visit.');
  }
}

function withRuns(mode, action) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('chromasense', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('runs', { keyPath: 'finishedAt' });
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const transaction = open.result.transaction('runs', mode);
      const request = action(transaction.objectStore('runs'));
      transaction.oncomplete = () => { open.result.close(); resolve(request.result); };
      transaction.onerror = () => reject(transaction.error);
    };
  });
}
export const saveRun = (run) => withRuns('readwrite', (store) => store.put(run));
export const loadRuns = () => withRuns('readonly', (store) => store.getAll());
