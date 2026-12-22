import * as universal from '../entries/pages/_layout.ts.js';

export const index = 0;
let component_cache;
export const component = async () => component_cache ??= (await import('../entries/pages/_layout.svelte.js')).default;
export { universal };
export const universal_id = "src/routes/+layout.ts";
export const imports = ["_app/immutable/nodes/0.BIoZx30o.js","_app/immutable/chunks/BLXQ4ufn.js","_app/immutable/chunks/CMUl2KQq.js","_app/immutable/chunks/HHe5ohC7.js","_app/immutable/entry/payload.DSmR2FwN.js","_app/immutable/chunks/Dqm4zOBv.js","_app/immutable/chunks/bSmPuHp9.js","_app/immutable/chunks/Bpc5zYb1.js","_app/immutable/chunks/C5ooEzAN.js","_app/immutable/chunks/__xwYT5a.js"];
export const stylesheets = ["_app/immutable/assets/0.LMG-Gqdw.css"];
export const fonts = [];
