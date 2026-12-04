// The Settings screen's values (field of view, km/h or mph, volumes, colour-blind mode, fewer popups, …).
// Legacy name `SET` (src/legacy/710-G-settings-admin-abuse.js draws the screen). Stored in localStorage
// 'roadRiot.settings' as JSON; unknown keys from newer or older versions are kept.
import { store } from './store';
import type { Settings } from './types';

export const SETTINGS_KEY = 'roadRiot.settings';

const DEFAULTS: Settings = { fov: 0, mph: false, vol: 1, music: 1, cb: false, few: false };

function loadSettings(): Partial<Settings> {
  try { return JSON.parse(store.get(SETTINGS_KEY) || '{}') || {}; } catch (e){ return {}; }
}

/** the settings (read once when the game starts, exactly like the old `const SET = Object.assign(…)`) */
export const SET: Settings = Object.assign({ ...DEFAULTS }, loadSettings());

/** write SET back to localStorage */
export const saveSet = (): void => store.set(SETTINGS_KEY, JSON.stringify(SET));
