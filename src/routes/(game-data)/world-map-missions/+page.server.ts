import type { PageServerLoad } from './$types';
import { query } from '#lib/server/db/index.ts';
import { computeTerritoryResources } from '#lib/world-event-resources.ts';

export const load = (async ({ url }) => {
	let title = 'World Map Missions';
	const [rawWorldEvents, lastTerritoryStateSub, worldLocationsResult] = await Promise.all([
		query.getWorldEvents(),
		query.getTerritoryStateLastSubmissionId(),
		query.getEntityWorldLocations(),
	]);

	const lastSubmissionId = lastTerritoryStateSub.results[0]?.submissionId ?? 0;
	const territoryStates =
		lastSubmissionId > 0 ? (await query.getTerritoryStates(lastSubmissionId)).results : [];
	const worldLocations = Array.isArray(worldLocationsResult.results[0]?.json)
		? worldLocationsResult.results[0].json
		: [];
	const territoryResources = computeTerritoryResources(territoryStates, worldLocations);

	const worldEvents = {
		...rawWorldEvents,
		results: rawWorldEvents.results.map((event) => ({
			...event,
			logs: (event.logs ?? []).map(({ itemId, time, itemName, itemType, itemAmount }) => ({
				itemId,
				time,
				...(itemName !== undefined ? { itemName } : {}),
				...(itemType !== undefined ? { itemType } : {}),
				...(itemAmount !== undefined ? { itemAmount } : {}),
			})),
		})),
	};

	return {
		title,
		breadcrumbs: [{ name: title, href: url.pathname }],
		worldEvents,
		territoryResources,
	};
}) satisfies PageServerLoad;
