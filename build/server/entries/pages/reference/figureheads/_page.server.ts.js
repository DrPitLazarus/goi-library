import { a as getItemsByDecorationTypeForVersion, m as getEntityChangeTypesForVersion, v as resolveServerConfigVersion, y as setServerConfigCacheHeaders } from "../../../../chunks/game-data.js";
import "../../../../chunks/server-config.js";
// src/routes/reference/figureheads/+page.server.ts
var load = (async ({ url, setHeaders }) => {
	const title = "Figureheads";
	const serverConfig = await resolveServerConfigVersion(url);
	setServerConfigCacheHeaders(setHeaders, serverConfig);
	const [items, changes] = serverConfig.selectedVersion ? await Promise.all([getItemsByDecorationTypeForVersion(serverConfig.selectedVersion.id, "FigureHead"), serverConfig.isInitialVersion ? Promise.resolve([]) : getEntityChangeTypesForVersion("Item", serverConfig.selectedVersion.id)]) : [[], []];
	const changesById = /* @__PURE__ */ new Map();
	for (const change of changes) if (change.changeType !== "removed") changesById.set(change.entityKey, change.changeType);
	const figureheads = items.map((item) => ({
		name: item.Name,
		descriptionTextEn: item.DescriptionText?.En || "No description.",
		id: item.Id,
		changeType: changesById.get(String(item.Id)) ?? null
	}));
	return {
		title,
		breadcrumbs: [{
			name: title,
			href: url.pathname
		}],
		figureheads,
		serverConfig
	};
});
export { load };

//# sourceMappingURL=_page.server.ts.js.map