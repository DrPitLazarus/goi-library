import type { PageServerLoad } from './$types';
import {
	getEntityChangeTypesForVersion,
	getItemsByTypeForVersion,
	resolveServerConfigVersion,
	setServerConfigCacheHeaders,
} from '#lib/server/server-config.ts';

export const load = (async ({ url, setHeaders }) => {
	const title = 'Badges';
	const serverConfig = await resolveServerConfigVersion(url);
	setServerConfigCacheHeaders(setHeaders, serverConfig);

	const [items, changes] = serverConfig.selectedVersion
		? await Promise.all([
				getItemsByTypeForVersion(serverConfig.selectedVersion.id, 'BADGE'),
				serverConfig.isInitialVersion
					? Promise.resolve([])
					: getEntityChangeTypesForVersion('Item', serverConfig.selectedVersion.id),
			])
		: [[], []];

	const changesById = new Map<string, 'added' | 'modified'>();
	for (const change of changes) {
		if (change.changeType !== 'removed') {
			changesById.set(change.entityKey, change.changeType);
		}
	}

	const badges = items.map((item) => ({
		name: item.Name,
		nameTextEn: item.NameText?.En || '',
		descriptionTextEn: item.DescriptionText?.En || 'No description.',
		id: item.Id,
		changeType: changesById.get(String(item.Id)) ?? null,
	}));

	return {
		title,
		breadcrumbs: [{ name: title, href: url.pathname }],
		badges,
		serverConfig,
	};
}) satisfies PageServerLoad;
