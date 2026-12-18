import { q as query } from './db-CXJa_obt.js';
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

//#region src/routes/(game-data)/world-map-battles/[[id]]/+page.server.ts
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

var _page_server_ts = /*#__PURE__*/Object.freeze({
	__proto__: null,
	load: load
});

const index = 10;
let component_cache;
const component = async () => component_cache ??= (await import('./_page.svelte-DQ-OlsZx.js')).default;
const server_id = "src/routes/(game-data)/world-map-battles/[[id]]/+page.server.ts";
const imports = ["_app/immutable/nodes/10.B93_-lZV.js","_app/immutable/chunks/mHZerpkT.js","_app/immutable/chunks/v0vJTIaS.js","_app/immutable/chunks/xihTtKlq.js","_app/immutable/chunks/Ds_MOfiB.js","_app/immutable/chunks/s4PYeHQA.js","_app/immutable/chunks/Dvl6UNvQ.js","_app/immutable/chunks/BbrVzu_d.js","_app/immutable/chunks/D4byKe2Z.js","_app/immutable/chunks/C-7go53I.js","_app/immutable/chunks/C-11gQMt.js","_app/immutable/chunks/C84bf1JT.js","_app/immutable/chunks/JRmkchmW.js","_app/immutable/chunks/C4l-TofK.js","_app/immutable/chunks/plRRiiQe.js"];
const stylesheets = ["_app/immutable/assets/select.CV-KWLNP.css","_app/immutable/assets/10.68urs2_J.css"];
const fonts = [];

export { component, fonts, imports, index, _page_server_ts as server, server_id, stylesheets };
//# sourceMappingURL=10-CD_yyV5o.js.map
