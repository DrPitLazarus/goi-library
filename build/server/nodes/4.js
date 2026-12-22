import * as server from '../entries/pages/(game-data)/clans/_id_/_page.server.ts.js';

export const index = 4;
let component_cache;
export const component = async () => component_cache ??= (await import('../entries/pages/(game-data)/clans/_id_/_page.svelte.js')).default;
export { server };
export const server_id = "src/routes/(game-data)/clans/[id]/+page.server.ts";
export const imports = ["_app/immutable/nodes/4.DdkX6aKU.js","_app/immutable/chunks/CMUl2KQq.js","_app/immutable/chunks/HHe5ohC7.js","_app/immutable/entry/payload.DSmR2FwN.js","_app/immutable/chunks/Dqm4zOBv.js","_app/immutable/chunks/DPi0Q2NG.js","_app/immutable/chunks/CYU753_I.js","_app/immutable/chunks/Bpc5zYb1.js","_app/immutable/chunks/bSmPuHp9.js","_app/immutable/chunks/BLXQ4ufn.js"];
export const stylesheets = [];
export const fonts = [];
