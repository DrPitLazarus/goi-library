import * as server from '../entries/pages/(game-data)/faction-leaders/faction-effort/_page.server.ts.js';

export const index = 6;
let component_cache;
export const component = async () => component_cache ??= (await import('../entries/pages/(game-data)/faction-leaders/faction-effort/_page.svelte.js')).default;
export { server };
export const server_id = "src/routes/(game-data)/faction-leaders/faction-effort/+page.server.ts";
export const imports = ["_app/immutable/nodes/6.wsDHOlgG.js","_app/immutable/chunks/DTNjHwhF.js","_app/immutable/chunks/CPC0sB9K.js","_app/immutable/chunks/B7NKpHJb.js","_app/immutable/chunks/DDldDul5.js","_app/immutable/chunks/bSmPuHp9.js","_app/immutable/chunks/BLXQ4ufn.js"];
export const stylesheets = [];
export const fonts = [];
