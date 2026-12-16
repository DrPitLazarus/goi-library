import type { PageServerLoad } from './$types';
import { error } from '@sveltejs/kit';
import {
	getVersionChangelog,
	listServerConfigVersions,
	type DiffChangeType,
} from '$lib/server/server-config';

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

	const entityTypeFilter = url.searchParams.get('type') ?? '';
	const rawChangeType = url.searchParams.get('changeType');
	const changeTypeFilter: DiffChangeType | 'all' =
		rawChangeType === 'added' || rawChangeType === 'modified' || rawChangeType === 'removed'
			? rawChangeType
			: 'all';
	const changelog =
		selectedVersion && !isInitialVersion
			? await getVersionChangelog(selectedVersion.id, entityTypeFilter || undefined)
			: [];

	const availableEntityTypes = selectedVersion
		? Object.keys(selectedVersion.entityCounts).sort()
		: [];

	return {
		title,
		breadcrumbs: [{ name: title, href: url.pathname }],
		versions,
		selectedVersion,
		latestVersionId,
		isInitialVersion,
		entityTypeFilter,
		changeTypeFilter,
		availableEntityTypes,
		changelog,
	};
}) satisfies PageServerLoad;
