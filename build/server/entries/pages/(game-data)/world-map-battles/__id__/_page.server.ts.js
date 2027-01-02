import { t as query } from "../../../../../chunks/db.js";
import { t as error } from "../../../../../chunks/exports.js";
// src/routes/(game-data)/world-map-battles/[[id]]/+page.server.ts
var load = (async ({ params, url }) => {
	let title = "World Map Battles";
	let submissionId = -1;
	let isHistoricSubmissionId = false;
	if (params?.id) {
		if (!/^[0-9]+$/.test(params.id)) return error(404, "Bad parameter.");
		submissionId = parseInt(params.id);
	}
	const lastSubmissionId = (await query.getTerritoryConflictLastSubmissionId()).results[0].submissionId;
	if (submissionId === -1) submissionId = lastSubmissionId;
	else isHistoricSubmissionId = submissionId < lastSubmissionId;
	const conflicts = await query.getTerritoryConflicts(submissionId);
	if (conflicts.results.length === 0) error(404, "Not found.");
	const worldLocations = (await query.getEntityWorldLocations()).results[0]?.json ?? [];
	const conflictIds = conflicts.results.map((item) => item.id);
	const conflictModifiers = await query.getTerritoryConflictModifiersByConflictId(conflictIds);
	const conflictLogs = await query.getTerritoryConflictLog();
	return {
		title,
		breadcrumbs: [{
			name: title,
			href: url.pathname
		}],
		conflicts,
		isHistoricSubmissionId,
		submissionId,
		worldLocations,
		conflictModifiers,
		conflictLogs
	};
});
export { load };

//# sourceMappingURL=_page.server.ts.js.map