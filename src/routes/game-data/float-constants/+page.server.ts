import type { PageServerLoad } from './$types';
import {
	getEntityChangesForVersion,
	getFloatConstantsForVersion,
	resolveServerConfigVersion,
} from '$lib/server/server-config';

export const load = (async ({ url }) => {
	const title = 'Float Constants';
	const serverConfig = await resolveServerConfigVersion(url);
	const isInitialVersion =
		serverConfig.versions.length > 0 &&
		serverConfig.selectedVersion?.id ===
			serverConfig.versions[serverConfig.versions.length - 1].id;

	const rawFloatConstants = serverConfig.selectedVersion
		? await getFloatConstantsForVersion(serverConfig.selectedVersion.id)
		: [];

	const changes =
		serverConfig.selectedVersion && !isInitialVersion
			? await getEntityChangesForVersion<{ Key: string; Value: number }>(
					'FloatConstant',
					serverConfig.selectedVersion.id,
				)
			: [];

	const changesByKey = new Map<
		string,
		{ changeType: 'added' | 'modified' | 'removed'; previousValue: number | null }
	>();
	const removedFloatConstants: Array<{ key: string; previousValue: number | null }> = [];

	for (const change of changes) {
		const previousValue =
			change.oldData && change.oldData.Value !== undefined
				? Number(change.oldData.Value)
				: null;

		if (change.changeType === 'removed') {
			removedFloatConstants.push({ key: change.entityKey, previousValue });
		} else {
			changesByKey.set(change.entityKey, {
				changeType: change.changeType,
				previousValue,
			});
		}
	}

	removedFloatConstants.sort((a, b) => a.key.localeCompare(b.key));

	const floatConstants = rawFloatConstants.map((row) => {
		const change = changesByKey.get(row.key);
		return {
			key: row.key,
			value: row.value,
			changeType: (change?.changeType ?? null) as 'added' | 'modified' | null,
			previousValue: change?.previousValue ?? null,
		};
	});

	return {
		title,
		breadcrumbs: [{ name: title, href: url.pathname }],
		floatConstants,
		removedFloatConstants,
		isInitialVersion,
		serverConfig,
	};
}) satisfies PageServerLoad;
