import type { PageServerLoad } from './$types';
import { error } from '@sveltejs/kit';
import {
	REQUIRED_ENTITY_TYPES,
	compareServerConfigVersionsPage,
	getServerConfigVersionsSummary,
	type ChangeCounts,
	type DiffChangeType,
	type VersionEntityDiff,
} from '#lib/server/server-config.ts';

export const load = (async ({ url }) => {
	const title = 'Compare Server Config Versions';
	const versions = await getServerConfigVersionsSummary();
	const entityTypes = [...REQUIRED_ENTITY_TYPES].sort();

	if (versions.length === 0) {
		return {
			title,
			breadcrumbs: [
				{ name: 'Server Config', href: '/server-config' },
				{ name: 'Compare', href: url.pathname },
			],
			versions,
			fromId: null as number | null,
			toId: null as number | null,
			entityTypeFilter: '',
			changeTypeFilter: 'all' as DiffChangeType | 'all',
			searchFilter: '',
			entityTypes,
			diffs: [] as VersionEntityDiff[],
			summary: {} as Record<string, ChangeCounts>,
			totalFilteredCount: 0,
			totalDiffCount: 0,
		};
	}

	const defaultToId = versions[0].id;
	const defaultFromId = versions.length > 1 ? versions[1].id : versions[0].id;

	const parseVersionParam = (paramName: string, fallback: number): number => {
		const raw = url.searchParams.get(paramName);
		if (raw === null || raw === '') return fallback;
		if (!/^[1-9]\d*$/.test(raw)) {
			error(404, `Invalid "${paramName}" version.`);
		}
		const id = Number(raw);
		if (!versions.some((v) => v.id === id)) {
			error(404, `Version ${id} not found.`);
		}
		return id;
	};

	const fromId = parseVersionParam('from', defaultFromId);
	const toId = parseVersionParam('to', defaultToId);
	const entityTypeFilter = url.searchParams.get('type') ?? '';
	const rawChangeType = url.searchParams.get('changeType');
	const changeTypeFilter: DiffChangeType | 'all' =
		rawChangeType === 'added' || rawChangeType === 'modified' || rawChangeType === 'removed'
			? rawChangeType
			: 'all';
	const searchFilter = url.searchParams.get('q') ?? '';

	const { diffs, summary, totalFilteredCount, totalDiffCount } =
		await compareServerConfigVersionsPage({
			fromVersionId: fromId,
			toVersionId: toId,
			entityType: entityTypeFilter || undefined,
			changeType: changeTypeFilter,
			search: searchFilter || undefined,
			offset: 0,
			limit: 50,
			includeSummary: true,
		});

	return {
		title,
		breadcrumbs: [
			{ name: 'Server Config', href: '/server-config' },
			{ name: 'Compare', href: url.pathname },
		],
		versions,
		fromId,
		toId,
		entityTypeFilter,
		changeTypeFilter,
		searchFilter,
		entityTypes,
		diffs,
		summary: summary ?? {},
		totalFilteredCount,
		totalDiffCount,
	};
}) satisfies PageServerLoad;
