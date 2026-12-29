import { DEFAULT_CONFIG } from '../config/defaults.js';

const STORAGE_KEY = 'chromasense_config_v3';

export function loadConfig() {
  const config = structuredClone(DEFAULT_CONFIG);
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!saved) return config;
    const axes = Array.isArray(saved.axes) && saved.axes.length ? saved.axes : config.axes;
    return { ...config, ...saved, axes };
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
