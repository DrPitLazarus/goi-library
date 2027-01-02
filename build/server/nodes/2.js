import * as universal from '../entries/pages/_page.ts.js';

export const index = 2;
let component_cache;
export const component = async () => component_cache ??= (await import('../entries/pages/_page.svelte.js')).default;
export { universal };
export const universal_id = "src/routes/+page.ts";
export const imports = ["_app/immutable/nodes/2.B5lYlW1x.js","_app/immutable/chunks/BLXQ4ufn.js","_app/immutable/chunks/DTNjHwhF.js","_app/immutable/chunks/CNZg-dng.js","_app/immutable/entry/payload.DSmR2FwN.js","_app/immutable/chunks/BZpQVWNu.js","_app/immutable/chunks/Bbt-oKmn.js"];
export const stylesheets = [];
export const fonts = [];
