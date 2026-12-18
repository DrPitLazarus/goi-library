import type { PageServerLoad } from './$types';
import {
	getEntityChangesForVersion,
	getSkillsForVersion,
	resolveServerConfigVersion,
	setServerConfigCacheHeaders,
} from '$lib/server/server-config';

export const load = (async ({ url, setHeaders }) => {
	const title = 'Skills';
	const serverConfig = await resolveServerConfigVersion(url);
	setServerConfigCacheHeaders(setHeaders, serverConfig);

	const [{ skillConfig: rawSkills, effects, specialAbilities, specialAbilitiesParams }, changes] =
		serverConfig.selectedVersion
			? await Promise.all([
					getSkillsForVersion(serverConfig.selectedVersion.id),
					!serverConfig.isInitialVersion
						? getEntityChangesForVersion<{
								ActivationId: number;
								Name?: string;
								NameText?: { En?: string };
							}>('SkillConfig', serverConfig.selectedVersion.id)
						: Promise.resolve([]),
				])
			: [{ skillConfig: [], effects: [], specialAbilities: [], specialAbilitiesParams: [] }, []];

	const changesByKey = new Map<string, 'added' | 'modified'>();
	const removedSkills: Array<{ activationId: string; name: string }> = [];

	for (const change of changes) {
		if (change.changeType === 'removed') {
			removedSkills.push({
				activationId: change.entityKey,
				name:
					change.oldData?.NameText?.En ||
					change.oldData?.Name ||
					`Skill ${change.entityKey}`,
			});
		} else {
			changesByKey.set(change.entityKey, change.changeType);
		}
	}

	const skillConfig = rawSkills.map((skill) => ({
		...skill,
		changeType: changesByKey.get(String(skill.activationId)) ?? null,
	}));

	return {
		title,
		breadcrumbs: [{ name: title, href: url.pathname }],
		skillConfig,
		effects,
		specialAbilities,
		specialAbilitiesParams,
		removedSkills,
		serverConfig,
	};
}) satisfies PageServerLoad;
