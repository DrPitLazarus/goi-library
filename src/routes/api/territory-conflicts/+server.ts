import type { RequestHandler } from './$types';
import { db, query } from '#lib/server/db/index.ts';
import {
	INGEST_LOCK_IDS,
	isFiniteNumber,
	isNonEmptyString,
	isRecord,
	isSafeInt,
	parseJsonBody,
	parseOptionalInt,
} from '#lib/server/api-security.ts';
import {
	territoryConflict,
	territoryConflictModifier,
	territoryConflictModifierPair,
} from '#lib/server/db/schema.ts';
import { asc, desc, eq, sql } from 'drizzle-orm';
import isEqual from 'lodash/isEqual';
import uniqWith from 'lodash/uniqWith';

interface ConflictModifierInput {
	modifier: string;
	amount: number;
	additionalInfo: string | null;
}

interface ConflictInput {
	territoryId: number;
	factionId: number;
	isDefender: boolean;
	efforts: number;
	goal: number;
	additionalGoal: number;
	wall: number;
	leadersDeployedCount: number;
}

export const GET: RequestHandler = async () => {
	const lastSubmissionId = (await query.getTerritoryConflictLastSubmissionId()).results[0]
		.submissionId;
	const lastConflicts = await query.getTerritoryConflicts(lastSubmissionId);
	return Response.json(lastConflicts);
};

