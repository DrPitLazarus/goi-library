import { G as db, I as sql, J as factionLeader, K as desc, L as eq, M as asc } from './db-CXJa_obt.js';
import { a as parseJsonBody, i as isRecord, d as parseOptionalInt, b as isSafeInt, c as isNonEmptyString, I as INGEST_LOCK_IDS } from './api-security-DXYgUNTE.js';
import { j as json } from './index.js-kKVsl7iS.js';
import { i as isEqual } from './isEqual-DUgqtRpP.js';
import 'os';
import 'fs';
import 'util';
import 'diagnostics_channel';
import 'crypto';
import 'net';
import 'tls';
import 'stream';
import 'node:crypto';
import './_commonjsHelpers-BFTU3MAI.js';

//#region src/routes/api/faction-leaders/+server.ts
var GET = async () => {
	return json({
		success: false,
		message: "Method not allowed."
	}, { status: 405 });
};
var POST = async ({ request }) => {
	const parsed = await parseJsonBody(request);
	if (!parsed.ok) return parsed.response;
	const body = parsed.data;
	if (!isRecord(body) || !Array.isArray(body.factions)) return json({
		success: false,
		message: "Error. Missing expected keys."
	}, { status: 400 });
	const submitterId = parseOptionalInt(body.submitterId);
	const transformedRawJson = [];
	for (const faction of body.factions) {
		if (!isRecord(faction) || !isSafeInt(faction.FactionId) || !Array.isArray(faction.PastLeaders)) return json({
			success: false,
			message: "Invalid faction leader entry."
		}, { status: 400 });
		for (const leader of faction.PastLeaders) {
			if (!isRecord(leader) || !isSafeInt(leader.Rank) || !isSafeInt(leader.UserId) || !isNonEmptyString(leader.UserName) || !isSafeInt(leader.Efforts)) return json({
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
	if (transformedRawJson.length === 0) return json({
		success: false,
		message: "No faction leaders provided."
	}, { status: 400 });
	return json(await db.transaction(async (tx) => {
		await tx.execute(sql`SELECT pg_advisory_xact_lock(${INGEST_LOCK_IDS.FACTION_LEADERS})`);
		const [lastRow] = await tx.select({ submissionId: factionLeader.submissionId }).from(factionLeader).orderBy(desc(factionLeader.submissionId)).limit(1);
		const lastSubmissionId = lastRow?.submissionId ?? 0;
		if (isEqual(transformedRawJson, await tx.select({
			factionId: factionLeader.factionId,
			rank: factionLeader.rank,
			userId: factionLeader.userId,
			userName: factionLeader.userName,
			efforts: factionLeader.efforts
		}).from(factionLeader).where(eq(factionLeader.submissionId, lastSubmissionId)).orderBy(asc(factionLeader.factionId), asc(factionLeader.rank)))) return {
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
	}));
};

export { GET, POST };
//# sourceMappingURL=_server.ts-DznS19ys.js.map
