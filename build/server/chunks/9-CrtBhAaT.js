import { h as getPlayer } from './db-CXJa_obt.js';
import { p as parsePlayerName } from './shared2-BSN17v0I.js';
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
import './_commonjsHelpers-BFTU3MAI.js';

//#region src/routes/(game-data)/players/[id]/+page.server.ts
var load = (async ({ params, url }) => {
	let title = "Player Detail";
	if (!/^\d+$/.test(params.id)) error(404, "Player not found or not scanned yet.");
	const playerId = Number(params.id);
	if (!Number.isSafeInteger(playerId)) error(404, "Player not found or not scanned yet.");
	const player = await getPlayer(playerId);
	if (player.results.length !== 1) error(404, "Player not found or not scanned yet.");
	const p = player.results[0];
	const clanTag = p.clanId !== 0 && p.clanTag !== null ? `[${p.clanTag}] ` : "";
	const playerName = parsePlayerName(p.name).displayName;
	title = `Player: ${clanTag}${playerName}`;
	return {
		title,
		breadcrumbs: [{
			name: "Players",
			href: "/players"
		}, {
			name: "Player Detail",
			href: url.pathname
		}],
		player,
		playerName
	};
});

var _page_server_ts = /*#__PURE__*/Object.freeze({
	__proto__: null,
	load: load
});

const index = 9;
let component_cache;
const component = async () => component_cache ??= (await import('./_page.svelte-CzKKnLaY.js')).default;
const server_id = "src/routes/(game-data)/players/[id]/+page.server.ts";
const imports = ["_app/immutable/nodes/9.DKonTTQw.js","_app/immutable/chunks/mHZerpkT.js","_app/immutable/chunks/xihTtKlq.js","_app/immutable/chunks/Ds_MOfiB.js","_app/immutable/chunks/v0vJTIaS.js","_app/immutable/chunks/s4PYeHQA.js"];
const stylesheets = ["_app/immutable/assets/9.BcrY67zy.css"];
const fonts = [];

export { component, fonts, imports, index, _page_server_ts as server, server_id, stylesheets };
//# sourceMappingURL=9-CrtBhAaT.js.map
