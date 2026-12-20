import type { PageServerLoad } from './$types';
import {
	getEntityChangesForVersion,
	getSystemConfigurationForVersion,
	resolveServerConfigVersion,
	setServerConfigCacheHeaders,
} from '#lib/server/server-config.ts';

export const load = (async ({ url, setHeaders }) => {
	const title = 'System Configuration';
	const serverConfig = await resolveServerConfigVersion(url);
	setServerConfigCacheHeaders(setHeaders, serverConfig);

	const [rawSystemConfiguration, changes] = serverConfig.selectedVersion
		? await Promise.all([
				getSystemConfigurationForVersion(serverConfig.selectedVersion.id),
				!serverConfig.isInitialVersion
					? getEntityChangesForVersion<{ Key: string; Value: unknown }>(
							'SystemConfiguration',
							serverConfig.selectedVersion.id,
						)
					: Promise.resolve([]),
			])
		: [[], []];

	const changesByKey = new Map<
		string,
		{ changeType: 'added' | 'modified'; previousValue: string | null }
	>();
	const removedSystemConfiguration: Array<{ key: string; previousValue: string | null }> = [];

	for (const change of changes) {
		const previousValue =
			change.oldData && change.oldData.Value !== undefined && change.oldData.Value !== null
				? String(change.oldData.Value)
				: null;

		if (change.changeType === 'removed') {
			removedSystemConfiguration.push({ key: change.entityKey, previousValue });
		} else {
			changesByKey.set(change.entityKey, {
				changeType: change.changeType,
				previousValue,
			});
		}
	}

	removedSystemConfiguration.sort((a, b) => a.key.localeCompare(b.key));

	const systemConfiguration = rawSystemConfiguration.map((row) => {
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
		systemConfiguration,
		removedSystemConfiguration,
		serverConfig,
	};
}) satisfies PageServerLoad;
