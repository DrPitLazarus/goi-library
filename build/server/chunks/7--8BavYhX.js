import { q as query, f as getFactionLeaderSubmissions } from './db-CXJa_obt.js';
import { e as error } from './index.js-kKVsl7iS.js';
import 'os';
import 'fs';
import 'util';
import 'diagnostics_channel';
import 'crypto';
import 'net';
import 'tls';
import 'stream';
import 'node:crypto';

//#region src/routes/(game-data)/faction-leaders/[[id]]/+page.server.ts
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

var _page_server_ts = /*#__PURE__*/Object.freeze({
	__proto__: null,
	load: load
});

const index = 7;
let component_cache;
const component = async () => component_cache ??= (await import('./_page.svelte-DPed-EVu.js')).default;
const server_id = "src/routes/(game-data)/faction-leaders/[[id]]/+page.server.ts";
const imports = ["_app/immutable/nodes/7.DWVxKL5k.js","_app/immutable/chunks/mHZerpkT.js","_app/immutable/chunks/xihTtKlq.js","_app/immutable/chunks/Ds_MOfiB.js","_app/immutable/chunks/v0vJTIaS.js","_app/immutable/chunks/s4PYeHQA.js","_app/immutable/chunks/BbrVzu_d.js","_app/immutable/chunks/Dvl6UNvQ.js","_app/immutable/chunks/Cs4aMX4T.js","_app/immutable/chunks/plRRiiQe.js"];
const stylesheets = [];
const fonts = [];

export { component, fonts, imports, index, _page_server_ts as server, server_id, stylesheets };
//# sourceMappingURL=7--8BavYhX.js.map
