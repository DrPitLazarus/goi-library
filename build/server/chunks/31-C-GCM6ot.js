import { z as listServerConfigVersions, A as compareServerConfigVersionsPage } from './db-CXJa_obt.js';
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

//#region src/routes/server-config/+page.server.ts
var load = (async ({ url }) => {
	const title = "Server Config Versions";
	const versions = await listServerConfigVersions();
	let selectedVersion = versions[0] ?? null;
	const vParam = url.searchParams.get("v");
	if (vParam !== null && vParam !== "") {
		if (!/^[1-9]\d*$/.test(vParam)) error(404, "Invalid server config version.");
		const matched = versions.find((v) => v.id === Number(vParam));
		if (!matched) error(404, "Server config version not found.");
		selectedVersion = matched;
	}
	const latestVersionId = versions[0]?.id ?? null;
	const initialVersionId = versions[versions.length - 1]?.id ?? null;
	const isInitialVersion = selectedVersion !== null && selectedVersion.id === initialVersionId;
	const selectedIndex = selectedVersion ? versions.findIndex((v) => v.id === selectedVersion.id) : -1;
	const prevVersionId = selectedIndex >= 0 && selectedIndex + 1 < versions.length ? versions[selectedIndex + 1].id : null;
	const entityTypeFilter = url.searchParams.get("type") ?? "";
	const rawChangeType = url.searchParams.get("changeType");
	const changeTypeFilter = rawChangeType === "added" || rawChangeType === "modified" || rawChangeType === "removed" ? rawChangeType : "all";
	const pageResult = selectedVersion && !isInitialVersion && prevVersionId !== null ? await compareServerConfigVersionsPage({
		fromVersionId: prevVersionId,
		toVersionId: selectedVersion.id,
		entityType: entityTypeFilter || void 0,
		changeType: changeTypeFilter,
		offset: 0,
		limit: 50,
		includeSummary: false
	}) : {
		diffs: [],
		totalFilteredCount: 0};
	const availableEntityTypes = selectedVersion ? Object.keys(selectedVersion.entityCounts).sort() : [];
	return {
		title,
		breadcrumbs: [{
			name: title,
			href: url.pathname
		}],
		versions,
		selectedVersion,
		prevVersionId,
		latestVersionId,
		isInitialVersion,
		entityTypeFilter,
		changeTypeFilter,
		availableEntityTypes,
		changelog: pageResult.diffs,
		totalFilteredCount: pageResult.totalFilteredCount
	};
});

var _page_server_ts = /*#__PURE__*/Object.freeze({
	__proto__: null,
	load: load
});

const index = 31;
let component_cache;
const component = async () => component_cache ??= (await import('./_page.svelte-Ba0QC2WJ.js')).default;
const server_id = "src/routes/server-config/+page.server.ts";
const imports = ["_app/immutable/nodes/31.BNx0w2Vx.js","_app/immutable/chunks/mHZerpkT.js","_app/immutable/chunks/v0vJTIaS.js","_app/immutable/chunks/xihTtKlq.js","_app/immutable/chunks/Ds_MOfiB.js","_app/immutable/chunks/s4PYeHQA.js","_app/immutable/chunks/BbrVzu_d.js","_app/immutable/chunks/Dvl6UNvQ.js","_app/immutable/chunks/DBh3F_GV.js","_app/immutable/chunks/02gndxIh.js","_app/immutable/chunks/D4byKe2Z.js","_app/immutable/chunks/C-7go53I.js","_app/immutable/chunks/C-11gQMt.js","_app/immutable/chunks/C4l-TofK.js","_app/immutable/chunks/CCbQJQOi.js","_app/immutable/chunks/B8As6gA7.js"];
const stylesheets = ["_app/immutable/assets/select.CV-KWLNP.css","_app/immutable/assets/FieldDiffTable.BD54xmJH.css","_app/immutable/assets/31.C5rVkGFH.css"];
const fonts = [];

export { component, fonts, imports, index, _page_server_ts as server, server_id, stylesheets };
//# sourceMappingURL=31-C-GCM6ot.js.map
