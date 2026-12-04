// Group G (settings): the Settings panel's labels and sliders (renderSettings). Converted from
// src/legacy/415-G-settings-render.js, which was split out of 710-G-settings-admin-abuse so it boots before 420-Q and
// 580-AF wrap renderSettings. The panel's controls and the rest of group G are in src/ui/settings-admin.
import { provide, $, SET, api, define } from '@core';

/** boots before 420-Q-driving-feel-crashes, the first file that wraps renderSettings (src/modules/index.ts) */
export const slot = '415-G-settings-render';

// names the legacy code reads as L.name
declare module '../../core/legacy-api' {
  interface ModuleApi {
    renderSettings: (...a: unknown[]) => unknown;
  }
}

/** wrappable: wrap('renderSettings', next => …) */
function renderSettings(this: unknown, ...a: unknown[]): unknown { return api.renderSettings.apply(this, a); }
function renderSettingsBase(): void {
  $('setFov').value = SET.fov; $('setFovV').textContent = (SET.fov > 0 ? '+' : '') + SET.fov + '°';
  $('setVol').value = Math.round(SET.vol * 100); $('setVolV').textContent = Math.round(SET.vol * 100) + '%';
  $('setMusic').value = Math.round(SET.music * 100); $('setMusicV').textContent = Math.round(SET.music * 100) + '%';
  $('setUnits').textContent = 'Speed in: ' + (SET.mph ? 'mph' : 'km/h'); $('setCB').textContent = 'Colour-blind mode: ' + (SET.cb ? 'On' : 'Off');
  $('setFew').textContent = 'Fewer popups: ' + (SET.few ? 'On' : 'Off'); document.body.classList.toggle('agFew', !!SET.few);
}

export function init(): void {
  define({ renderSettings: renderSettingsBase });
  provide({ renderSettings });
}
