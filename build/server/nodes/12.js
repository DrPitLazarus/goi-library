import * as server from '../entries/pages/books/bloodshed-among-the-factions/_page.server.ts.js';

export const index = 12;
let component_cache;
export const component = async () => component_cache ??= (await import('../entries/pages/books/bloodshed-among-the-factions/_page.svelte.js')).default;
export { server };
export const server_id = "src/routes/books/bloodshed-among-the-factions/+page.server.ts";
export const imports = ["_app/immutable/nodes/12.D4XLhHZP.js","_app/immutable/chunks/CMUl2KQq.js","_app/immutable/chunks/HHe5ohC7.js","_app/immutable/entry/payload.DSmR2FwN.js","_app/immutable/chunks/B1Agey40.js","_app/immutable/chunks/Dqm4zOBv.js"];
export const stylesheets = ["_app/immutable/assets/12.DewgEqsG.css"];
export const fonts = [];
