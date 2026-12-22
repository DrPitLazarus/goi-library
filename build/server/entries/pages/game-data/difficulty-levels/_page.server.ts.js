import { h as getEntityChangesForVersion, r as getDifficultyLevelsForVersion, v as resolveServerConfigVersion, y as setServerConfigCacheHeaders } from "../../../../chunks/game-data.js";
import "../../../../chunks/server-config.js";
// src/routes/game-data/difficulty-levels/+page.server.ts
var load = (async ({ url, setHeaders }) => {
	const title = "Difficulty Levels";
	const serverConfig = await resolveServerConfigVersion(url);
	setServerConfigCacheHeaders(setHeaders, serverConfig);
	const [{ difficultyLevels: rawLevels, difficultyLevelsModifiers }, changes] = serverConfig.selectedVersion ? await Promise.all([getDifficultyLevelsForVersion(serverConfig.selectedVersion.id), !serverConfig.isInitialVersion ? getEntityChangesForVersion("DifficultyLevel", serverConfig.selectedVersion.id) : Promise.resolve([])]) : [{
		difficultyLevels: [],
		difficultyLevelsModifiers: []
	}, []];
	const changesByKey = /* @__PURE__ */ new Map();
	const removedDifficultyLevels = [];
	for (const change of changes) if (change.changeType === "removed") removedDifficultyLevels.push({
		id: change.entityKey,
		name: change.oldData?.Name ?? `ID ${change.entityKey}`
	});
	else changesByKey.set(change.entityKey, change.changeType);
	const difficultyLevels = rawLevels.map((level) => ({
		...level,
		changeType: changesByKey.get(String(level.id)) ?? null
	}));
	return {
		title,
		breadcrumbs: [{
			name: title,
			href: url.pathname
		}],
		difficultyLevels,
		difficultyLevelsModifiers,
		removedDifficultyLevels,
		serverConfig
	};
});
export { load };

//# sourceMappingURL=_page.server.ts.js.map