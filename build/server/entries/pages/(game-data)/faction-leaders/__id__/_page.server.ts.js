import { a as getFactionLeaderSubmissions, t as query } from "../../../../../chunks/db.js";
import { t as error } from "../../../../../chunks/exports.js";
// src/routes/(game-data)/faction-leaders/[[id]]/+page.server.ts
var load = (async ({ params, url }) => {
	let title = "Faction Leaders";
	let submissionId = -1;
	let isHistoricSubmissionId = false;
	if (params?.id) {
		if (!/^[0-9]+$/.test(params.id)) return error(404, "Bad parameter.");
		submissionId = parseInt(params.id);
	}
	const lastSubmissionId = (await query.getFactionLeaderLastSubmissionId()).results[0].submissionId;
	if (submissionId === -1) submissionId = lastSubmissionId;
	else isHistoricSubmissionId = submissionId < lastSubmissionId;
	title = isHistoricSubmissionId ? `Past Faction Leaders - List #${submissionId.toLocaleString()}` : `Faction Leaders - List #${submissionId.toLocaleString()}`;
	const leaders = await query.getFactionLeaders(submissionId);
	if (leaders.results.length === 0) error(404, "Not found.");
	const pastLeaderLists = await getFactionLeaderSubmissions();
	let listBreadcrumbHref = params.id ? url.pathname : `${url.pathname}/${submissionId}`;
	return {
		title,
		breadcrumbs: [{
			name: "Faction Leaders",
			href: "/faction-leaders"
		}, {
			name: `List #${submissionId}`,
			href: listBreadcrumbHref
		}],
		submissionId,
		leaders,
		isHistoricSubmissionId,
		pastLeaderLists
	};
});
export { load };

//# sourceMappingURL=_page.server.ts.js.map