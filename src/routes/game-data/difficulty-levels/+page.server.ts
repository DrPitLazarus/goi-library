import type { PageServerLoad } from './$types';
import {
	getDifficultyLevelsForVersion,
	getEntityChangesForVersion,
	resolveServerConfigVersion,
	setServerConfigCacheHeaders,
} from '#lib/server/server-config.ts';

export const load = (async ({ url, setHeaders }) => {
	const title = 'Difficulty Levels';
	const serverConfig = await resolveServerConfigVersion(url);
	setServerConfigCacheHeaders(setHeaders, serverConfig);

	const [{ difficultyLevels: rawLevels, difficultyLevelsModifiers }, changes] =
		serverConfig.selectedVersion
			? await Promise.all([
					getDifficultyLevelsForVersion(serverConfig.selectedVersion.id),
					!serverConfig.isInitialVersion
						? getEntityChangesForVersion<{ Id: number; Name?: string }>(
								'DifficultyLevel',
								serverConfig.selectedVersion.id,
							)
						: Promise.resolve([]),
				])
			: [{ difficultyLevels: [], difficultyLevelsModifiers: [] }, []];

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
