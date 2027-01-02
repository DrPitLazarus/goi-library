import * as universal from '../entries/pages/_layout.ts.js';

export const index = 0;
let component_cache;
export const component = async () => component_cache ??= (await import('../entries/pages/_layout.svelte.js')).default;
export { universal };
export const universal_id = "src/routes/+layout.ts";
export const imports = ["_app/immutable/nodes/0.B_bLB9kh.js","_app/immutable/chunks/BLXQ4ufn.js","_app/immutable/chunks/DTNjHwhF.js","_app/immutable/chunks/CNZg-dng.js","_app/immutable/entry/payload.DSmR2FwN.js","_app/immutable/chunks/Bbt-oKmn.js","_app/immutable/chunks/bSmPuHp9.js","_app/immutable/chunks/B7NKpHJb.js","_app/immutable/chunks/DCNeUaVo.js","_app/immutable/chunks/D2rOf7gB.js"];
export const stylesheets = ["_app/immutable/assets/0.BXCB5alL.css"];
export const fonts = [];
