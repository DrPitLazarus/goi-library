import { r as resolveServerConfigVersion, s as setServerConfigCacheHeaders, i as getDamageCalculatorDataForVersion } from './db-CXJa_obt.js';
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

//#region src/routes/damage-calculator/+page.server.ts
function parsePositiveInt(raw) {
	if (!raw || !/^[1-9]\d*$/.test(raw)) return null;
	return Number(raw);
}
var load = (async ({ url, setHeaders }) => {
	const title = "Damage Calculator";
	const serverConfig = await resolveServerConfigVersion(url);
	setServerConfigCacheHeaders(setHeaders, serverConfig);
	const selectedVersionId = serverConfig.selectedVersion?.id ?? null;
	const isLatestVersion = selectedVersionId !== null && selectedVersionId === serverConfig.latestVersion?.id;
	const { guns, ammoTypes } = selectedVersionId ? await getDamageCalculatorDataForVersion(selectedVersionId, isLatestVersion) : {
		guns: [],
		ammoTypes: []
	};
	const rawScope = url.searchParams.get("scope");
	const parsedGunId = parsePositiveInt(url.searchParams.get("gun"));
	const matchedGun = parsedGunId !== null ? guns.find((g) => g.id === parsedGunId) : void 0;
	const initialScope = rawScope === "all" || rawScope !== "player" && matchedGun && !matchedGun.isPlayerGun ? "all" : "player";
	const defaultGun = guns.find((g) => g.isPlayerGun) ?? guns[0] ?? null;
	const initialGunId = matchedGun?.id ?? defaultGun?.id ?? null;
	const parsedAmmoId = parsePositiveInt(url.searchParams.get("ammo"));
	const initialAmmoId = (parsedAmmoId !== null ? ammoTypes.find((a) => a.activationId === parsedAmmoId) : void 0)?.activationId ?? null;
	const initialBuff = url.searchParams.get("buff") === "1";
	return {
		title,
		breadcrumbs: [{
			name: title,
			href: url.pathname
		}],
		guns,
		ammoTypes,
		initialGunId,
		initialAmmoId,
		initialScope,
		initialBuff,
		serverConfig
	};
});

var _page_server_ts = /*#__PURE__*/Object.freeze({
	__proto__: null,
	load: load
});

const index = 17;
let component_cache;
const component = async () => component_cache ??= (await import('./_page.svelte-CnVf2l9V.js')).default;
const server_id = "src/routes/damage-calculator/+page.server.ts";
const imports = ["_app/immutable/nodes/17.DqQF8sMT.js","_app/immutable/chunks/mHZerpkT.js","_app/immutable/chunks/v0vJTIaS.js","_app/immutable/chunks/xihTtKlq.js","_app/immutable/chunks/Ds_MOfiB.js","_app/immutable/chunks/BbrVzu_d.js","_app/immutable/chunks/Dvl6UNvQ.js","_app/immutable/chunks/Df97xU8V.js","_app/immutable/chunks/DBh3F_GV.js","_app/immutable/chunks/02gndxIh.js","_app/immutable/chunks/D4byKe2Z.js","_app/immutable/chunks/C-7go53I.js","_app/immutable/chunks/C-11gQMt.js","_app/immutable/chunks/C84bf1JT.js","_app/immutable/chunks/C4l-TofK.js","_app/immutable/chunks/CCbQJQOi.js","_app/immutable/chunks/Cs4aMX4T.js","_app/immutable/chunks/BZuFke1b.js","_app/immutable/chunks/s4PYeHQA.js"];
const stylesheets = ["_app/immutable/assets/select.CV-KWLNP.css"];
const fonts = [];

export { component, fonts, imports, index, _page_server_ts as server, server_id, stylesheets };
//# sourceMappingURL=17-Dv4gVCp2.js.map
