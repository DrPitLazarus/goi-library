import type { PageServerLoad } from './$types';
import {
	REQUIRED_ENTITY_TYPES,
	getEntityDetailWithHistory,
	getVersionEntityCounts,
	listEntitySummariesForVersion,
	resolveServerConfigVersion,
	setServerConfigCacheHeaders,
	type EntityRevisionItem,
	type EntitySummaryItem,
} from '#lib/server/server-config.ts';

export const load = (async ({ url, setHeaders }) => {
	const title = 'Entity Explorer';
	const serverConfig = await resolveServerConfigVersion(url);
	setServerConfigCacheHeaders(setHeaders, serverConfig);

	let entityCounts: Record<string, number> = {};
	let availableEntityTypes: string[] = [...REQUIRED_ENTITY_TYPES].sort();

	if (serverConfig.selectedVersion) {
		entityCounts = await getVersionEntityCounts(serverConfig.selectedVersion.id);
		const keys = Object.keys(entityCounts).sort();
		if (keys.length > 0) {
			availableEntityTypes = keys;
		}
	}

	const rawType = url.searchParams.get('type') ?? '';
	const selectedType = rawType || availableEntityTypes[0] || '';
	const selectedKey = url.searchParams.get('key') ?? '';

	let summaries: EntitySummaryItem[] = [];
	let entityDetail: {
		activeRevision: EntityRevisionItem | null;
		revisions: EntityRevisionItem[];
	} | null = null;

	if (serverConfig.selectedVersion && selectedType) {
		if (selectedKey) {
			entityDetail = await getEntityDetailWithHistory(
				selectedType,
				selectedKey,
				serverConfig.selectedVersion.id,
			);
		} else {
			summaries = await listEntitySummariesForVersion(
				selectedType,
				serverConfig.selectedVersion.id,
			);
		}
	}

	return {
		title,
		breadcrumbs: [
			{ name: 'Server Config', href: '/server-config' },
			{ name: 'Explorer', href: url.pathname },
		],
		serverConfig,
		entityCounts,
		availableEntityTypes,
		selectedType,
		selectedKey,
		summaries,
		entityDetail,
	};
}) satisfies PageServerLoad;
