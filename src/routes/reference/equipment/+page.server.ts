import type { PageServerLoad } from './$types';
import {
	getEntityChangesForVersion,
	getSkillConfigsRawForVersion,
	resolveServerConfigVersion,
} from '$lib/server/server-config';

export const load = (async ({ url }) => {
	const title = 'Equipment';
	const serverConfig = await resolveServerConfigVersion(url);

	const skills = serverConfig.selectedVersion
		? await getSkillConfigsRawForVersion(serverConfig.selectedVersion.id)
		: [];

	const changes =
		serverConfig.selectedVersion && !serverConfig.isInitialVersion
			? await getEntityChangesForVersion('SkillConfig', serverConfig.selectedVersion.id)
			: [];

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
