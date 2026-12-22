import * as server from '../entries/pages/books/wilsons-notes-vol-2/_page.server.ts.js';

export const index = 16;
let component_cache;
export const component = async () => component_cache ??= (await import('../entries/pages/books/wilsons-notes-vol-2/_page.svelte.js')).default;
export { server };
export const server_id = "src/routes/books/wilsons-notes-vol-2/+page.server.ts";
export const imports = ["_app/immutable/nodes/16.B1tb9SIs.js","_app/immutable/chunks/C5KhsrQK.js","_app/immutable/chunks/BLXQ4ufn.js","_app/immutable/chunks/HHe5ohC7.js","_app/immutable/chunks/CMUl2KQq.js","_app/immutable/entry/payload.DSmR2FwN.js","_app/immutable/chunks/B1Agey40.js","_app/immutable/chunks/Dqm4zOBv.js","_app/immutable/chunks/8zRQ8krg.js","_app/immutable/chunks/C2Srz1Ga.js","_app/immutable/chunks/DjQmsLYC.js"];
export const stylesheets = ["_app/immutable/assets/16.uLAoAc7v.css"];
export const fonts = [];
