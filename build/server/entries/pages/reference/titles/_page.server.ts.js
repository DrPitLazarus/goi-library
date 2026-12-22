import { m as getEntityChangeTypesForVersion, o as getItemsByTypeForVersion, t as getAvatarClassSettingsForVersion, v as resolveServerConfigVersion, y as setServerConfigCacheHeaders } from "../../../../chunks/game-data.js";
import "../../../../chunks/server-config.js";
// src/routes/reference/titles/+page.server.ts
var load = (async ({ url, setHeaders }) => {
	const title = "Titles";
	const serverConfig = await resolveServerConfigVersion(url);
	setServerConfigCacheHeaders(setHeaders, serverConfig);
	const [items, avatarClasses, itemChanges, classChanges] = serverConfig.selectedVersion ? await Promise.all([
		getItemsByTypeForVersion(serverConfig.selectedVersion.id, "TITLE"),
		getAvatarClassSettingsForVersion(serverConfig.selectedVersion.id),
		serverConfig.isInitialVersion ? Promise.resolve([]) : getEntityChangeTypesForVersion("Item", serverConfig.selectedVersion.id),
		serverConfig.isInitialVersion ? Promise.resolve([]) : getEntityChangeTypesForVersion("AvatarClassSetting", serverConfig.selectedVersion.id)
	]) : [
		[],
		[],
		[],
		[]
	];
	const itemChangesById = /* @__PURE__ */ new Map();
	for (const change of itemChanges) if (change.changeType !== "removed") itemChangesById.set(change.entityKey, change.changeType);
	const classChangesByKey = /* @__PURE__ */ new Map();
	for (const change of classChanges) if (change.changeType !== "removed") classChangesByKey.set(change.entityKey, change.changeType);
	const titles = items.map((item) => ({
		id: item.Id,
		name: item.Name,
		titleTextEn: item.TitleText?.En || "",
		changeType: itemChangesById.get(String(item.Id)) ?? null
	}));
	const titlesClass = [];
	const titlesClassSet = /* @__PURE__ */ new Set();
	for (const avatarClass of avatarClasses) {
		const classChangeType = classChangesByKey.get(avatarClass.Class) ?? null;
		for (const classTitle of avatarClass.Titles ?? []) {
			const titleText = classTitle.TitleText?.En || "";
			if (!titleText || titlesClassSet.has(titleText)) continue;
			titlesClassSet.add(titleText);
			titlesClass.push({
				class: classTitle.Class,
				title: titleText,
				changeType: classChangeType
			});
		}
	}
	return {
		title,
		breadcrumbs: [{
			name: title,
			href: url.pathname
		}],
		titles,
		titlesClass,
		serverConfig
	};
});
export { load };

//# sourceMappingURL=_page.server.ts.js.map