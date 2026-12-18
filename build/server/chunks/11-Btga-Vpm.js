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

//#region src/routes/(game-data)/world-map-missions/+page.server.ts
var load = (async ({ params, url }) => {
	let title = "World Map Missions";
	const worldEvents = await query.getWorldEvents();
	return {
		title,
		breadcrumbs: [{
			name: title,
			href: url.pathname
		}],
		worldEvents
	};
});

var _page_server_ts = /*#__PURE__*/Object.freeze({
	__proto__: null,
	load: load
});

const index = 11;
let component_cache;
const component = async () => component_cache ??= (await import('./_page.svelte-DV1yK7We.js')).default;
const server_id = "src/routes/(game-data)/world-map-missions/+page.server.ts";
const imports = ["_app/immutable/nodes/11.CUwvFuv3.js","_app/immutable/chunks/mHZerpkT.js","_app/immutable/chunks/xihTtKlq.js","_app/immutable/chunks/Ds_MOfiB.js","_app/immutable/chunks/v0vJTIaS.js","_app/immutable/chunks/s4PYeHQA.js","_app/immutable/chunks/BbrVzu_d.js","_app/immutable/chunks/Dvl6UNvQ.js","_app/immutable/chunks/JRmkchmW.js","_app/immutable/chunks/C-11gQMt.js"];
const stylesheets = ["_app/immutable/assets/11.D5F5pYMm.css"];
const fonts = [];

export { component, fonts, imports, index, _page_server_ts as server, server_id, stylesheets };
//# sourceMappingURL=11-Btga-Vpm.js.map
