import { t as query } from "../../../../chunks/db.js";
import "../../../../chunks/exports.js";
// src/routes/(game-data)/world-map-missions/+page.server.ts
var load = (async ({ params, url }) => {
	let title = "World Map Missions";
	const rawWorldEvents = await query.getWorldEvents();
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
		worldEvents
	};
});
export { load };

//# sourceMappingURL=_page.server.ts.js.map