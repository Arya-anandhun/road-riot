// The typed core of Road Riot. tools/core-bundle.mjs bundles this file into an IIFE (`var RR_CORE = …`) that is
// placed at the very top of the game's one big IIFE, before src/legacy/*.js, in every build (artifact, Pages, test,
// dev). src/legacy/000-core.js takes the names the legacy code uses out of RR_CORE.
export * from './format';
export * from './rng';
export * from './store';
export * from './events';
export * from './hooks';
export * from './registry';
export * from './state';
export * from './settings';
export * from './input';
export * from './stats';
export * from './dom';
export type * from './types';
export * from './legacy-api';
