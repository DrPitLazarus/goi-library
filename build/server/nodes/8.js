import * as server from '../entries/pages/(game-data)/players/_page.server.ts.js';

export const index = 8;
let component_cache;
export const component = async () => component_cache ??= (await import('../entries/pages/(game-data)/players/_page.svelte.js')).default;
export { server };
export const server_id = "src/routes/(game-data)/players/+page.server.ts";
export const imports = ["_app/immutable/nodes/8.BXkctbFn.js","_app/immutable/chunks/DTNjHwhF.js","_app/immutable/chunks/Bbt-oKmn.js","_app/immutable/chunks/CNZg-dng.js","_app/immutable/entry/payload.DSmR2FwN.js","_app/immutable/chunks/CGeJvGtd.js","_app/immutable/chunks/bSmPuHp9.js","_app/immutable/chunks/BLXQ4ufn.js","_app/immutable/chunks/CPC0sB9K.js","_app/immutable/chunks/B7NKpHJb.js","_app/immutable/chunks/IYvE8lxe.js","_app/immutable/chunks/DQxv8Sr_.js","_app/immutable/chunks/CYU753_I.js","_app/immutable/chunks/BzLMlgsu.js","_app/immutable/chunks/D2rOf7gB.js","_app/immutable/chunks/BdsBmI0_.js","_app/immutable/chunks/DCf7bCtx.js","_app/immutable/chunks/wPRvRvdw.js","_app/immutable/chunks/DCNeUaVo.js"];
export const stylesheets = ["_app/immutable/assets/select.CV-KWLNP.css"];
export const fonts = [];
