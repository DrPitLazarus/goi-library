import * as server from '../entries/pages/books/wilsons-notes-vol-1/_page.server.ts.js';

export const index = 15;
let component_cache;
export const component = async () => component_cache ??= (await import('../entries/pages/books/wilsons-notes-vol-1/_page.svelte.js')).default;
export { server };
export const server_id = "src/routes/books/wilsons-notes-vol-1/+page.server.ts";
export const imports = ["_app/immutable/nodes/15.nbWju5jl.js","_app/immutable/chunks/CdFzllrj.js","_app/immutable/chunks/BLXQ4ufn.js","_app/immutable/chunks/HHe5ohC7.js","_app/immutable/chunks/CMUl2KQq.js","_app/immutable/entry/payload.DSmR2FwN.js","_app/immutable/chunks/B1Agey40.js","_app/immutable/chunks/Dqm4zOBv.js","_app/immutable/chunks/8zRQ8krg.js","_app/immutable/chunks/C2Srz1Ga.js","_app/immutable/chunks/DjQmsLYC.js"];
export const stylesheets = ["_app/immutable/assets/15._5Th3KNF.css"];
export const fonts = [];
