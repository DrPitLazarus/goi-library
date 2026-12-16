import type { PageServerLoad } from './$types';
import {
	getAvatarClassSettingsForVersion,
	getEntityChangesForVersion,
	getItemsForVersion,
	resolveServerConfigVersion,
} from '$lib/server/server-config';

export const load = (async ({ url }) => {
	const title = 'Titles';
	const serverConfig = await resolveServerConfigVersion(url);

	const [items, avatarClasses, itemChanges, classChanges] = serverConfig.selectedVersion
		? await Promise.all([
				getItemsForVersion(serverConfig.selectedVersion.id),
				getAvatarClassSettingsForVersion(serverConfig.selectedVersion.id),
				serverConfig.isInitialVersion
					? Promise.resolve([])
					: getEntityChangesForVersion('Item', serverConfig.selectedVersion.id),
				serverConfig.isInitialVersion
					? Promise.resolve([])
					: getEntityChangesForVersion('AvatarClassSetting', serverConfig.selectedVersion.id),
			])
		: [[], [], [], []];

	const itemChangesById = new Map<string, 'added' | 'modified'>();
	for (const change of itemChanges) {
		if (change.changeType !== 'removed') {
			itemChangesById.set(change.entityKey, change.changeType);
		}
	}

	const classChangesByKey = new Map<string, 'added' | 'modified'>();
	for (const change of classChanges) {
		if (change.changeType !== 'removed') {
			classChangesByKey.set(change.entityKey, change.changeType);
		}
	}

	const titles = items
		.filter((item) => item.Type === 'TITLE')
		.map((item) => ({
			id: item.Id,
			name: item.Name,
			titleTextEn: item.TitleText?.En || '',
			changeType: itemChangesById.get(String(item.Id)) ?? null,
		}));

	const titlesClass: Array<{
		class: string;
		title: string;
		changeType: 'added' | 'modified' | null;
	}> = [];
	const titlesClassSet = new Set<string>();
	for (const avatarClass of avatarClasses) {
		const classChangeType = classChangesByKey.get(avatarClass.Class) ?? null;
		for (const classTitle of avatarClass.Titles ?? []) {
			const titleText = classTitle.TitleText?.En || '';
			if (!titleText || titlesClassSet.has(titleText)) continue;
			titlesClassSet.add(titleText);
			titlesClass.push({
				class: classTitle.Class,
				title: titleText,
				changeType: classChangeType,
			});
		}
	}

	return {
		title,
		breadcrumbs: [{ name: title, href: url.pathname }],
		titles,
		titlesClass,
		serverConfig,
	};
}) satisfies PageServerLoad;
