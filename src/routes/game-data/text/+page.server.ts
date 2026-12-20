import type { PageServerLoad } from './$types';
import {
	getEntityChangesForVersion,
	getTextForVersion,
	resolveServerConfigVersion,
	setServerConfigCacheHeaders,
} from '#lib/server/server-config.ts';

export const load = (async ({ url, setHeaders }) => {
	const title = 'Text';
	const serverConfig = await resolveServerConfigVersion(url);
	setServerConfigCacheHeaders(setHeaders, serverConfig);

	const [rawText, changes] = serverConfig.selectedVersion
		? await Promise.all([
				getTextForVersion(serverConfig.selectedVersion.id),
				!serverConfig.isInitialVersion
					? getEntityChangesForVersion<{ Id: number; Key?: string; En?: string }>(
							'Text',
							serverConfig.selectedVersion.id,
						)
					: Promise.resolve([]),
			])
		: [[], []];

	const changesByKey = new Map<
		string,
		{ changeType: 'added' | 'modified'; previousEn: string | null }
	>();
	const removedText: Array<{ id: string; key: string; previousEn: string | null }> = [];

	for (const change of changes) {
		const previousEn =
			change.oldData && typeof change.oldData.En === 'string' ? change.oldData.En : null;

		if (change.changeType === 'removed') {
			removedText.push({
				id: change.entityKey,
				key: change.oldData?.Key ?? '',
				previousEn,
			});
		} else {
			changesByKey.set(change.entityKey, {
				changeType: change.changeType,
				previousEn,
			});
		}
	}

	const text = rawText.map((row) => {
		const change = changesByKey.get(String(row.id));
		return {
			id: row.id,
			key: row.key,
			en: row.en,
			changeType: (change?.changeType ?? null) as 'added' | 'modified' | null,
			previousEn: change?.previousEn ?? null,
		};
	});

	return {
		title,
		breadcrumbs: [{ name: title, href: url.pathname }],
		text,
		removedText,
		serverConfig,
	};
}) satisfies PageServerLoad;
