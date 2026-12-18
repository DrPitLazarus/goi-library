import { r as resolveServerConfigVersion, s as setServerConfigCacheHeaders, m as getShipModelsForVersion, n as getEntityChangeSummaryForVersion } from './db-CXJa_obt.js';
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

//#region src/routes/game-data/ship-models/+page.server.ts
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

var _page_server_ts = /*#__PURE__*/Object.freeze({
	__proto__: null,
	load: load
});

const index = 20;
let component_cache;
const component = async () => component_cache ??= (await import('./_page.svelte-D4pduG1I.js')).default;
const server_id = "src/routes/game-data/ship-models/+page.server.ts";
const imports = ["_app/immutable/nodes/20.CwKiP5JB.js","_app/immutable/chunks/mHZerpkT.js","_app/immutable/chunks/v0vJTIaS.js","_app/immutable/chunks/xihTtKlq.js","_app/immutable/chunks/Ds_MOfiB.js","_app/immutable/chunks/BbrVzu_d.js","_app/immutable/chunks/Dvl6UNvQ.js","_app/immutable/chunks/Df97xU8V.js","_app/immutable/chunks/DBh3F_GV.js","_app/immutable/chunks/02gndxIh.js","_app/immutable/chunks/C4l-TofK.js","_app/immutable/chunks/CCbQJQOi.js","_app/immutable/chunks/BZuFke1b.js","_app/immutable/chunks/s4PYeHQA.js","_app/immutable/chunks/D4byKe2Z.js","_app/immutable/chunks/C-7go53I.js","_app/immutable/chunks/C-11gQMt.js"];
const stylesheets = ["_app/immutable/assets/select.CV-KWLNP.css","_app/immutable/assets/20.E7DmePRJ.css"];
const fonts = [];

export { component, fonts, imports, index, _page_server_ts as server, server_id, stylesheets };
//# sourceMappingURL=20-D3dLduKi.js.map