export const POST: RequestHandler = async ({ request }) => {
	const parsed = await parseJsonBody(request);
	if (!parsed.ok) return parsed.response;

	const rawJson = parsed.data;
	if (!isRecord(rawJson) || !Array.isArray(rawJson.data)) {
		return Response.json({ success: false, message: 'Invalid conflict payload.' }, { status: 400 });
	}

	const submitterId = parseOptionalInt(rawJson.submitterId) ?? -1;
	const allModifiers: ConflictModifierInput[] = [];
	const transformedConflicts: ConflictInput[] = [];
	const conflictModifierPairs: Array<{ index: number; modifiers: ConflictModifierInput[] }> = [];

	let conflictEntryCount = 0;
	for (const conflict of rawJson.data) {
		if (
			!isRecord(conflict) ||
			!isSafeInt(conflict.LocationId) ||
			!isRecord(conflict.Attacker) ||
			!isRecord(conflict.Defender)
		) {
			return Response.json({ success: false, message: 'Invalid conflict entry.' }, { status: 400 });
		}

		const territoryId = conflict.LocationId;
		for (const [index, side] of [conflict.Attacker, conflict.Defender].entries()) {
			if (
				!isSafeInt(side.FactionId) ||
				!isSafeInt(side.Efforts) ||
				!isSafeInt(side.Goal) ||
				!isSafeInt(side.AdditionalGoal) ||
				!isSafeInt(side.Wall) ||
				!isSafeInt(side.LeaderVoteLevel)
			) {
				return Response.json(
					{ success: false, message: 'Invalid conflict side entry.' },
					{ status: 400 },
				);
			}

			transformedConflicts.push({
				territoryId,
				factionId: side.FactionId,
				isDefender: index === 1,
				efforts: side.Efforts,
				goal: side.Goal,
				additionalGoal: side.AdditionalGoal,
				wall: side.Wall,
				leadersDeployedCount: side.LeaderVoteLevel,
			});

			const rawModifiers =
				side.Modifiers === undefined || side.Modifiers === null ? [] : side.Modifiers;
			if (!Array.isArray(rawModifiers)) {
				return Response.json(
					{ success: false, message: 'Invalid conflict modifiers.' },
					{ status: 400 },
				);
			}

			if (rawModifiers.length > 0) {
				const parsedModifiers: ConflictModifierInput[] = [];
				for (const mod of rawModifiers) {
					if (!isRecord(mod) || !isNonEmptyString(mod.Modifier) || !isFiniteNumber(mod.Amount)) {
						return Response.json(
							{ success: false, message: 'Invalid modifier entry.' },
							{ status: 400 },
						);
					}
					const additionalInfo =
						mod.AdditionalInfo === null || mod.AdditionalInfo === undefined
							? null
							: String(mod.AdditionalInfo);
					parsedModifiers.push({
						modifier: mod.Modifier,
						amount: Number(mod.Amount.toFixed(2)),
						additionalInfo,
					});
				}
				allModifiers.push(...parsedModifiers);
				conflictModifierPairs.push({
					index: conflictEntryCount,
					modifiers: parsedModifiers,
				});
			}

			conflictEntryCount++;
		}
	}

	if (transformedConflicts.length === 0) {
		return Response.json({ success: false, message: 'No conflicts.' }, { status: 400 });
	}

	const uniqueInputModifiers = uniqWith(allModifiers, isEqual);

	const result = await db.transaction(async (tx) => {
		await tx.execute(sql`SELECT pg_advisory_xact_lock(${INGEST_LOCK_IDS.TERRITORY_CONFLICTS})`);

		let dbConflictModifiers = await tx.select().from(territoryConflictModifier);
		if (uniqueInputModifiers.length > 0) {
			const existingKeys = new Set(
				dbConflictModifiers.map(
					(m) => `${m.modifier}\0${Number(m.amount).toFixed(2)}\0${m.additionalInfo ?? ''}`,
				),
			);
			const modifiersNotInTable = uniqueInputModifiers
				.filter(
					(m) =>
						!existingKeys.has(`${m.modifier}\0${m.amount.toFixed(2)}\0${m.additionalInfo ?? ''}`),
				)
				.map((m) => ({ ...m, submitterId }));

			if (modifiersNotInTable.length > 0) {
				await tx
					.insert(territoryConflictModifier)
					.values(modifiersNotInTable)
					.onConflictDoNothing();
				dbConflictModifiers = await tx.select().from(territoryConflictModifier);
			}
		}

		const [lastRow] = await tx
			.select({ submissionId: territoryConflict.submissionId })
			.from(territoryConflict)
			.orderBy(desc(territoryConflict.submissionId))
			.limit(1);
		const lastSubmissionId = lastRow?.submissionId ?? 0;

		const lastConflicts = await tx
			.select({
				territoryId: territoryConflict.territoryId,
				factionId: territoryConflict.factionId,
				isDefender: territoryConflict.isDefender,
				efforts: territoryConflict.efforts,
				goal: territoryConflict.goal,
				additionalGoal: territoryConflict.additionalGoal,
				wall: territoryConflict.wall,
				leadersDeployedCount: territoryConflict.leadersDeployedCount,
			})
			.from(territoryConflict)
			.where(eq(territoryConflict.submissionId, lastSubmissionId))
			.orderBy(asc(territoryConflict.territoryId), asc(territoryConflict.isDefender));

		if (isEqual(transformedConflicts, lastConflicts)) {
			return { success: true, message: 'Current. Database not updated.' };
		}

		const rowsToInsert = transformedConflicts.map((conflict) => ({
			...conflict,
			submissionId: lastSubmissionId + 1,
			submitterId,
		}));

		const returnedIds = await tx
			.insert(territoryConflict)
			.values(rowsToInsert)
			.returning({ id: territoryConflict.id });

		if (returnedIds.length !== rowsToInsert.length) {
			throw new Error('Unexpected conflict insert count.');
		}

		if (conflictModifierPairs.length > 0) {
			const modifierLookup = new Map<string, number>();
			for (const item of dbConflictModifiers) {
				modifierLookup.set(
					`${item.modifier}\0${Number(item.amount).toFixed(2)}\0${item.additionalInfo ?? ''}`,
					item.id,
				);
			}

			const pairsToInsert: Array<{ conflictId: number; modifierId: number }> = [];
			for (const conflictModifierPair of conflictModifierPairs) {
				const returnedRow = returnedIds[conflictModifierPair.index];
				if (!returnedRow) continue;
				for (const modifier of conflictModifierPair.modifiers) {
					const modifierId = modifierLookup.get(
						`${modifier.modifier}\0${modifier.amount.toFixed(2)}\0${modifier.additionalInfo ?? ''}`,
					);
					if (modifierId) {
						pairsToInsert.push({ conflictId: returnedRow.id, modifierId });
					}
				}
			}

			if (pairsToInsert.length > 0) {
				await tx.insert(territoryConflictModifierPair).values(pairsToInsert).onConflictDoNothing();
			}
		}

		return { success: true };
	});

	return Response.json(result);
};
