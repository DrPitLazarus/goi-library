import * as universal from '../entries/pages/_page.ts.js';

export const index = 2;
let component_cache;
export const component = async () => component_cache ??= (await import('../entries/pages/_page.svelte.js')).default;
export { universal };
export const universal_id = "src/routes/+page.ts";
export const imports = ["_app/immutable/nodes/2.CWDPqcW6.js","_app/immutable/chunks/BLXQ4ufn.js","_app/immutable/chunks/CMUl2KQq.js","_app/immutable/chunks/HHe5ohC7.js","_app/immutable/entry/payload.DSmR2FwN.js","_app/immutable/chunks/B1Agey40.js","_app/immutable/chunks/Dqm4zOBv.js"];
export const stylesheets = [];
export const fonts = [];
