import { p as getEntityChangeSummaryForVersion, v as resolveServerConfigVersion, y as setServerConfigCacheHeaders } from "../../../../chunks/game-data.js";
import { o as getShipModelsForVersion } from "../../../../chunks/server-config.js";
// src/routes/game-data/ship-models/+page.server.ts
var load = (async ({ url, setHeaders }) => {
	const title = "Ship Models";
	const serverConfig = await resolveServerConfigVersion(url);
	setServerConfigCacheHeaders(setHeaders, serverConfig);
	const selectedVersionId = serverConfig.selectedVersion?.id ?? null;
	const isLatestVersion = selectedVersionId !== null && selectedVersionId === serverConfig.latestVersion?.id;
	const [rawShips, changes] = selectedVersionId ? await Promise.all([getShipModelsForVersion(selectedVersionId, isLatestVersion), !serverConfig.isInitialVersion ? getEntityChangeSummaryForVersion("ShipModel", selectedVersionId) : Promise.resolve([])]) : [[], []];
	const changesById = /* @__PURE__ */ new Map();
	const removedShips = [];
	for (const change of changes) if (change.changeType === "removed") removedShips.push({
		id: change.entityKey,
		name: change.oldDisplayName || `ShipModel ${change.entityKey}`
	});
	else changesById.set(change.entityKey, change.changeType);
	const ships = rawShips.map((ship) => ({
		...ship,
		changeType: changesById.get(String(ship.id)) ?? null
	}));
	const rawCategory = url.searchParams.get("category");
	const categoryFilter = rawCategory === "player" || rawCategory === "npc" ? rawCategory : "all";
	const searchFilter = url.searchParams.get("q") ?? "";
	return {
		title,
		breadcrumbs: [{
			name: title,
			href: url.pathname
		}],
		ships,
		removedShips,
		categoryFilter,
		searchFilter,
		serverConfig
	};
});
export { load };

//# sourceMappingURL=_page.server.ts.js.map