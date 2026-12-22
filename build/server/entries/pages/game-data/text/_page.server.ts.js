import { f as getTextForVersion, h as getEntityChangesForVersion, v as resolveServerConfigVersion, y as setServerConfigCacheHeaders } from "../../../../chunks/game-data.js";
import "../../../../chunks/server-config.js";
// src/routes/game-data/text/+page.server.ts
var load = (async ({ url, setHeaders }) => {
	const title = "Text";
	const serverConfig = await resolveServerConfigVersion(url);
	setServerConfigCacheHeaders(setHeaders, serverConfig);
	const [rawText, changes] = serverConfig.selectedVersion ? await Promise.all([getTextForVersion(serverConfig.selectedVersion.id), !serverConfig.isInitialVersion ? getEntityChangesForVersion("Text", serverConfig.selectedVersion.id) : Promise.resolve([])]) : [[], []];
	const changesByKey = /* @__PURE__ */ new Map();
	const removedText = [];
	for (const change of changes) {
		const previousEn = change.oldData && typeof change.oldData.En === "string" ? change.oldData.En : null;
		if (change.changeType === "removed") removedText.push({
			id: change.entityKey,
			key: change.oldData?.Key ?? "",
			previousEn
		});
		else changesByKey.set(change.entityKey, {
			changeType: change.changeType,
			previousEn
		});
	}
	const text = rawText.map((row) => {
		const change = changesByKey.get(String(row.id));
		return {
			id: row.id,
			key: row.key,
			en: row.en,
			changeType: change?.changeType ?? null,
			previousEn: change?.previousEn ?? null
		};
	});
	return {
		title,
		breadcrumbs: [{
			name: title,
			href: url.pathname
		}],
		text,
		removedText,
		serverConfig
	};
});
export { load };

//# sourceMappingURL=_page.server.ts.js.map