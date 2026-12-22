import { v as resolveServerConfigVersion, y as setServerConfigCacheHeaders } from "./game-data.js";
import { a as getShipBuilderDataForVersion } from "./server-config.js";
import { c as encodeShipBuild, m as sanitizeShipBuild, s as decodeShipBuild } from "./ship-builder.js";
// src/lib/server/ship-builder-page.ts
async function loadShipBuilderPageData({ url, setHeaders, encodedOverride = null, versionIdOverride = null, shortCode = null }) {
	let versionUrl = url;
	if (!url.searchParams.get("v") && versionIdOverride !== null) {
		versionUrl = new URL(url.href);
		versionUrl.searchParams.set("v", String(versionIdOverride));
	}
	const serverConfig = await resolveServerConfigVersion(versionUrl);
	setServerConfigCacheHeaders(setHeaders, serverConfig);
	const selectedVersionId = serverConfig.selectedVersion?.id ?? null;
	const isLatestVersion = selectedVersionId !== null && selectedVersionId === serverConfig.latestVersion?.id;
	const { ships, guns, classSkillSlots, skillsByType } = selectedVersionId ? await getShipBuilderDataForVersion(selectedVersionId, isLatestVersion) : {
		ships: [],
		guns: [],
		classSkillSlots: {
			Pilot: [],
			Engineer: [],
			Gunner: []
		},
		skillsByType: {}
	};
	const rawEncoded = encodedOverride ?? url.searchParams.get("b");
	const decoded = decodeShipBuild(rawEncoded);
	const hasValidBuild = decoded !== null && typeof decoded.shipId === "number" && ships.some((s) => s.id === decoded.shipId);
	const initialBuild = sanitizeShipBuild(decoded, ships, guns, classSkillSlots, skillsByType);
	const title = hasValidBuild && initialBuild.name ? `${initialBuild.name} - Ship Builder` : "Ship Builder";
	let og = null;
	if (hasValidBuild) {
		const matchedShip = ships.find((s) => s.id === initialBuild.shipId) ?? null;
		const gunsById = new Map(guns.map((g) => [g.id, g]));
		const equippedGunNames = matchedShip ? matchedShip.gunSlots.map((_, idx) => {
			const gunId = initialBuild.guns[idx] ?? null;
			return gunId !== null ? gunsById.get(gunId)?.nameEn ?? null : null;
		}).filter((name) => name !== null) : [];
		const gunnerCount = initialBuild.crew.filter((c) => c.role === "Gunner").length;
		const engineerCount = initialBuild.crew.filter((c) => c.role === "Engineer").length;
		const crewParts = [];
		if (gunnerCount > 0) crewParts.push(`${gunnerCount} Gunner`);
		if (engineerCount > 0) crewParts.push(`${engineerCount} Engineer`);
		const ogDescParts = [];
		if (initialBuild.description.trim()) ogDescParts.push(initialBuild.description.trim());
		ogDescParts.push(equippedGunNames.length > 0 ? `Guns: ${equippedGunNames.join(", ")}` : "No guns equipped");
		if (crewParts.length > 0) ogDescParts.push(`Crew: ${crewParts.join(", ")}`);
		const ogParams = new URLSearchParams();
		if (initialBuild.shipId > 0) ogParams.set("b", encodeShipBuild(initialBuild));
		if (serverConfig.isHistoric && selectedVersionId !== null) ogParams.set("v", String(selectedVersionId));
		og = {
			title: matchedShip ? initialBuild.name.trim() ? `${initialBuild.name.trim()} (${matchedShip.nameEn})` : `${matchedShip.nameEn} Build` : "Ship Builder",
			description: ogDescParts.join(" ■ "),
			themeColor: initialBuild.mode === "pve" ? "#2F617F" : "#743535",
			imagePath: ogParams.size > 0 ? `/api/ship-builder/og.png?${ogParams.toString()}` : "/api/ship-builder/og.png"
		};
	}
	return {
		title,
		breadcrumbs: shortCode ? [{
			name: "Ship Builder",
			href: "/ship-builder"
		}, {
			name: shortCode,
			href: `/ship-builder/${shortCode}`
		}] : [{
			name: "Ship Builder",
			href: "/ship-builder"
		}],
		serverConfig,
		ships,
		guns,
		classSkillSlots,
		skillsByType,
		initialBuild,
		og,
		shortCode
	};
}
export { loadShipBuilderPageData as t };

//# sourceMappingURL=ship-builder-page.js.map