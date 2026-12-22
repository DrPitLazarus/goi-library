import { i as getFactionLeaderHistoryForPlayer, o as getPlayersFromFactionLeaders } from "../../../../../../chunks/db.js";
import { r as redirect, t as error } from "../../../../../../chunks/exports.js";
import { s as hidePcFromPlayerName } from "../../../../../../chunks/shared2.js";
// src/routes/(game-data)/faction-leaders/leader-history/[[id]]/+page.server.ts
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
export { load };

//# sourceMappingURL=_page.server.ts.js.map