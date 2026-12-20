import type { RequestHandler } from './$types';
import { db, query } from '#lib/server/db/index.ts';
import {
	INGEST_LOCK_IDS,
	isRecord,
	isSafeInt,
	parseJsonBody,
	parseOptionalInt,
	parseValidDate,
} from '#lib/server/api-security.ts';
import { territoryState } from '#lib/server/db/schema.ts';
import { asc, between, desc, eq, gte, sql } from 'drizzle-orm';
import isEqual from 'lodash/isEqual';

const WARS: Record<string, { start: Date; end: Date | null }> = {
	'2025-04-30': {
		start: new Date('2025-04-30T00:00:00Z'),
		end: new Date('2025-05-30T23:59:59Z'),
	},
	'2026-11-05': {
		start: new Date('2026-11-05T00:00:00Z'),
		end: null,
	},
};

type TerritoryStateRow = {
	factionId: number;
	allianceId: number;
	territoryId: number;
};

export const GET: RequestHandler = async ({ url }) => {
	if (url.searchParams.size === 0) {
		const lastSubmissionId = (await query.getTerritoryStateLastSubmissionId()).results[0]
			.submissionId;
		const lastStates = await query.getTerritoryStates(lastSubmissionId);
		return Response.json(lastStates);
	}

	const getParam = url.searchParams.get('get');
	if (getParam === 'wars') {
		return Response.json({
			success: true,
			wars: Object.entries(WARS).map(([id, w]) => ({
				id,
				start: w.start.toISOString(),
				end: w.end?.toISOString() ?? null,
			})),
		});
	}

	const warId = url.searchParams.get('war');
	const fromParam = url.searchParams.get('from');
	const toParam = url.searchParams.get('to');

	if (warId !== null || fromParam !== null) {
		let start: Date;
		let end: Date | null = null;

		if (warId !== null) {
			const war = WARS[warId];
			if (!war) {
				return Response.json({ success: false, message: 'Unknown war ID.' }, { status: 404 });
			}
			start = war.start;
			end = war.end;
		} else {
			const parsedFrom = parseValidDate(fromParam);
			if (!parsedFrom) {
				return Response.json({ success: false, message: 'Invalid "from" date.' }, { status: 400 });
			}
			start = parsedFrom;
			if (toParam !== null && toParam !== '') {
				const parsedTo = parseValidDate(toParam);
				if (!parsedTo) {
					return Response.json({ success: false, message: 'Invalid "to" date.' }, { status: 400 });
				}
				end = parsedTo;
			}
		}

		const rangeCondition = end
			? between(territoryState.createdAt, start, end)
			: gte(territoryState.createdAt, start);

		if (getParam === 'sids') {
			const results = await db
				.selectDistinct({
					day: sql`date(${territoryState.createdAt} AT TIME ZONE 'UTC')`,
					createdAt: territoryState.createdAt,
					submissionId: territoryState.submissionId,
				})
				.from(territoryState)
				.where(rangeCondition)
				.orderBy(asc(territoryState.submissionId));
			return Response.json({ success: true, results });
		}

		if (getParam === 'all') {
			const results = await db
				.select({
					createdAt: territoryState.createdAt,
					submissionId: territoryState.submissionId,
					territoryId: territoryState.territoryId,
					factionId: territoryState.factionId,
					allianceId: territoryState.allianceId,
				})
				.from(territoryState)
				.where(rangeCondition)
				.orderBy(asc(territoryState.submissionId));
			return Response.json({ success: true, results });
		}

		return Response.json({ success: false, message: 'Invalid "get" parameter.' }, { status: 400 });
	}

	const sidParam = url.searchParams.get('sid');
	if (sidParam !== null) {
		if (!/^\d+$/.test(sidParam)) {
			return Response.json(
				{ success: false, message: 'Invalid "sid" parameter.' },
				{ status: 400 },
			);
		}
		const submissionId = Number(sidParam);
		if (!Number.isSafeInteger(submissionId)) {
			return Response.json(
				{ success: false, message: 'Invalid "sid" parameter.' },
				{ status: 400 },
			);
		}
		const results = await db
			.select({
				createdAt: territoryState.createdAt,
				submissionId: territoryState.submissionId,
				territoryId: territoryState.territoryId,
				factionId: territoryState.factionId,
				allianceId: territoryState.allianceId,
			})
			.from(territoryState)
			.where(eq(territoryState.submissionId, submissionId));
		return Response.json({ success: true, results });
	}

	return Response.json(null);
};

