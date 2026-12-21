import type { RequestHandler } from './$types';
import { db } from '#lib/server/db/index.ts';
import {
	INGEST_LOCK_IDS,
	isNonEmptyString,
	isRecord,
	isSafeInt,
	parseJsonBody,
	parseOptionalInt,
} from '#lib/server/api-security.ts';
import { hasRecordedCurrentWeek } from '#lib/server/faction-leader-schedule.ts';
import { factionLeader } from '#lib/server/db/schema.ts';
import { asc, desc, eq, sql } from 'drizzle-orm';
import isEqual from 'lodash/isEqual';

export const GET: RequestHandler = async () => {
	return Response.json({ success: false, message: 'Method not allowed.' }, { status: 405 });
};

export const POST: RequestHandler = async ({ request }) => {
	const parsed = await parseJsonBody(request);
	if (!parsed.ok) return parsed.response;

	const body = parsed.data;
	if (!isRecord(body) || !Array.isArray(body.factions)) {
		return Response.json(
			{ success: false, message: 'Error. Missing expected keys.' },
			{ status: 400 },
		);
	}

	const submitterId = parseOptionalInt(body.submitterId);
	const transformedRawJson: Array<{
		factionId: number;
		rank: number;
		userId: number;
		userName: string;
		efforts: number;
	}> = [];

	for (const faction of body.factions) {
		if (
			!isRecord(faction) ||
			!isSafeInt(faction.FactionId) ||
			!Array.isArray(faction.PastLeaders)
		) {
			return Response.json(
				{ success: false, message: 'Invalid faction leader entry.' },
				{ status: 400 },
			);
		}
		for (const leader of faction.PastLeaders) {
			if (
				!isRecord(leader) ||
				!isSafeInt(leader.Rank) ||
				!isSafeInt(leader.UserId) ||
				!isNonEmptyString(leader.UserName) ||
				!isSafeInt(leader.Efforts)
			) {
				return Response.json({ success: false, message: 'Invalid leader entry.' }, { status: 400 });
			}
			transformedRawJson.push({
				factionId: faction.FactionId,
				rank: leader.Rank,
				userId: leader.UserId,
				userName: leader.UserName,
				efforts: leader.Efforts,
			});
		}
	}

	if (transformedRawJson.length === 0) {
		return Response.json(
			{ success: false, message: 'No faction leaders provided.' },
			{ status: 400 },
		);
	}

	const result = await db.transaction(async (tx) => {
		await tx.execute(sql`SELECT pg_advisory_xact_lock(${INGEST_LOCK_IDS.FACTION_LEADERS})`);

		const [lastRow] = await tx
			.select({
				submissionId: factionLeader.submissionId,
				createdAt: factionLeader.createdAt,
			})
			.from(factionLeader)
			.orderBy(desc(factionLeader.submissionId))
			.limit(1);
		if (lastRow && hasRecordedCurrentWeek(lastRow.createdAt)) {
			return { success: true, message: 'Already recorded for this week. Database not updated.' };
		}
		const lastSubmissionId = lastRow?.submissionId ?? 0;

		const lastLeaderRows = await tx
			.select({
				factionId: factionLeader.factionId,
				rank: factionLeader.rank,
				userId: factionLeader.userId,
				userName: factionLeader.userName,
				efforts: factionLeader.efforts,
			})
			.from(factionLeader)
			.where(eq(factionLeader.submissionId, lastSubmissionId))
			.orderBy(asc(factionLeader.factionId), asc(factionLeader.rank));

		if (isEqual(transformedRawJson, lastLeaderRows)) {
			return { success: true, message: 'Current. Database not updated.' };
		}

		const rowsToInsert = transformedRawJson.map((leader) => ({
			submissionId: lastSubmissionId + 1,
			submitterId,
			...leader,
		}));

		await tx.insert(factionLeader).values(rowsToInsert);
		return { success: true };
	});

	return Response.json(result);
};
