import { t as error } from "../../../../chunks/exports.js";
import { g as getServerConfigVersionsSummary } from "../../../../chunks/game-data.js";
import { t as compareServerConfigVersionsPage, u as REQUIRED_ENTITY_TYPES } from "../../../../chunks/server-config.js";
// src/routes/server-config/compare/+page.server.ts
var load = (async ({ url }) => {
	const title = "Compare Server Config Versions";
	const versions = await getServerConfigVersionsSummary();
	const entityTypes = [...REQUIRED_ENTITY_TYPES].sort();
	if (versions.length === 0) return {
		title,
		breadcrumbs: [{
			name: "Server Config",
			href: "/server-config"
		}, {
			name: "Compare",
			href: url.pathname
		}],
		versions,
		fromId: null,
		toId: null,
		entityTypeFilter: "",
		changeTypeFilter: "all",
		searchFilter: "",
		entityTypes,
		diffs: [],
		summary: {},
		totalFilteredCount: 0,
		totalDiffCount: 0
	};
	const defaultToId = versions[0].id;
	const defaultFromId = versions.length > 1 ? versions[1].id : versions[0].id;
	const parseVersionParam = (paramName, fallback) => {
		const raw = url.searchParams.get(paramName);
		if (raw === null || raw === "") return fallback;
		if (!/^[1-9]\d*$/.test(raw)) error(404, `Invalid "${paramName}" version.`);
		const id = Number(raw);
		if (!versions.some((v) => v.id === id)) error(404, `Version ${id} not found.`);
		return id;
	};
	const fromId = parseVersionParam("from", defaultFromId);
	const toId = parseVersionParam("to", defaultToId);
	const entityTypeFilter = url.searchParams.get("type") ?? "";
	const rawChangeType = url.searchParams.get("changeType");
	const changeTypeFilter = rawChangeType === "added" || rawChangeType === "modified" || rawChangeType === "removed" ? rawChangeType : "all";
	const searchFilter = url.searchParams.get("q") ?? "";
	const { diffs, summary, totalFilteredCount, totalDiffCount } = await compareServerConfigVersionsPage({
		fromVersionId: fromId,
		toVersionId: toId,
		entityType: entityTypeFilter || void 0,
		changeType: changeTypeFilter,
		search: searchFilter || void 0,
		offset: 0,
		limit: 50,
		includeSummary: true
	});
	return {
		title,
		breadcrumbs: [{
			name: "Server Config",
			href: "/server-config"
		}, {
			name: "Compare",
			href: url.pathname
		}],
		versions,
		fromId,
		toId,
		entityTypeFilter,
		changeTypeFilter,
		searchFilter,
		entityTypes,
		diffs,
		summary: summary ?? {},
		totalFilteredCount,
		totalDiffCount
	};
});
export { load };

//# sourceMappingURL=_page.server.ts.js.map