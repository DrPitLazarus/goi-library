import { r as resolveServerConfigVersion, s as setServerConfigCacheHeaders, x as getSkillConfigsRawForVersion, v as getEntityChangeTypesForVersion } from './db-CXJa_obt.js';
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

//#region src/routes/reference/equipment/+page.server.ts
var load = (async ({ url, setHeaders }) => {
	const title = "Equipment";
	const serverConfig = await resolveServerConfigVersion(url);
	setServerConfigCacheHeaders(setHeaders, serverConfig);
	const [skills, changes] = serverConfig.selectedVersion ? await Promise.all([getSkillConfigsRawForVersion(serverConfig.selectedVersion.id), serverConfig.isInitialVersion ? Promise.resolve([]) : getEntityChangeTypesForVersion("SkillConfig", serverConfig.selectedVersion.id)]) : [[], []];
	const changesById = /* @__PURE__ */ new Map();
	for (const change of changes) if (change.changeType !== "removed") changesById.set(change.entityKey, change.changeType);
	const equipment = skills.filter((item) => !item.Name.startsWith("ai") && !item.Name.startsWith("coop")).map((item) => ({
		nameTextEn: item.NameText?.En || "",
		descriptionTextEn: item.DescriptionText?.En || "No description.",
		id: Number(item.ActivationId),
		type: item.Type,
		changeType: changesById.get(String(item.ActivationId)) ?? null
	}));
	return {
		title,
		breadcrumbs: [{
			name: title,
			href: url.pathname
		}],
		equipment,
		serverConfig
	};
});

var _page_server_ts = /*#__PURE__*/Object.freeze({
	__proto__: null,
	load: load
});

const index = 26;
let component_cache;
const component = async () => component_cache ??= (await import('./_page.svelte-rqnQqEVq.js')).default;
const server_id = "src/routes/reference/equipment/+page.server.ts";
const imports = ["_app/immutable/nodes/26.CtsLAbj2.js","_app/immutable/chunks/mHZerpkT.js","_app/immutable/chunks/xihTtKlq.js","_app/immutable/chunks/Ds_MOfiB.js","_app/immutable/chunks/v0vJTIaS.js","_app/immutable/chunks/CCbQJQOi.js","_app/immutable/chunks/Dvl6UNvQ.js","_app/immutable/chunks/02gndxIh.js","_app/immutable/chunks/BZuFke1b.js","_app/immutable/chunks/s4PYeHQA.js","_app/immutable/chunks/DBh3F_GV.js","_app/immutable/chunks/D4byKe2Z.js","_app/immutable/chunks/C-7go53I.js","_app/immutable/chunks/C-11gQMt.js","_app/immutable/chunks/C4l-TofK.js"];
const stylesheets = ["_app/immutable/assets/select.CV-KWLNP.css","_app/immutable/assets/26.BwyJgHnA.css"];
const fonts = [];

export { component, fonts, imports, index, _page_server_ts as server, server_id, stylesheets };
//# sourceMappingURL=26-CcCRxR7S.js.map
