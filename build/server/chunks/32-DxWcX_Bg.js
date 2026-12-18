import { B as getServerConfigVersionsSummary, R as REQUIRED_ENTITY_TYPES, A as compareServerConfigVersionsPage } from './db-CXJa_obt.js';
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

//#region src/routes/server-config/compare/+page.server.ts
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

var _page_server_ts = /*#__PURE__*/Object.freeze({
	__proto__: null,
	load: load
});

const index = 32;
let component_cache;
const component = async () => component_cache ??= (await import('./_page.svelte-CUPBSVF-.js')).default;
const server_id = "src/routes/server-config/compare/+page.server.ts";
const imports = ["_app/immutable/nodes/32.k3KATfjY.js","_app/immutable/chunks/mHZerpkT.js","_app/immutable/chunks/v0vJTIaS.js","_app/immutable/chunks/xihTtKlq.js","_app/immutable/chunks/Ds_MOfiB.js","_app/immutable/chunks/s4PYeHQA.js","_app/immutable/chunks/BbrVzu_d.js","_app/immutable/chunks/Dvl6UNvQ.js","_app/immutable/chunks/Df97xU8V.js","_app/immutable/chunks/DBh3F_GV.js","_app/immutable/chunks/02gndxIh.js","_app/immutable/chunks/D4byKe2Z.js","_app/immutable/chunks/C-7go53I.js","_app/immutable/chunks/C-11gQMt.js","_app/immutable/chunks/C4l-TofK.js","_app/immutable/chunks/CCbQJQOi.js","_app/immutable/chunks/B8As6gA7.js"];
const stylesheets = ["_app/immutable/assets/select.CV-KWLNP.css","_app/immutable/assets/FieldDiffTable.BD54xmJH.css"];
const fonts = [];

export { component, fonts, imports, index, _page_server_ts as server, server_id, stylesheets };
//# sourceMappingURL=32-DxWcX_Bg.js.map
