import { d as getSystemConfigurationForVersion, h as getEntityChangesForVersion, v as resolveServerConfigVersion, y as setServerConfigCacheHeaders } from "../../../../chunks/game-data.js";
import "../../../../chunks/server-config.js";
// src/routes/game-data/system-configuration/+page.server.ts
var load = (async ({ url, setHeaders }) => {
	const title = "System Configuration";
	const serverConfig = await resolveServerConfigVersion(url);
	setServerConfigCacheHeaders(setHeaders, serverConfig);
	const [rawSystemConfiguration, changes] = serverConfig.selectedVersion ? await Promise.all([getSystemConfigurationForVersion(serverConfig.selectedVersion.id), !serverConfig.isInitialVersion ? getEntityChangesForVersion("SystemConfiguration", serverConfig.selectedVersion.id) : Promise.resolve([])]) : [[], []];
	const changesByKey = /* @__PURE__ */ new Map();
	const removedSystemConfiguration = [];
	for (const change of changes) {
		const previousValue = change.oldData && change.oldData.Value !== void 0 && change.oldData.Value !== null ? String(change.oldData.Value) : null;
		if (change.changeType === "removed") removedSystemConfiguration.push({
			key: change.entityKey,
			previousValue
		});
		else changesByKey.set(change.entityKey, {
			changeType: change.changeType,
			previousValue
		});
	}
	removedSystemConfiguration.sort((a, b) => a.key.localeCompare(b.key));
	const systemConfiguration = rawSystemConfiguration.map((row) => {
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
		systemConfiguration,
		removedSystemConfiguration,
		serverConfig
	};
});
export { load };

//# sourceMappingURL=_page.server.ts.js.map