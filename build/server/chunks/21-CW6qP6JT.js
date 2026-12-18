import { r as resolveServerConfigVersion, s as setServerConfigCacheHeaders, o as getSkillsForVersion, k as getEntityChangesForVersion } from './db-CXJa_obt.js';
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

//#region src/routes/game-data/skills/+page.server.ts
var load = (async ({ url, setHeaders }) => {
	const title = "Skills";
	const serverConfig = await resolveServerConfigVersion(url);
	setServerConfigCacheHeaders(setHeaders, serverConfig);
	const [{ skillConfig: rawSkills, effects, specialAbilities, specialAbilitiesParams }, changes] = serverConfig.selectedVersion ? await Promise.all([getSkillsForVersion(serverConfig.selectedVersion.id), !serverConfig.isInitialVersion ? getEntityChangesForVersion("SkillConfig", serverConfig.selectedVersion.id) : Promise.resolve([])]) : [{
		skillConfig: [],
		effects: [],
		specialAbilities: [],
		specialAbilitiesParams: []
	}, []];
	const changesByKey = /* @__PURE__ */ new Map();
	const removedSkills = [];
	for (const change of changes) if (change.changeType === "removed") removedSkills.push({
		activationId: change.entityKey,
		name: change.oldData?.NameText?.En || change.oldData?.Name || `Skill ${change.entityKey}`
	});
	else changesByKey.set(change.entityKey, change.changeType);
	const skillConfig = rawSkills.map((skill) => ({
		...skill,
		changeType: changesByKey.get(String(skill.activationId)) ?? null
	}));
	return {
		title,
		breadcrumbs: [{
			name: title,
			href: url.pathname
		}],
		skillConfig,
		effects,
		specialAbilities,
		specialAbilitiesParams,
		removedSkills,
		serverConfig
	};
});

var _page_server_ts = /*#__PURE__*/Object.freeze({
	__proto__: null,
	load: load
});

const index = 21;
let component_cache;
const component = async () => component_cache ??= (await import('./_page.svelte-D3Y_L7nl.js')).default;
const server_id = "src/routes/game-data/skills/+page.server.ts";
const imports = ["_app/immutable/nodes/21.CfDPF5Nk.js","_app/immutable/chunks/mHZerpkT.js","_app/immutable/chunks/xihTtKlq.js","_app/immutable/chunks/Ds_MOfiB.js","_app/immutable/chunks/v0vJTIaS.js","_app/immutable/chunks/CCbQJQOi.js","_app/immutable/chunks/Dvl6UNvQ.js","_app/immutable/chunks/02gndxIh.js","_app/immutable/chunks/BZuFke1b.js","_app/immutable/chunks/s4PYeHQA.js","_app/immutable/chunks/DBh3F_GV.js","_app/immutable/chunks/D4byKe2Z.js","_app/immutable/chunks/C-7go53I.js","_app/immutable/chunks/C-11gQMt.js","_app/immutable/chunks/C4l-TofK.js"];
const stylesheets = ["_app/immutable/assets/select.CV-KWLNP.css","_app/immutable/assets/21.BQbhSsvP.css"];
const fonts = [];

export { component, fonts, imports, index, _page_server_ts as server, server_id, stylesheets };
//# sourceMappingURL=21-CW6qP6JT.js.map
