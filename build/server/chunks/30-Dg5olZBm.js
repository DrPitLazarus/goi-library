import { r as resolveServerConfigVersion, s as setServerConfigCacheHeaders, u as getItemsByTypeForVersion, y as getAvatarClassSettingsForVersion, v as getEntityChangeTypesForVersion } from './db-CXJa_obt.js';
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

//#region src/routes/reference/titles/+page.server.ts
var load = (async ({ url, setHeaders }) => {
	const title = "Titles";
	const serverConfig = await resolveServerConfigVersion(url);
	setServerConfigCacheHeaders(setHeaders, serverConfig);
	const [items, avatarClasses, itemChanges, classChanges] = serverConfig.selectedVersion ? await Promise.all([
		getItemsByTypeForVersion(serverConfig.selectedVersion.id, "TITLE"),
		getAvatarClassSettingsForVersion(serverConfig.selectedVersion.id),
		serverConfig.isInitialVersion ? Promise.resolve([]) : getEntityChangeTypesForVersion("Item", serverConfig.selectedVersion.id),
		serverConfig.isInitialVersion ? Promise.resolve([]) : getEntityChangeTypesForVersion("AvatarClassSetting", serverConfig.selectedVersion.id)
	]) : [
		[],
		[],
		[],
		[]
	];
	const itemChangesById = /* @__PURE__ */ new Map();
	for (const change of itemChanges) if (change.changeType !== "removed") itemChangesById.set(change.entityKey, change.changeType);
	const classChangesByKey = /* @__PURE__ */ new Map();
	for (const change of classChanges) if (change.changeType !== "removed") classChangesByKey.set(change.entityKey, change.changeType);
	const titles = items.map((item) => ({
		id: item.Id,
		name: item.Name,
		titleTextEn: item.TitleText?.En || "",
		changeType: itemChangesById.get(String(item.Id)) ?? null
	}));
	const titlesClass = [];
	const titlesClassSet = /* @__PURE__ */ new Set();
	for (const avatarClass of avatarClasses) {
		const classChangeType = classChangesByKey.get(avatarClass.Class) ?? null;
		for (const classTitle of avatarClass.Titles ?? []) {
			const titleText = classTitle.TitleText?.En || "";
			if (!titleText || titlesClassSet.has(titleText)) continue;
			titlesClassSet.add(titleText);
			titlesClass.push({
				class: classTitle.Class,
				title: titleText,
				changeType: classChangeType
			});
		}
	}
	return {
		title,
		breadcrumbs: [{
			name: title,
			href: url.pathname
		}],
		titles,
		titlesClass,
		serverConfig
	};
});

var _page_server_ts = /*#__PURE__*/Object.freeze({
	__proto__: null,
	load: load
});

const index = 30;
let component_cache;
const component = async () => component_cache ??= (await import('./_page.svelte-DTa6TFmL.js')).default;
const server_id = "src/routes/reference/titles/+page.server.ts";
const imports = ["_app/immutable/nodes/30.B_LvmKcQ.js","_app/immutable/chunks/mHZerpkT.js","_app/immutable/chunks/xihTtKlq.js","_app/immutable/chunks/Ds_MOfiB.js","_app/immutable/chunks/v0vJTIaS.js","_app/immutable/chunks/CCbQJQOi.js","_app/immutable/chunks/Dvl6UNvQ.js","_app/immutable/chunks/02gndxIh.js","_app/immutable/chunks/BZuFke1b.js","_app/immutable/chunks/s4PYeHQA.js","_app/immutable/chunks/DBh3F_GV.js","_app/immutable/chunks/D4byKe2Z.js","_app/immutable/chunks/C-7go53I.js","_app/immutable/chunks/C-11gQMt.js","_app/immutable/chunks/C4l-TofK.js"];
const stylesheets = ["_app/immutable/assets/select.CV-KWLNP.css","_app/immutable/assets/30.B9LHaivO.css"];
const fonts = [];

export { component, fonts, imports, index, _page_server_ts as server, server_id, stylesheets };
//# sourceMappingURL=30-Dg5olZBm.js.map
