import { c as getClanList } from "../../../../chunks/db.js";
import { a as isRecord, c as parseOptionalInt, i as isNonEmptyString, l as parsePositiveIntParam, o as isSafeInt, s as parseJsonBody } from "../../../../chunks/api-security.js";
import { b as clan } from "../../../../chunks/game-data.js";
import { D as sql, t as db } from "../../../../chunks/client.js";
// src/routes/api/clans/+server.ts
var GET = async ({ url }) => {
	const page = parsePositiveIntParam(url.searchParams.get("page"), 1) ?? 1;
	const results = await getClanList(page);
	return Response.json(results);
};
var POST = async ({ request }) => {
	const parsed = await parseJsonBody(request);
	if (!parsed.ok) return parsed.response;
	const newJson = parsed.data;
	if (!isRecord(newJson) || !isSafeInt(newJson.Id) || !isNonEmptyString(newJson.Name) || typeof newJson.Tag !== "string" || !isSafeInt(newJson.XP) || !isSafeInt(newJson.Commendations) || !isSafeInt(newJson.MemberCount)) return Response.json({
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
	return Response.json({ success: true });
};
export { GET, POST };

//# sourceMappingURL=_server.ts.js.map