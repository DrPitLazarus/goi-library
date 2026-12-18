import { g as getClan, a as getClanMembers } from './db-CXJa_obt.js';
import { e as error } from './index.js-kKVsl7iS.js';
import 'os';
import 'fs';
import 'util';
import 'diagnostics_channel';
import 'crypto';
import 'net';
import 'tls';
import 'stream';
import 'node:crypto';

//#region src/routes/(game-data)/clans/[id]/+page.server.ts
var load = (async ({ params, url }) => {
	let title = "Clan Detail";
	if (!/^\d+$/.test(params.id)) error(404, "Clan not found...");
	const clanId = Number(params.id);
	if (!Number.isSafeInteger(clanId)) error(404, "Clan not found...");
	const clan = await getClan(clanId);
	if (clan.results.length !== 1) error(404, "Clan not found...");
	title = `Clan: [${clan.results[0].tag}] ${clan.results[0].name}`;
	const members = await getClanMembers(clanId);
	return {
		title,
		breadcrumbs: [{
			name: "Clans",
			href: "/clans"
		}, {
			name: "Clan Detail",
			href: url.pathname
		}],
		clan,
		members
	};
});

var _page_server_ts = /*#__PURE__*/Object.freeze({
	__proto__: null,
	load: load
});

const index = 4;
let component_cache;
const component = async () => component_cache ??= (await import('./_page.svelte-BSY3i2cY.js')).default;
const server_id = "src/routes/(game-data)/clans/[id]/+page.server.ts";
const imports = ["_app/immutable/nodes/4.Ce7f9dT-.js","_app/immutable/chunks/mHZerpkT.js","_app/immutable/chunks/xihTtKlq.js","_app/immutable/chunks/Ds_MOfiB.js","_app/immutable/chunks/v0vJTIaS.js","_app/immutable/chunks/s4PYeHQA.js","_app/immutable/chunks/CCbQJQOi.js","_app/immutable/chunks/Dvl6UNvQ.js","_app/immutable/chunks/02gndxIh.js"];
const stylesheets = [];
const fonts = [];

export { component, fonts, imports, index, _page_server_ts as server, server_id, stylesheets };
//# sourceMappingURL=4-vOwF4IGq.js.map
