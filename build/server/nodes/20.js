import * as server from '../entries/pages/game-data/difficulty-levels/_page.server.ts.js';

export const index = 20;
let component_cache;
export const component = async () => component_cache ??= (await import('../entries/pages/game-data/difficulty-levels/_page.svelte.js')).default;
export { server };
export const server_id = "src/routes/game-data/difficulty-levels/+page.server.ts";
export const imports = ["_app/immutable/nodes/20.Xh_prA9P.js","_app/immutable/chunks/DTNjHwhF.js","_app/immutable/chunks/CNZg-dng.js","_app/immutable/entry/payload.DSmR2FwN.js","_app/immutable/chunks/Bbt-oKmn.js","_app/immutable/chunks/C46xwD0J.js","_app/immutable/chunks/CYU753_I.js","_app/immutable/chunks/B7NKpHJb.js","_app/immutable/chunks/lMge6goB.js","_app/immutable/chunks/CGeJvGtd.js","_app/immutable/chunks/DQxv8Sr_.js","_app/immutable/chunks/BzLMlgsu.js","_app/immutable/chunks/D2rOf7gB.js","_app/immutable/chunks/BdsBmI0_.js","_app/immutable/chunks/DCf7bCtx.js","_app/immutable/chunks/bSmPuHp9.js","_app/immutable/chunks/BLXQ4ufn.js","_app/immutable/chunks/V5e9vTRC.js"];
export const stylesheets = ["_app/immutable/assets/select.CV-KWLNP.css","_app/immutable/assets/20.cgioTijX.css"];
export const fonts = [];
