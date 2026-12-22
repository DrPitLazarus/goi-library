import { n as getDamageCalculatorDataForVersion, v as resolveServerConfigVersion, y as setServerConfigCacheHeaders } from "../../../chunks/game-data.js";
import "../../../chunks/server-config.js";
// src/routes/damage-calculator/+page.server.ts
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
export { load };

//# sourceMappingURL=_page.server.ts.js.map