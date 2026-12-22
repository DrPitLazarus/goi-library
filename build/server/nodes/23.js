import * as server from '../entries/pages/game-data/text/_page.server.ts.js';

export const index = 23;
let component_cache;
export const component = async () => component_cache ??= (await import('../entries/pages/game-data/text/_page.svelte.js')).default;
export { server };
export const server_id = "src/routes/game-data/text/+page.server.ts";
export const imports = ["_app/immutable/nodes/23.BK4ybU-v.js","_app/immutable/chunks/CMUl2KQq.js","_app/immutable/chunks/HHe5ohC7.js","_app/immutable/entry/payload.DSmR2FwN.js","_app/immutable/chunks/Dqm4zOBv.js","_app/immutable/chunks/DPi0Q2NG.js","_app/immutable/chunks/CYU753_I.js","_app/immutable/chunks/Bpc5zYb1.js","_app/immutable/chunks/DYMppQNu.js","_app/immutable/chunks/BEk7I3By.js","_app/immutable/chunks/BjEdujFx.js","_app/immutable/chunks/C7pLY2Rr.js","_app/immutable/chunks/DGFz3nzI.js","_app/immutable/chunks/__xwYT5a.js","_app/immutable/chunks/DxflYwkb.js","_app/immutable/chunks/bSmPuHp9.js","_app/immutable/chunks/BLXQ4ufn.js","_app/immutable/chunks/D13glRr6.js"];
export const stylesheets = ["_app/immutable/assets/select.CV-KWLNP.css","_app/immutable/assets/23.B_xqQ-ZV.css"];
export const fonts = [];
