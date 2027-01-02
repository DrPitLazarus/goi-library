import { n as getFactionEffortFromFactionLeaders, r as getFactionEffortFromFactionLeadersWeekly } from "../../../../../chunks/db.js";
// src/routes/(game-data)/faction-leaders/faction-effort/+page.server.ts
var load = (async () => {
	return {
		title: "Faction Effort",
		breadcrumbs: [{
			name: "Faction Leaders",
			href: "/faction-leaders"
		}, {
			name: "Faction Effort",
			href: "/faction-leaders/faction-effort"
		}],
		factionEfforts: await getFactionEffortFromFactionLeaders(),
		weeklyEffort: await getFactionEffortFromFactionLeadersWeekly()
	};
});
export { load };

//# sourceMappingURL=_page.server.ts.js.map