import { A as compareServerConfigVersionsPage } from './db-CXJa_obt.js';
import { j as json } from './index.js-kKVsl7iS.js';
import 'os';
import 'fs';
import 'util';
import 'diagnostics_channel';
import 'crypto';
import 'net';
import 'tls';
import 'stream';
import 'node:crypto';

//#region src/routes/api/server-config/compare/+server.ts
var POSITIVE_INT_RE = /^[1-9]\d*$/;
var NON_NEGATIVE_INT_RE = /^\d+$/;
var VALID_CHANGE_TYPES = /* @__PURE__ */ new Set([
	"all",
	"added",
	"modified",
	"removed"
]);
var GET = async ({ url }) => {
	const rawFrom = url.searchParams.get("from");
	const rawTo = url.searchParams.get("to");
	if (!rawFrom || !POSITIVE_INT_RE.test(rawFrom)) return json({ message: "Invalid \"from\" version." }, { status: 400 });
	if (!rawTo || !POSITIVE_INT_RE.test(rawTo)) return json({ message: "Invalid \"to\" version." }, { status: 400 });
	const fromVersionId = Number(rawFrom);
	const toVersionId = Number(rawTo);
	const rawType = url.searchParams.get("type")?.trim();
	const entityType = rawType ? rawType : void 0;
	const rawChangeType = url.searchParams.get("changeType") ?? "all";
	if (!VALID_CHANGE_TYPES.has(rawChangeType)) return json({ message: "Invalid \"changeType\" filter." }, { status: 400 });
	const changeType = rawChangeType;
	const search = url.searchParams.get("q") ?? void 0;
	const rawOffset = url.searchParams.get("offset");
	let offset = 0;
	if (rawOffset !== null && rawOffset !== "") {
		if (!NON_NEGATIVE_INT_RE.test(rawOffset)) return json({ message: "Invalid \"offset\" parameter." }, { status: 400 });
		offset = Number(rawOffset);
	}
	const rawLimit = url.searchParams.get("limit");
	let limit = 50;
	if (rawLimit !== null && rawLimit !== "") if (rawLimit === "all" || rawLimit === "0") limit = void 0;
	else if (POSITIVE_INT_RE.test(rawLimit)) limit = Number(rawLimit);
	else return json({ message: "Invalid \"limit\" parameter." }, { status: 400 });
	const rawIncludeSummary = url.searchParams.get("includeSummary");
	let includeSummary = false;
	if (rawIncludeSummary !== null && rawIncludeSummary !== "") if (rawIncludeSummary === "true") includeSummary = true;
	else if (rawIncludeSummary === "false") includeSummary = false;
	else return json({ message: "Invalid \"includeSummary\" parameter." }, { status: 400 });
	return json(await compareServerConfigVersionsPage({
		fromVersionId,
		toVersionId,
		entityType,
		changeType,
		search,
		offset,
		limit,
		includeSummary
	}));
};

export { GET };
//# sourceMappingURL=_server.ts-CrrdyCrK.js.map
