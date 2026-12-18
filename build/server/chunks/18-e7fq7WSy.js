import { r as resolveServerConfigVersion, s as setServerConfigCacheHeaders, j as getDifficultyLevelsForVersion, k as getEntityChangesForVersion } from './db-CXJa_obt.js';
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

//#region src/routes/game-data/difficulty-levels/+page.server.ts
var load = (async ({ url, setHeaders }) => {
	const title = "Difficulty Levels";
	const serverConfig = await resolveServerConfigVersion(url);
	setServerConfigCacheHeaders(setHeaders, serverConfig);
	const [{ difficultyLevels: rawLevels, difficultyLevelsModifiers }, changes] = serverConfig.selectedVersion ? await Promise.all([getDifficultyLevelsForVersion(serverConfig.selectedVersion.id), !serverConfig.isInitialVersion ? getEntityChangesForVersion("DifficultyLevel", serverConfig.selectedVersion.id) : Promise.resolve([])]) : [{
		difficultyLevels: [],
		difficultyLevelsModifiers: []
	}, []];
	const changesByKey = /* @__PURE__ */ new Map();
	const removedDifficultyLevels = [];
	for (const change of changes) if (change.changeType === "removed") removedDifficultyLevels.push({
		id: change.entityKey,
		name: change.oldData?.Name ?? `ID ${change.entityKey}`
	});
	else changesByKey.set(change.entityKey, change.changeType);
	const difficultyLevels = rawLevels.map((level) => ({
		...level,
		changeType: changesByKey.get(String(level.id)) ?? null
	}));
	return {
		title,
		breadcrumbs: [{
			name: title,
			href: url.pathname
		}],
		difficultyLevels,
		difficultyLevelsModifiers,
		removedDifficultyLevels,
		serverConfig
	};
});

var _page_server_ts = /*#__PURE__*/Object.freeze({
	__proto__: null,
	load: load
});

const index = 18;
let component_cache;
const component = async () => component_cache ??= (await import('./_page.svelte-Bck8ukD7.js')).default;
const server_id = "src/routes/game-data/difficulty-levels/+page.server.ts";
const imports = ["_app/immutable/nodes/18.B2-PX6xn.js","_app/immutable/chunks/mHZerpkT.js","_app/immutable/chunks/xihTtKlq.js","_app/immutable/chunks/Ds_MOfiB.js","_app/immutable/chunks/v0vJTIaS.js","_app/immutable/chunks/CCbQJQOi.js","_app/immutable/chunks/Dvl6UNvQ.js","_app/immutable/chunks/02gndxIh.js","_app/immutable/chunks/BZuFke1b.js","_app/immutable/chunks/s4PYeHQA.js","_app/immutable/chunks/DBh3F_GV.js","_app/immutable/chunks/D4byKe2Z.js","_app/immutable/chunks/C-7go53I.js","_app/immutable/chunks/C-11gQMt.js","_app/immutable/chunks/C4l-TofK.js"];
const stylesheets = ["_app/immutable/assets/select.CV-KWLNP.css","_app/immutable/assets/18.uHh0VOLX.css"];
const fonts = [];

export { component, fonts, imports, index, _page_server_ts as server, server_id, stylesheets };
//# sourceMappingURL=18-e7fq7WSy.js.map
