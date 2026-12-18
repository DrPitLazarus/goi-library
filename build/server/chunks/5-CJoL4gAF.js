import { b as getFactionEffortFromFactionLeadersWeekly, c as getFactionEffortFromFactionLeaders } from './db-CXJa_obt.js';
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

//#region src/routes/(game-data)/faction-leaders/faction-effort/+page.server.ts
var load = (async () => {
	return {
		title: "Faction Effort",
		breadcrumbs: [{
			name: "Faction Leaders",
			href: "/faction-leaders"
		}, {
			name: "Faction Effort",
			href: "/faction-leaders/faction-effort"
		}],
		factionEfforts: await getFactionEffortFromFactionLeaders(),
		weeklyEffort: await getFactionEffortFromFactionLeadersWeekly()
	};
});

var _page_server_ts = /*#__PURE__*/Object.freeze({
	__proto__: null,
	load: load
});

const index = 5;
let component_cache;
const component = async () => component_cache ??= (await import('./_page.svelte-HYrJV_t-.js')).default;
const server_id = "src/routes/(game-data)/faction-leaders/faction-effort/+page.server.ts";
const imports = ["_app/immutable/nodes/5.CNoW0deo.js","_app/immutable/chunks/mHZerpkT.js","_app/immutable/chunks/xihTtKlq.js","_app/immutable/chunks/s4PYeHQA.js","_app/immutable/chunks/BbrVzu_d.js","_app/immutable/chunks/Dvl6UNvQ.js","_app/immutable/chunks/Cs4aMX4T.js"];
const stylesheets = [];
const fonts = [];

export { component, fonts, imports, index, _page_server_ts as server, server_id, stylesheets };
//# sourceMappingURL=5-CJoL4gAF.js.map
