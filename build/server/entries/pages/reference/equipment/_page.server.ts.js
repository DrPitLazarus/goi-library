import { l as getSkillConfigsRawForVersion, m as getEntityChangeTypesForVersion, v as resolveServerConfigVersion, y as setServerConfigCacheHeaders } from "../../../../chunks/game-data.js";
import "../../../../chunks/server-config.js";
// src/routes/reference/equipment/+page.server.ts
var load = (async ({ url, setHeaders }) => {
	const title = "Equipment";
	const serverConfig = await resolveServerConfigVersion(url);
	setServerConfigCacheHeaders(setHeaders, serverConfig);
	const [skills, changes] = serverConfig.selectedVersion ? await Promise.all([getSkillConfigsRawForVersion(serverConfig.selectedVersion.id), serverConfig.isInitialVersion ? Promise.resolve([]) : getEntityChangeTypesForVersion("SkillConfig", serverConfig.selectedVersion.id)]) : [[], []];
	const changesById = /* @__PURE__ */ new Map();
	for (const change of changes) if (change.changeType !== "removed") changesById.set(change.entityKey, change.changeType);
	const equipment = skills.filter((item) => !item.Name.startsWith("ai") && !item.Name.startsWith("coop")).map((item) => {
		const effects = (item.Effects ?? []).filter((eff) => Number(eff.UnlockLevel) === 0).map((eff) => ({
			type: eff.Type,
			duration: Number(eff.Duration),
			strength: Number(eff.Strength)
		})).sort((a, b) => a.type.localeCompare(b.type));
		const specialAbility = item.SpecialAbility != null ? {
			duration: Number(item.SpecialAbility.Duration),
			cooldownTime: Number(item.SpecialAbility.CooldownTime),
			shipwideDisplay: Boolean(item.SpecialAbility.ShipwideDisplay),
			params: Object.entries(item.SpecialAbility.Params ?? {}).map(([key, value]) => ({
				key,
				value: value === null || value === void 0 ? "" : String(value)
			}))
		} : null;
		return {
			nameTextEn: item.NameText?.En || "",
			descriptionTextEn: item.DescriptionText?.En || "No description.",
			id: Number(item.ActivationId),
			type: item.Type,
			changeType: changesById.get(String(item.ActivationId)) ?? null,
			effects,
			specialAbility
		};
	});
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
export { load };

//# sourceMappingURL=_page.server.ts.js.map