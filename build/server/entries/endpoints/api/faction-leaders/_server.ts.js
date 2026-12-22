import { r as __toESM } from "../../../../chunks/rolldown-runtime.js";
import "../../../../chunks/db.js";
import { a as isRecord, c as parseOptionalInt, i as isNonEmptyString, o as isSafeInt, s as parseJsonBody, t as INGEST_LOCK_IDS } from "../../../../chunks/api-security.js";
import { x as factionLeader } from "../../../../chunks/game-data.js";
import { D as sql, n as asc, o as eq, r as desc, t as db } from "../../../../chunks/client.js";
import { t as require_isEqual } from "../../../../chunks/isEqual.js";
var MS_PER_WEEK = 6048e5;
/**
* Returns the start of the current weekly faction leader reset window
* (most recent Tuesday at 09:20:00.000 UTC at or before `now`).
*/
function getFactionLeaderResetStart(now = /* @__PURE__ */ new Date()) {
	const daysSinceTuesday = (now.getUTCDay() - 2 + 7) % 7;
	let resetMs = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - daysSinceTuesday, 9, 20, 0, 0);
	if (now.getTime() < resetMs) resetMs -= MS_PER_WEEK;
	return new Date(resetMs);
}
/**
* Returns true if the most recent faction leader submission timestamp falls
* within the current weekly reset window.
*/
function hasRecordedCurrentWeek(lastCreatedAt, now = /* @__PURE__ */ new Date()) {
	if (!lastCreatedAt) return false;
	return lastCreatedAt.getTime() >= getFactionLeaderResetStart(now).getTime();
}
// src/routes/api/faction-leaders/+server.ts
var import_isEqual = /* @__PURE__ */ __toESM(require_isEqual(), 1);
var GET = async () => {
	return Response.json({
		success: false,
		message: "Method not allowed."
	}, { status: 405 });
};
var POST = async ({ request }) => {
	const parsed = await parseJsonBody(request);
	if (!parsed.ok) return parsed.response;
	const body = parsed.data;
	if (!isRecord(body) || !Array.isArray(body.factions)) return Response.json({
		success: false,
		message: "Error. Missing expected keys."
	}, { status: 400 });
	const submitterId = parseOptionalInt(body.submitterId);
	const transformedRawJson = [];
	for (const faction of body.factions) {
		if (!isRecord(faction) || !isSafeInt(faction.FactionId) || !Array.isArray(faction.PastLeaders)) return Response.json({
			success: false,
			message: "Invalid faction leader entry."
		}, { status: 400 });
		for (const leader of faction.PastLeaders) {
			if (!isRecord(leader) || !isSafeInt(leader.Rank) || !isSafeInt(leader.UserId) || !isNonEmptyString(leader.UserName) || !isSafeInt(leader.Efforts)) return Response.json({
				success: false,
				message: "Invalid leader entry."
			}, { status: 400 });
			transformedRawJson.push({
				factionId: faction.FactionId,
				rank: leader.Rank,
				userId: leader.UserId,
				userName: leader.UserName,
				efforts: leader.Efforts
			});
		}
	}
	if (transformedRawJson.length === 0) return Response.json({
		success: false,
		message: "No faction leaders provided."
	}, { status: 400 });
	const result = await db.transaction(async (tx) => {
		await tx.execute(sql`SELECT pg_advisory_xact_lock(${INGEST_LOCK_IDS.FACTION_LEADERS})`);
		const [lastRow] = await tx.select({
			submissionId: factionLeader.submissionId,
			createdAt: factionLeader.createdAt
		}).from(factionLeader).orderBy(desc(factionLeader.submissionId)).limit(1);
		if (lastRow && hasRecordedCurrentWeek(lastRow.createdAt)) return {
			success: true,
			message: "Already recorded for this week. Database not updated."
		};
		const lastSubmissionId = lastRow?.submissionId ?? 0;
		const lastLeaderRows = await tx.select({
			factionId: factionLeader.factionId,
			rank: factionLeader.rank,
			userId: factionLeader.userId,
			userName: factionLeader.userName,
			efforts: factionLeader.efforts
		}).from(factionLeader).where(eq(factionLeader.submissionId, lastSubmissionId)).orderBy(asc(factionLeader.factionId), asc(factionLeader.rank));
		if ((0, import_isEqual.default)(transformedRawJson, lastLeaderRows)) return {
			success: true,
			message: "Current. Database not updated."
		};
		const rowsToInsert = transformedRawJson.map((leader) => ({
			submissionId: lastSubmissionId + 1,
			submitterId,
			...leader
		}));
		await tx.insert(factionLeader).values(rowsToInsert);
		return { success: true };
	});
	return Response.json(result);
};
export { GET, POST };

//# sourceMappingURL=_server.ts.js.map