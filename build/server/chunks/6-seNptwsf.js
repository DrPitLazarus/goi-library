import { d as getPlayersFromFactionLeaders, e as getFactionLeaderHistoryForPlayer } from './db-CXJa_obt.js';
import { h as hidePcFromPlayerName } from './shared2-BSN17v0I.js';
import { e as error, r as redirect } from './index.js-kKVsl7iS.js';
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

//#region src/routes/(game-data)/faction-leaders/leader-history/[[id]]/+page.server.ts
var load = (async ({ params, url }) => {
	let title = "Leader History";
	let playerId = -1;
	if (params.id !== void 0 && params.id !== "") {
		if (!/^\d+$/.test(params.id)) error(404, "Bad parameter.");
		playerId = Number(params.id);
		if (!Number.isSafeInteger(playerId)) error(404, "Bad parameter.");
	}
	let history = null;
	let stats = { lifetime: {
		totalEffort: 0,
		timesAsLeader: 0,
		factionStats: []
	} };
	const search = url.searchParams.get("search") || "";
	let playerSearchResults = {};
	if (playerId < 0) {
		playerSearchResults = await getPlayersFromFactionLeaders(search);
		if (playerSearchResults.results.length === 1) redirect(303, `/faction-leaders/leader-history/${playerSearchResults.results[0].userId}`);
	} else history = await getFactionLeaderHistoryForPlayer(playerId);
	if (history && history.results.length > 0) {
		title = `Leader History: ${hidePcFromPlayerName(history.results[0].userName)}`;
		stats.lifetime = {
			totalEffort: history.results.reduce((acc, entry) => acc + entry.efforts, 0),
			timesAsLeader: history.results.length,
			factionStats: history.results.reduce((acc, entry) => {
				const existingFaction = acc.find((f) => f.factionId === entry.factionId);
				if (existingFaction) {
					existingFaction.timesAsLeader++;
					existingFaction.totalEffort += entry.efforts;
					existingFaction.topEffort = Math.max(existingFaction.topEffort, entry.efforts);
				} else acc.push({
					factionId: entry.factionId,
					timesAsLeader: 1,
					totalEffort: entry.efforts,
					topEffort: entry.efforts
				});
				return acc;
			}, []).sort((a, b) => b.totalEffort - a.totalEffort)
		};
	}
	return {
		title,
		breadcrumbs: [{
			name: "Faction Leaders",
			href: "/faction-leaders"
		}, {
			name: "Leader History",
			href: "/faction-leaders/leader-history"
		}],
		history,
		stats,
		playerSearchResults
	};
});

var _page_server_ts = /*#__PURE__*/Object.freeze({
	__proto__: null,
	load: load
});

const index = 6;
let component_cache;
const component = async () => component_cache ??= (await import('./_page.svelte-Cv-aKFx8.js')).default;
const server_id = "src/routes/(game-data)/faction-leaders/leader-history/[[id]]/+page.server.ts";
const imports = ["_app/immutable/nodes/6.DesAamdn.js","_app/immutable/chunks/mHZerpkT.js","_app/immutable/chunks/v0vJTIaS.js","_app/immutable/chunks/xihTtKlq.js","_app/immutable/chunks/Ds_MOfiB.js","_app/immutable/chunks/s4PYeHQA.js","_app/immutable/chunks/BbrVzu_d.js","_app/immutable/chunks/Dvl6UNvQ.js","_app/immutable/chunks/Df97xU8V.js","_app/immutable/chunks/DBh3F_GV.js","_app/immutable/chunks/02gndxIh.js","_app/immutable/chunks/C4l-TofK.js","_app/immutable/chunks/Cs4aMX4T.js"];
const stylesheets = [];
const fonts = [];

export { component, fonts, imports, index, _page_server_ts as server, server_id, stylesheets };
//# sourceMappingURL=6-seNptwsf.js.map
