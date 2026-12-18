import { r as resolveServerConfigVersion, s as setServerConfigCacheHeaders, t as getTextForVersion, k as getEntityChangesForVersion } from './db-CXJa_obt.js';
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

//#region src/routes/game-data/text/+page.server.ts
var load = (async ({ url, setHeaders }) => {
	const title = "Text";
	const serverConfig = await resolveServerConfigVersion(url);
	setServerConfigCacheHeaders(setHeaders, serverConfig);
	const [rawText, changes] = serverConfig.selectedVersion ? await Promise.all([getTextForVersion(serverConfig.selectedVersion.id), !serverConfig.isInitialVersion ? getEntityChangesForVersion("Text", serverConfig.selectedVersion.id) : Promise.resolve([])]) : [[], []];
	const changesByKey = /* @__PURE__ */ new Map();
	const removedText = [];
	for (const change of changes) {
		const previousEn = change.oldData && typeof change.oldData.En === "string" ? change.oldData.En : null;
		if (change.changeType === "removed") removedText.push({
			id: change.entityKey,
			key: change.oldData?.Key ?? "",
			previousEn
		});
		else changesByKey.set(change.entityKey, {
			changeType: change.changeType,
			previousEn
		});
	}
	const text = rawText.map((row) => {
		const change = changesByKey.get(String(row.id));
		return {
			id: row.id,
			key: row.key,
			en: row.en,
			changeType: change?.changeType ?? null,
			previousEn: change?.previousEn ?? null
		};
	});
	return {
		title,
		breadcrumbs: [{
			name: title,
			href: url.pathname
		}],
		text,
		removedText,
		serverConfig
	};
});

var _page_server_ts = /*#__PURE__*/Object.freeze({
	__proto__: null,
	load: load
});

const index = 23;
let component_cache;
const component = async () => component_cache ??= (await import('./_page.svelte-BeRejamG.js')).default;
const server_id = "src/routes/game-data/text/+page.server.ts";
const imports = ["_app/immutable/nodes/23.BK8pNrle.js","_app/immutable/chunks/mHZerpkT.js","_app/immutable/chunks/xihTtKlq.js","_app/immutable/chunks/Ds_MOfiB.js","_app/immutable/chunks/v0vJTIaS.js","_app/immutable/chunks/Df97xU8V.js","_app/immutable/chunks/Dvl6UNvQ.js","_app/immutable/chunks/DBh3F_GV.js","_app/immutable/chunks/02gndxIh.js","_app/immutable/chunks/CCbQJQOi.js","_app/immutable/chunks/BZuFke1b.js","_app/immutable/chunks/s4PYeHQA.js","_app/immutable/chunks/D4byKe2Z.js","_app/immutable/chunks/C-7go53I.js","_app/immutable/chunks/C-11gQMt.js","_app/immutable/chunks/C4l-TofK.js"];
const stylesheets = ["_app/immutable/assets/select.CV-KWLNP.css","_app/immutable/assets/23.BUcJBpDI.css"];
const fonts = [];

export { component, fonts, imports, index, _page_server_ts as server, server_id, stylesheets };
//# sourceMappingURL=23-Cl6kP5we.js.map
