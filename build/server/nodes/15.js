import * as server from '../entries/pages/books/evadnes-ship-reports/_page.server.ts.js';

export const index = 15;
let component_cache;
export const component = async () => component_cache ??= (await import('../entries/pages/books/evadnes-ship-reports/_page.svelte.js')).default;
export { server };
export const server_id = "src/routes/books/evadnes-ship-reports/+page.server.ts";
export const imports = ["_app/immutable/nodes/15.C60OX1JS.js","_app/immutable/chunks/C5N0SepD.js","_app/immutable/chunks/BLXQ4ufn.js","_app/immutable/chunks/CNZg-dng.js","_app/immutable/chunks/DTNjHwhF.js","_app/immutable/entry/payload.DSmR2FwN.js","_app/immutable/chunks/BZpQVWNu.js","_app/immutable/chunks/Bbt-oKmn.js","_app/immutable/chunks/C2Srz1Ga.js","_app/immutable/chunks/B0F-5cBv.js"];
export const stylesheets = ["_app/immutable/assets/15.FY0jY_lw.css"];
export const fonts = [];
