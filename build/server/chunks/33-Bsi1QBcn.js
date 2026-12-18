import { r as resolveServerConfigVersion, s as setServerConfigCacheHeaders, R as REQUIRED_ENTITY_TYPES, C as getVersionEntityCounts, D as getEntityDetailWithHistory, E as listEntitySummariesForVersion } from './db-CXJa_obt.js';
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

//#region src/routes/server-config/explorer/+page.server.ts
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
	if (serverConfig.selectedVersion && selectedType) if (selectedKey) entityDetail = await getEntityDetailWithHistory(selectedType, selectedKey, serverConfig.selectedVersion.id);
	else summaries = await listEntitySummariesForVersion(selectedType, serverConfig.selectedVersion.id);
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

var _page_server_ts = /*#__PURE__*/Object.freeze({
	__proto__: null,
	load: load
});

const index = 33;
let component_cache;
const component = async () => component_cache ??= (await import('./_page.svelte-8JcVWp6B.js')).default;
const server_id = "src/routes/server-config/explorer/+page.server.ts";
const imports = ["_app/immutable/nodes/33.CJ3CCCW-.js","_app/immutable/chunks/mHZerpkT.js","_app/immutable/chunks/v0vJTIaS.js","_app/immutable/chunks/xihTtKlq.js","_app/immutable/chunks/Ds_MOfiB.js","_app/immutable/chunks/s4PYeHQA.js","_app/immutable/chunks/BbrVzu_d.js","_app/immutable/chunks/Dvl6UNvQ.js","_app/immutable/chunks/Df97xU8V.js","_app/immutable/chunks/DBh3F_GV.js","_app/immutable/chunks/02gndxIh.js","_app/immutable/chunks/D4byKe2Z.js","_app/immutable/chunks/C-7go53I.js","_app/immutable/chunks/C-11gQMt.js","_app/immutable/chunks/C4l-TofK.js","_app/immutable/chunks/CCbQJQOi.js","_app/immutable/chunks/BZuFke1b.js","_app/immutable/chunks/B8As6gA7.js"];
const stylesheets = ["_app/immutable/assets/select.CV-KWLNP.css","_app/immutable/assets/FieldDiffTable.BD54xmJH.css","_app/immutable/assets/33.B4NWUQw-.css"];
const fonts = [];

export { component, fonts, imports, index, _page_server_ts as server, server_id, stylesheets };
//# sourceMappingURL=33-Bsi1QBcn.js.map
