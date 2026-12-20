import type { PageServerLoad } from './$types';
import {
	getEntityChangeTypesForVersion,
	getItemsByDecorationTypeForVersion,
	resolveServerConfigVersion,
	setServerConfigCacheHeaders,
} from '#lib/server/server-config.ts';

export const load = (async ({ url, setHeaders }) => {
	const title = 'Figureheads';
	const serverConfig = await resolveServerConfigVersion(url);
	setServerConfigCacheHeaders(setHeaders, serverConfig);

	const [items, changes] = serverConfig.selectedVersion
		? await Promise.all([
				getItemsByDecorationTypeForVersion(serverConfig.selectedVersion.id, 'FigureHead'),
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

	const figureheads = items.map((item) => ({
		name: item.Name,
		descriptionTextEn: item.DescriptionText?.En || 'No description.',
		id: item.Id,
		changeType: changesById.get(String(item.Id)) ?? null,
	}));

	return {
		title,
		breadcrumbs: [{ name: title, href: url.pathname }],
		figureheads,
		serverConfig,
	};
}) satisfies PageServerLoad;
