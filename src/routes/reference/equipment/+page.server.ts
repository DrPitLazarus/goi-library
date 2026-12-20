import type { PageServerLoad } from './$types';
import {
	getEntityChangeTypesForVersion,
	getSkillConfigsRawForVersion,
	resolveServerConfigVersion,
	setServerConfigCacheHeaders,
} from '#lib/server/server-config.ts';

export const load = (async ({ url, setHeaders }) => {
	const title = 'Equipment';
	const serverConfig = await resolveServerConfigVersion(url);
	setServerConfigCacheHeaders(setHeaders, serverConfig);

	const [skills, changes] = serverConfig.selectedVersion
		? await Promise.all([
				getSkillConfigsRawForVersion(serverConfig.selectedVersion.id),
				serverConfig.isInitialVersion
					? Promise.resolve([])
					: getEntityChangeTypesForVersion('SkillConfig', serverConfig.selectedVersion.id),
			])
		: [[], []];

	const changesById = new Map<string, 'added' | 'modified'>();
	for (const change of changes) {
		if (change.changeType !== 'removed') {
			changesById.set(change.entityKey, change.changeType);
		}
	}

	const equipment = skills
		.filter((item) => !item.Name.startsWith('ai') && !item.Name.startsWith('coop'))
		.map((item) => ({
			nameTextEn: item.NameText?.En || '',
			descriptionTextEn: item.DescriptionText?.En || 'No description.',
			id: Number(item.ActivationId),
			type: item.Type,
			changeType: changesById.get(String(item.ActivationId)) ?? null,
		}));

	return {
		title,
		breadcrumbs: [{ name: title, href: url.pathname }],
		equipment,
		serverConfig,
	};
}) satisfies PageServerLoad;
