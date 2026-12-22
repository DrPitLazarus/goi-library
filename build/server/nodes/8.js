import * as server from '../entries/pages/(game-data)/players/_page.server.ts.js';

export const index = 8;
let component_cache;
export const component = async () => component_cache ??= (await import('../entries/pages/(game-data)/players/_page.svelte.js')).default;
export { server };
export const server_id = "src/routes/(game-data)/players/+page.server.ts";
export const imports = ["_app/immutable/nodes/8.Ckq9ObF7.js","_app/immutable/chunks/CMUl2KQq.js","_app/immutable/chunks/Dqm4zOBv.js","_app/immutable/chunks/HHe5ohC7.js","_app/immutable/entry/payload.DSmR2FwN.js","_app/immutable/chunks/C7pLY2Rr.js","_app/immutable/chunks/bSmPuHp9.js","_app/immutable/chunks/BLXQ4ufn.js","_app/immutable/chunks/CGiYQqPA.js","_app/immutable/chunks/Bpc5zYb1.js","_app/immutable/chunks/BEk7I3By.js","_app/immutable/chunks/DYMppQNu.js","_app/immutable/chunks/CYU753_I.js","_app/immutable/chunks/DGFz3nzI.js","_app/immutable/chunks/__xwYT5a.js","_app/immutable/chunks/DxflYwkb.js","_app/immutable/chunks/C4uwNTmk.js","_app/immutable/chunks/C5ooEzAN.js"];
export const stylesheets = ["_app/immutable/assets/select.CV-KWLNP.css"];
export const fonts = [];