export const POST: RequestHandler = async ({ request }) => {
	const parsed = await parseJsonBody(request);
	if (!parsed.ok) return parsed.response;

	const rawJson = parsed.data;
	if (!isRecord(rawJson) || typeof rawJson.dataString !== 'string') {
		return Response.json({ success: false, message: 'Invalid data.' }, { status: 400 });
	}

	const submitterId = parseOptionalInt(rawJson.submitterId);
	const rawString = rawJson.dataString;
	const regex = /(?<factionId>\d+)\((?<allianceId>\d+);(?<territoryIds>\[.*?\]);(?<idk>\[.*?\])/gm;
	const matches = [...rawString.matchAll(regex)];
	if (matches.length === 0) {
		return Response.json({ success: false, message: 'Invalid data.' }, { status: 400 });
	}

	const transformedJson: TerritoryStateRow[] = [];

	try {
		for (const match of matches) {
			const groups = match.groups;
			if (!groups) {
				return Response.json({ success: false, message: 'Invalid data.' }, { status: 400 });
			}
			const factionId: unknown = JSON.parse(groups.factionId);
			const allianceId: unknown = JSON.parse(groups.allianceId);
			const territoryIds: unknown = JSON.parse(groups.territoryIds);

			if (!isSafeInt(factionId) || !isSafeInt(allianceId) || !Array.isArray(territoryIds)) {
				return Response.json(
					{ success: false, message: 'Invalid territory state format.' },
					{ status: 400 },
				);
			}

			for (const territoryId of territoryIds) {
				if (!isSafeInt(territoryId)) {
					return Response.json(
						{ success: false, message: 'Invalid territory ID.' },
						{ status: 400 },
					);
				}
				transformedJson.push({
					territoryId,
					factionId,
					allianceId,
				});
			}
		}
	} catch {
		return Response.json(
			{ success: false, message: 'Malformed territory dataString.' },
			{ status: 400 },
		);
	}

	if (transformedJson.length === 0) {
		return Response.json(
			{ success: false, message: 'No territory states found.' },
			{ status: 400 },
		);
	}

	transformedJson.sort((a, b) => a.factionId - b.factionId || a.territoryId - b.territoryId);

	const result = await db.transaction(async (tx) => {
		await tx.execute(sql`SELECT pg_advisory_xact_lock(${INGEST_LOCK_IDS.TERRITORY_STATES})`);

		const [lastRow] = await tx
			.select({ submissionId: territoryState.submissionId })
			.from(territoryState)
			.orderBy(desc(territoryState.submissionId))
			.limit(1);
		const lastSubmissionId = lastRow?.submissionId ?? 0;

		const lastStates = await tx
			.select({
				territoryId: territoryState.territoryId,
				factionId: territoryState.factionId,
				allianceId: territoryState.allianceId,
			})
			.from(territoryState)
			.where(eq(territoryState.submissionId, lastSubmissionId))
			.orderBy(asc(territoryState.factionId), asc(territoryState.territoryId));

		if (isEqual(transformedJson, lastStates)) {
			return { success: true, message: 'Current. Database not updated.' };
		}

		const rowsToInsert = transformedJson.map((territory) => ({
			...territory,
			submissionId: lastSubmissionId + 1,
			submitterId,
		}));

		await tx.insert(territoryState).values(rowsToInsert);
		return { success: true };
	});

	return Response.json(result);
};
