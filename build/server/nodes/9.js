import * as server from '../entries/pages/(game-data)/players/_id_/_page.server.ts.js';

export const index = 9;
let component_cache;
export const component = async () => component_cache ??= (await import('../entries/pages/(game-data)/players/_id_/_page.svelte.js')).default;
export { server };
export const server_id = "src/routes/(game-data)/players/[id]/+page.server.ts";
export const imports = ["_app/immutable/nodes/9.WhbQvCgA.js","_app/immutable/chunks/CMUl2KQq.js","_app/immutable/chunks/HHe5ohC7.js","_app/immutable/entry/payload.DSmR2FwN.js","_app/immutable/chunks/Dqm4zOBv.js","_app/immutable/chunks/bSmPuHp9.js","_app/immutable/chunks/BLXQ4ufn.js"];
export const stylesheets = ["_app/immutable/assets/9.BYvlz_6G.css"];
export const fonts = [];
