import { F as getClanList, G as db, H as clan, I as sql } from './db-CXJa_obt.js';
import { p as parsePositiveIntParam, a as parseJsonBody, i as isRecord, b as isSafeInt, c as isNonEmptyString, d as parseOptionalInt } from './api-security-DXYgUNTE.js';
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

//#region src/routes/api/clans/+server.ts
var GET = async ({ url }) => {
	return json(await getClanList(parsePositiveIntParam(url.searchParams.get("page"), 1) ?? 1));
};
var POST = async ({ request }) => {
	const parsed = await parseJsonBody(request);
	if (!parsed.ok) return parsed.response;
	const newJson = parsed.data;
	if (!isRecord(newJson) || !isSafeInt(newJson.Id) || !isNonEmptyString(newJson.Name) || typeof newJson.Tag !== "string" || !isSafeInt(newJson.XP) || !isSafeInt(newJson.Commendations) || !isSafeInt(newJson.MemberCount)) return json({
		success: false,
		message: "Invalid clan payload."
	}, { status: 400 });
	const mappedJson = {
		id: newJson.Id,
		name: newJson.Name,
		tag: newJson.Tag,
		quote: typeof newJson.Quote === "string" ? newJson.Quote : null,
		message1: typeof newJson.Message1 === "string" ? newJson.Message1 : null,
		message2: typeof newJson.Message2 === "string" ? newJson.Message2 : null,
		message3: typeof newJson.Message3 === "string" ? newJson.Message3 : null,
		xp: newJson.XP,
		commendations: newJson.Commendations,
		memberCount: newJson.MemberCount,
		submitterId: parseOptionalInt(newJson.SubmitterId ?? newJson.submitterId)
	};
	await db.insert(clan).values(mappedJson).onConflictDoUpdate({
		target: clan.id,
		set: {
			...mappedJson,
			updatedAt: sql`now()`
		}
	});
	return json({ success: true });
};

export { GET, POST };
//# sourceMappingURL=_server.ts-DnQiAt63.js.map
