import type { PageServerLoad } from './$types';
import {
	getEntityChangesForVersion,
	getItemsForVersion,
	resolveServerConfigVersion,
} from '$lib/server/server-config';

export const load = (async ({ url }) => {
	const title = 'Profile Pictures';
	const serverConfig = await resolveServerConfigVersion(url);

	const items = serverConfig.selectedVersion
		? await getItemsForVersion(serverConfig.selectedVersion.id)
		: [];

	const changes =
		serverConfig.selectedVersion && !serverConfig.isInitialVersion
			? await getEntityChangesForVersion('Item', serverConfig.selectedVersion.id)
			: [];

	const changesById = new Map<string, 'added' | 'modified'>();
	for (const change of changes) {
		if (change.changeType !== 'removed') {
			changesById.set(change.entityKey, change.changeType);
		}
	}

	const profilePictures = items
		.filter((item) => item.Type === 'PROFILE_PICTURE')
		.map((item) => ({
			name: item.Name,
			descriptionTextEn: item.DescriptionText?.En || 'No description.',
			id: item.Id,
			changeType: changesById.get(String(item.Id)) ?? null,
		}));

	return {
		title,
		breadcrumbs: [{ name: title, href: url.pathname }],
		profilePictures,
		serverConfig,
	};
}) satisfies PageServerLoad;
