import { h as getEntityChangesForVersion, u as getSkillsForVersion, v as resolveServerConfigVersion, y as setServerConfigCacheHeaders } from "../../../../chunks/game-data.js";
import "../../../../chunks/server-config.js";
// src/routes/game-data/skills/+page.server.ts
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
export { load };

//# sourceMappingURL=_page.server.ts.js.map