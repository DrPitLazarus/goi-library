import * as server from '../entries/pages/game-data/ship-models/_page.server.ts.js';

export const index = 22;
let component_cache;
export const component = async () => component_cache ??= (await import('../entries/pages/game-data/ship-models/_page.svelte.js')).default;
export { server };
export const server_id = "src/routes/game-data/ship-models/+page.server.ts";
export const imports = ["_app/immutable/nodes/22.CeliPuaO.js","_app/immutable/chunks/DTNjHwhF.js","_app/immutable/chunks/CGeJvGtd.js","_app/immutable/entry/payload.DSmR2FwN.js","_app/immutable/chunks/CNZg-dng.js","_app/immutable/chunks/Bbt-oKmn.js","_app/immutable/chunks/C46xwD0J.js","_app/immutable/chunks/CYU753_I.js","_app/immutable/chunks/B7NKpHJb.js","_app/immutable/chunks/DQxv8Sr_.js","_app/immutable/chunks/CPC0sB9K.js","_app/immutable/chunks/IYvE8lxe.js","_app/immutable/chunks/lMge6goB.js","_app/immutable/chunks/BzLMlgsu.js","_app/immutable/chunks/D2rOf7gB.js","_app/immutable/chunks/BdsBmI0_.js","_app/immutable/chunks/DCf7bCtx.js","_app/immutable/chunks/bSmPuHp9.js","_app/immutable/chunks/BLXQ4ufn.js","_app/immutable/chunks/V5e9vTRC.js","_app/immutable/chunks/dzK154KE.js"];
export const stylesheets = ["_app/immutable/assets/select.CV-KWLNP.css","_app/immutable/assets/22.ySzKtcNL.css"];
export const fonts = [];
