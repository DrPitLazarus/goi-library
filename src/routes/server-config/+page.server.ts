import type { PageServerLoad } from './$types';
import { error } from '@sveltejs/kit';
import {
	compareServerConfigVersionsPage,
	listServerConfigVersions,
	type DiffChangeType,
} from '#lib/server/server-config.ts';

export const load = (async ({ url }) => {
	const title = 'Server Config Versions';
	const versions = await listServerConfigVersions();

	let selectedVersion = versions[0] ?? null;
	const vParam = url.searchParams.get('v');
	if (vParam !== null && vParam !== '') {
		if (!/^[1-9]\d*$/.test(vParam)) {
			error(404, 'Invalid server config version.');
		}
		const matched = versions.find((v) => v.id === Number(vParam));
		if (!matched) {
			error(404, 'Server config version not found.');
		}
		selectedVersion = matched;
	}

	const latestVersionId = versions[0]?.id ?? null;
	const initialVersionId = versions[versions.length - 1]?.id ?? null;
	const isInitialVersion = selectedVersion !== null && selectedVersion.id === initialVersionId;

	const selectedIndex = selectedVersion
		? versions.findIndex((v) => v.id === selectedVersion.id)
		: -1;
	const prevVersionId =
		selectedIndex >= 0 && selectedIndex + 1 < versions.length
			? versions[selectedIndex + 1].id
			: null;

	const entityTypeFilter = url.searchParams.get('type') ?? '';
	const rawChangeType = url.searchParams.get('changeType');
	const changeTypeFilter: DiffChangeType | 'all' =
		rawChangeType === 'added' || rawChangeType === 'modified' || rawChangeType === 'removed'
			? rawChangeType
			: 'all';

	const pageResult =
		selectedVersion && !isInitialVersion && prevVersionId !== null
			? await compareServerConfigVersionsPage({
					fromVersionId: prevVersionId,
					toVersionId: selectedVersion.id,
					entityType: entityTypeFilter || undefined,
					changeType: changeTypeFilter,
					offset: 0,
					limit: 50,
					includeSummary: true,
				})
			: { diffs: [], totalFilteredCount: 0, totalDiffCount: 0, summary: undefined };

	const selectedChangeSummary = pageResult.summary ?? selectedVersion?.changeSummary ?? {};

	const availableEntityTypes = selectedVersion
		? Object.keys(selectedVersion.entityCounts).sort()
		: [];

	return {
		title,
		breadcrumbs: [{ name: title, href: url.pathname }],
		versions,
		selectedVersion,
		selectedChangeSummary,
		prevVersionId,
		latestVersionId,
		initialVersionId,
		isInitialVersion,
		entityTypeFilter,
		changeTypeFilter,
		availableEntityTypes,
		changelog: pageResult.diffs,
		totalFilteredCount: pageResult.totalFilteredCount,
	};
}) satisfies PageServerLoad;
