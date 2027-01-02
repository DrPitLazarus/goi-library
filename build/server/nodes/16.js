import * as server from '../entries/pages/books/lusses-travels/_page.server.ts.js';

export const index = 16;
let component_cache;
export const component = async () => component_cache ??= (await import('../entries/pages/books/lusses-travels/_page.svelte.js')).default;
export { server };
export const server_id = "src/routes/books/lusses-travels/+page.server.ts";
export const imports = ["_app/immutable/nodes/16.CP5eNLA5.js","_app/immutable/chunks/BLXQ4ufn.js","_app/immutable/chunks/DTNjHwhF.js","_app/immutable/chunks/CNZg-dng.js","_app/immutable/entry/payload.DSmR2FwN.js","_app/immutable/chunks/BZpQVWNu.js","_app/immutable/chunks/C2Srz1Ga.js","_app/immutable/chunks/B0F-5cBv.js","_app/immutable/chunks/Bbt-oKmn.js"];
export const stylesheets = ["_app/immutable/assets/16.JBs1gGVT.css"];
export const fonts = [];
