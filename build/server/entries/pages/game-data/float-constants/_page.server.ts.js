import { h as getEntityChangesForVersion, i as getFloatConstantsForVersion, v as resolveServerConfigVersion, y as setServerConfigCacheHeaders } from "../../../../chunks/game-data.js";
import "../../../../chunks/server-config.js";
// src/routes/game-data/float-constants/+page.server.ts
var load = (async ({ url, setHeaders }) => {
	const title = "Float Constants";
	const serverConfig = await resolveServerConfigVersion(url);
	setServerConfigCacheHeaders(setHeaders, serverConfig);
	const isInitialVersion = serverConfig.isInitialVersion;
	const [rawFloatConstants, changes] = serverConfig.selectedVersion ? await Promise.all([getFloatConstantsForVersion(serverConfig.selectedVersion.id), !isInitialVersion ? getEntityChangesForVersion("FloatConstant", serverConfig.selectedVersion.id) : Promise.resolve([])]) : [[], []];
	const changesByKey = /* @__PURE__ */ new Map();
	const removedFloatConstants = [];
	for (const change of changes) {
		const previousValue = change.oldData && change.oldData.Value !== void 0 ? Number(change.oldData.Value) : null;
		if (change.changeType === "removed") removedFloatConstants.push({
			key: change.entityKey,
			previousValue
		});
		else changesByKey.set(change.entityKey, {
			changeType: change.changeType,
			previousValue
		});
	}
	removedFloatConstants.sort((a, b) => a.key.localeCompare(b.key));
	const floatConstants = rawFloatConstants.map((row) => {
		const change = changesByKey.get(row.key);
		return {
			key: row.key,
			value: row.value,
			changeType: change?.changeType ?? null,
			previousValue: change?.previousValue ?? null
		};
	});
	return {
		title,
		breadcrumbs: [{
			name: title,
			href: url.pathname
		}],
		floatConstants,
		removedFloatConstants,
		isInitialVersion,
		serverConfig
	};
});
export { load };

//# sourceMappingURL=_page.server.ts.js.map