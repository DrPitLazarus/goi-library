import type { PageServerLoad } from './$types';
import {
	getEntityChangesForVersion,
	getFloatConstantsForVersion,
	resolveServerConfigVersion,
	setServerConfigCacheHeaders,
} from '$lib/server/server-config';

export const load = (async ({ url, setHeaders }) => {
	const title = 'Float Constants';
	const serverConfig = await resolveServerConfigVersion(url);
	setServerConfigCacheHeaders(setHeaders, serverConfig);
	const isInitialVersion = serverConfig.isInitialVersion;

	const [rawFloatConstants, changes] = serverConfig.selectedVersion
		? await Promise.all([
				getFloatConstantsForVersion(serverConfig.selectedVersion.id),
				!isInitialVersion
					? getEntityChangesForVersion<{ Key: string; Value: number }>(
							'FloatConstant',
							serverConfig.selectedVersion.id,
						)
					: Promise.resolve([]),
			])
		: [[], []];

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
