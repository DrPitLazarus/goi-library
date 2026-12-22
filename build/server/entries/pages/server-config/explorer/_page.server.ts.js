import { v as resolveServerConfigVersion, y as setServerConfigCacheHeaders } from "../../../../chunks/game-data.js";
import { i as listEntitySummariesForVersion, n as getEntityDetailWithHistory, r as getVersionEntityCounts, u as REQUIRED_ENTITY_TYPES } from "../../../../chunks/server-config.js";
// src/routes/server-config/explorer/+page.server.ts
var load = (async ({ url, setHeaders }) => {
	const title = "Entity Explorer";
	const serverConfig = await resolveServerConfigVersion(url);
	setServerConfigCacheHeaders(setHeaders, serverConfig);
	let entityCounts = {};
	let availableEntityTypes = [...REQUIRED_ENTITY_TYPES].sort();
	if (serverConfig.selectedVersion) {
		entityCounts = await getVersionEntityCounts(serverConfig.selectedVersion.id);
		const keys = Object.keys(entityCounts).sort();
		if (keys.length > 0) availableEntityTypes = keys;
	}
	const selectedType = (url.searchParams.get("type") ?? "") || availableEntityTypes[0] || "";
	const selectedKey = url.searchParams.get("key") ?? "";
	let summaries = [];
	let entityDetail = null;
	if (serverConfig.selectedVersion && selectedType) {
		if (selectedKey) entityDetail = await getEntityDetailWithHistory(selectedType, selectedKey, serverConfig.selectedVersion.id);
		else summaries = await listEntitySummariesForVersion(selectedType, serverConfig.selectedVersion.id);
	}
	return {
		title,
		breadcrumbs: [{
			name: "Server Config",
			href: "/server-config"
		}, {
			name: "Explorer",
			href: url.pathname
		}],
		serverConfig,
		entityCounts,
		availableEntityTypes,
		selectedType,
		selectedKey,
		summaries,
		entityDetail
	};
});
export { load };

//# sourceMappingURL=_page.server.ts.js.map