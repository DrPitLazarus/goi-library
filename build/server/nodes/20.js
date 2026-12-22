import * as server from '../entries/pages/game-data/ship-models/_page.server.ts.js';

export const index = 20;
let component_cache;
export const component = async () => component_cache ??= (await import('../entries/pages/game-data/ship-models/_page.svelte.js')).default;
export { server };
export const server_id = "src/routes/game-data/ship-models/+page.server.ts";
export const imports = ["_app/immutable/nodes/20.DWwOOmhc.js","_app/immutable/chunks/CMUl2KQq.js","_app/immutable/chunks/C7pLY2Rr.js","_app/immutable/entry/payload.DSmR2FwN.js","_app/immutable/chunks/HHe5ohC7.js","_app/immutable/chunks/Dqm4zOBv.js","_app/immutable/chunks/DPi0Q2NG.js","_app/immutable/chunks/CYU753_I.js","_app/immutable/chunks/Bpc5zYb1.js","_app/immutable/chunks/DYMppQNu.js","_app/immutable/chunks/CGiYQqPA.js","_app/immutable/chunks/BEk7I3By.js","_app/immutable/chunks/BjEdujFx.js","_app/immutable/chunks/DGFz3nzI.js","_app/immutable/chunks/__xwYT5a.js","_app/immutable/chunks/DxflYwkb.js","_app/immutable/chunks/bSmPuHp9.js","_app/immutable/chunks/BLXQ4ufn.js","_app/immutable/chunks/D13glRr6.js","_app/immutable/chunks/C_43GjNo.js"];
export const stylesheets = ["_app/immutable/assets/select.CV-KWLNP.css","_app/immutable/assets/20.ySzKtcNL.css"];
export const fonts = [];
