import { t as query } from "../../../../chunks/db.js";
import { r as computeTerritoryResources } from "../../../../chunks/world-event-resources.js";
// src/routes/(game-data)/world-map-missions/+page.server.ts
var load = (async ({ url }) => {
	let title = "World Map Missions";
	const [rawWorldEvents, lastTerritoryStateSub, worldLocationsResult] = await Promise.all([
		query.getWorldEvents(),
		query.getTerritoryStateLastSubmissionId(),
		query.getEntityWorldLocations()
	]);
	const lastSubmissionId = lastTerritoryStateSub.results[0]?.submissionId ?? 0;
	const territoryStates = lastSubmissionId > 0 ? (await query.getTerritoryStates(lastSubmissionId)).results : [];
	const worldLocations = Array.isArray(worldLocationsResult.results[0]?.json) ? worldLocationsResult.results[0].json : [];
	const territoryResources = computeTerritoryResources(territoryStates, worldLocations);
	const worldEvents = {
		...rawWorldEvents,
		results: rawWorldEvents.results.map((event) => ({
			...event,
			logs: (event.logs ?? []).map(({ itemId, time, itemName, itemType, itemAmount }) => ({
				itemId,
				time,
				...itemName !== void 0 ? { itemName } : {},
				...itemType !== void 0 ? { itemType } : {},
				...itemAmount !== void 0 ? { itemAmount } : {}
			}))
		}))
	};
	return {
		title,
		breadcrumbs: [{
			name: title,
			href: url.pathname
		}],
		worldEvents,
		territoryResources
	};
});
export { load };

//# sourceMappingURL=_page.server.ts.js.map