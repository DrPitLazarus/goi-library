import { a as getItemsByDecorationTypeForVersion, m as getEntityChangeTypesForVersion, v as resolveServerConfigVersion, y as setServerConfigCacheHeaders } from "../../../../chunks/game-data.js";
import "../../../../chunks/server-config.js";
// src/routes/reference/decals/+page.server.ts
var load = (async ({ url, setHeaders }) => {
	const title = "Decals";
	const serverConfig = await resolveServerConfigVersion(url);
	setServerConfigCacheHeaders(setHeaders, serverConfig);
	const [items, changes] = serverConfig.selectedVersion ? await Promise.all([getItemsByDecorationTypeForVersion(serverConfig.selectedVersion.id, "Decal"), serverConfig.isInitialVersion ? Promise.resolve([]) : getEntityChangeTypesForVersion("Item", serverConfig.selectedVersion.id)]) : [[], []];
	const changesById = /* @__PURE__ */ new Map();
	for (const change of changes) if (change.changeType !== "removed") changesById.set(change.entityKey, change.changeType);
	const decals = items.map((item) => ({
		name: item.Name,
		descriptionTextEn: item.DescriptionText?.En || "No description.",
		id: item.Id,
		workshop: Boolean(item.Workshop),
		changeType: changesById.get(String(item.Id)) ?? null
	}));
	return {
		title,
		breadcrumbs: [{
			name: title,
			href: url.pathname
		}],
		decals,
		serverConfig
	};
});
export { load };

//# sourceMappingURL=_page.server.ts.js.map