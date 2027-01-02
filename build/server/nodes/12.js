import * as server from '../entries/pages/admin/customkit/_page.server.ts.js';

export const index = 12;
let component_cache;
export const component = async () => component_cache ??= (await import('../entries/pages/admin/customkit/_page.svelte.js')).default;
export { server };
export const server_id = "src/routes/admin/customkit/+page.server.ts";
export const imports = ["_app/immutable/nodes/12.Dv2TxCOr.js","_app/immutable/chunks/DTNjHwhF.js","_app/immutable/chunks/BOuq3tOE.js","_app/immutable/chunks/CGeJvGtd.js","_app/immutable/entry/payload.DSmR2FwN.js","_app/immutable/chunks/CNZg-dng.js","_app/immutable/chunks/C46xwD0J.js","_app/immutable/chunks/CYU753_I.js","_app/immutable/chunks/B7NKpHJb.js","_app/immutable/chunks/DQxv8Sr_.js","_app/immutable/chunks/CPC0sB9K.js","_app/immutable/chunks/IYvE8lxe.js","_app/immutable/chunks/EuUZIgat.js","_app/immutable/chunks/BdsBmI0_.js"];
export const stylesheets = [];
export const fonts = [];
