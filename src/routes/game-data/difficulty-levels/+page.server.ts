import type { PageServerLoad } from './$types';
import {
	getDifficultyLevelsForVersion,
	getEntityChangesForVersion,
	resolveServerConfigVersion,
} from '$lib/server/server-config';

export const load = (async ({ url }) => {
	const title = 'Difficulty Levels';
	const serverConfig = await resolveServerConfigVersion(url);

	const { difficultyLevels: rawLevels, difficultyLevelsModifiers } = serverConfig.selectedVersion
		? await getDifficultyLevelsForVersion(serverConfig.selectedVersion.id)
		: { difficultyLevels: [], difficultyLevelsModifiers: [] };

	const changes =
		serverConfig.selectedVersion && !serverConfig.isInitialVersion
			? await getEntityChangesForVersion<{ Id: number; Name?: string }>(
					'DifficultyLevel',
					serverConfig.selectedVersion.id,
				)
			: [];

	const changesByKey = new Map<string, 'added' | 'modified'>();
	const removedDifficultyLevels: Array<{ id: string; name: string }> = [];

	for (const change of changes) {
		if (change.changeType === 'removed') {
			removedDifficultyLevels.push({
				id: change.entityKey,
				name: change.oldData?.Name ?? `ID ${change.entityKey}`,
			});
		} else {
			changesByKey.set(change.entityKey, change.changeType);
		}
	}

	const difficultyLevels = rawLevels.map((level) => ({
		...level,
		changeType: changesByKey.get(String(level.id)) ?? null,
	}));

	return {
		title,
		breadcrumbs: [{ name: title, href: url.pathname }],
		difficultyLevels,
		difficultyLevelsModifiers,
		removedDifficultyLevels,
		serverConfig,
	};
}) satisfies PageServerLoad;
