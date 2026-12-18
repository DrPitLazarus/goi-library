import { r as resolveServerConfigVersion, s as setServerConfigCacheHeaders, u as getItemsByTypeForVersion, v as getEntityChangeTypesForVersion } from './db-CXJa_obt.js';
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

//#region src/routes/reference/profile-pictures/+page.server.ts
var load = (async ({ url, setHeaders }) => {
	const title = "Profile Pictures";
	const serverConfig = await resolveServerConfigVersion(url);
	setServerConfigCacheHeaders(setHeaders, serverConfig);
	const [items, changes] = serverConfig.selectedVersion ? await Promise.all([getItemsByTypeForVersion(serverConfig.selectedVersion.id, "PROFILE_PICTURE"), serverConfig.isInitialVersion ? Promise.resolve([]) : getEntityChangeTypesForVersion("Item", serverConfig.selectedVersion.id)]) : [[], []];
	const changesById = /* @__PURE__ */ new Map();
	for (const change of changes) if (change.changeType !== "removed") changesById.set(change.entityKey, change.changeType);
	const profilePictures = items.map((item) => ({
		name: item.Name,
		descriptionTextEn: item.DescriptionText?.En || "No description.",
		id: item.Id,
		changeType: changesById.get(String(item.Id)) ?? null
	}));
	return {
		title,
		breadcrumbs: [{
			name: title,
			href: url.pathname
		}],
		profilePictures,
		serverConfig
	};
});

var _page_server_ts = /*#__PURE__*/Object.freeze({
	__proto__: null,
	load: load
});

const index = 28;
let component_cache;
const component = async () => component_cache ??= (await import('./_page.svelte-Cwl9Ph1r.js')).default;
const server_id = "src/routes/reference/profile-pictures/+page.server.ts";
const imports = ["_app/immutable/nodes/28.BaeOqfCQ.js","_app/immutable/chunks/mHZerpkT.js","_app/immutable/chunks/xihTtKlq.js","_app/immutable/chunks/Ds_MOfiB.js","_app/immutable/chunks/v0vJTIaS.js","_app/immutable/chunks/CCbQJQOi.js","_app/immutable/chunks/Dvl6UNvQ.js","_app/immutable/chunks/02gndxIh.js","_app/immutable/chunks/BZuFke1b.js","_app/immutable/chunks/s4PYeHQA.js","_app/immutable/chunks/DBh3F_GV.js","_app/immutable/chunks/D4byKe2Z.js","_app/immutable/chunks/C-7go53I.js","_app/immutable/chunks/C-11gQMt.js","_app/immutable/chunks/C4l-TofK.js","_app/immutable/chunks/6AzwO2xp.js"];
const stylesheets = ["_app/immutable/assets/select.CV-KWLNP.css","_app/immutable/assets/28.Be1qGUE5.css"];
const fonts = [];

export { component, fonts, imports, index, _page_server_ts as server, server_id, stylesheets };
//# sourceMappingURL=28-Cf_iErCF.js.map
