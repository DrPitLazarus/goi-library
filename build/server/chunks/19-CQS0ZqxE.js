import { r as resolveServerConfigVersion, s as setServerConfigCacheHeaders, l as getFloatConstantsForVersion, k as getEntityChangesForVersion } from './db-CXJa_obt.js';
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

//#region src/routes/game-data/float-constants/+page.server.ts
var load = (async ({ url, setHeaders }) => {
	const title = "Float Constants";
	const serverConfig = await resolveServerConfigVersion(url);
	setServerConfigCacheHeaders(setHeaders, serverConfig);
	const isInitialVersion = serverConfig.isInitialVersion;
	const [rawFloatConstants, changes] = serverConfig.selectedVersion ? await Promise.all([getFloatConstantsForVersion(serverConfig.selectedVersion.id), !isInitialVersion ? getEntityChangesForVersion("FloatConstant", serverConfig.selectedVersion.id) : Promise.resolve([])]) : [[], []];
	const changesByKey = /* @__PURE__ */ new Map();
	const removedFloatConstants = [];
	for (const change of changes) {
		const previousValue = change.oldData && change.oldData.Value !== void 0 ? Number(change.oldData.Value) : null;
		if (change.changeType === "removed") removedFloatConstants.push({
			key: change.entityKey,
			previousValue
		});
		else changesByKey.set(change.entityKey, {
			changeType: change.changeType,
			previousValue
		});
	}
	removedFloatConstants.sort((a, b) => a.key.localeCompare(b.key));
	const floatConstants = rawFloatConstants.map((row) => {
		const change = changesByKey.get(row.key);
		return {
			key: row.key,
			value: row.value,
			changeType: change?.changeType ?? null,
			previousValue: change?.previousValue ?? null
		};
	});
	return {
		title,
		breadcrumbs: [{
			name: title,
			href: url.pathname
		}],
		floatConstants,
		removedFloatConstants,
		isInitialVersion,
		serverConfig
	};
});

var _page_server_ts = /*#__PURE__*/Object.freeze({
	__proto__: null,
	load: load
});

const index = 19;
let component_cache;
const component = async () => component_cache ??= (await import('./_page.svelte-Gv9-Itek.js')).default;
const server_id = "src/routes/game-data/float-constants/+page.server.ts";
const imports = ["_app/immutable/nodes/19.Bi0uDhHN.js","_app/immutable/chunks/mHZerpkT.js","_app/immutable/chunks/xihTtKlq.js","_app/immutable/chunks/Ds_MOfiB.js","_app/immutable/chunks/v0vJTIaS.js","_app/immutable/chunks/CCbQJQOi.js","_app/immutable/chunks/Dvl6UNvQ.js","_app/immutable/chunks/02gndxIh.js","_app/immutable/chunks/BZuFke1b.js","_app/immutable/chunks/s4PYeHQA.js","_app/immutable/chunks/DBh3F_GV.js","_app/immutable/chunks/D4byKe2Z.js","_app/immutable/chunks/C-7go53I.js","_app/immutable/chunks/C-11gQMt.js","_app/immutable/chunks/C4l-TofK.js"];
const stylesheets = ["_app/immutable/assets/select.CV-KWLNP.css","_app/immutable/assets/19.BMIIl13b.css"];
const fonts = [];

export { component, fonts, imports, index, _page_server_ts as server, server_id, stylesheets };
//# sourceMappingURL=19-CQS0ZqxE.js.map
