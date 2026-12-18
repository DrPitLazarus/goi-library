import { q as query } from './db-CXJa_obt.js';
import './index.js-kKVsl7iS.js';
import 'os';
import 'fs';
import 'util';
import 'diagnostics_channel';
import 'crypto';
import 'net';
import 'tls';
import 'stream';
import 'node:crypto';

//#region src/routes/(game-data)/players/+page.server.ts
var load = (async ({ url }) => {
	let title = "Players";
	const rawPage = url.searchParams.get("page");
	const page = rawPage && /^[1-9]\d*$/.test(rawPage) ? Number(rawPage) : 1;
	const search = url.searchParams.get("search") || "";
	const sort = url.searchParams.get("sort") || "totalPlayTime-desc";
	const players = await query.getPlayerList(page, search, sort);
	return {
		title,
		breadcrumbs: [{
			name: title,
			href: url.pathname
		}],
		players
	};
});

var _page_server_ts = /*#__PURE__*/Object.freeze({
	__proto__: null,
	load: load
});

const index = 8;
let component_cache;
const component = async () => component_cache ??= (await import('./_page.svelte-B2El8sIh.js')).default;
const server_id = "src/routes/(game-data)/players/+page.server.ts";
const imports = ["_app/immutable/nodes/8.xQD_DCSw.js","_app/immutable/chunks/mHZerpkT.js","_app/immutable/chunks/v0vJTIaS.js","_app/immutable/chunks/xihTtKlq.js","_app/immutable/chunks/Ds_MOfiB.js","_app/immutable/chunks/s4PYeHQA.js","_app/immutable/chunks/BbrVzu_d.js","_app/immutable/chunks/Dvl6UNvQ.js","_app/immutable/chunks/Df97xU8V.js","_app/immutable/chunks/DBh3F_GV.js","_app/immutable/chunks/02gndxIh.js","_app/immutable/chunks/D4byKe2Z.js","_app/immutable/chunks/C-7go53I.js","_app/immutable/chunks/C-11gQMt.js","_app/immutable/chunks/oq5Vv8Ec.js","_app/immutable/chunks/ClmXqUOG.js","_app/immutable/chunks/C4l-TofK.js"];
const stylesheets = ["_app/immutable/assets/select.CV-KWLNP.css"];
const fonts = [];

export { component, fonts, imports, index, _page_server_ts as server, server_id, stylesheets };
//# sourceMappingURL=8-UpLH975C.js.map
