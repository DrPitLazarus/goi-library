import * as server from '../entries/pages/(game-data)/faction-leaders/faction-effort/_page.server.ts.js';

export const index = 6;
let component_cache;
export const component = async () => component_cache ??= (await import('../entries/pages/(game-data)/faction-leaders/faction-effort/_page.svelte.js')).default;
export { server };
export const server_id = "src/routes/(game-data)/faction-leaders/faction-effort/+page.server.ts";
export const imports = ["_app/immutable/nodes/6.elJySXhG.js","_app/immutable/chunks/CMUl2KQq.js","_app/immutable/chunks/CGiYQqPA.js","_app/immutable/chunks/Bpc5zYb1.js","_app/immutable/chunks/Ct79qMPm.js","_app/immutable/chunks/bSmPuHp9.js","_app/immutable/chunks/BLXQ4ufn.js"];
export const stylesheets = [];
export const fonts = [];
