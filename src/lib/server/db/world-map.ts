import { asc, desc, eq, inArray, sql } from 'drizzle-orm';
import { getLatestWorldLocations } from '../server-config/game-data.ts';
import { db } from './client.ts';
import { schema } from './schema.ts';

export const getTerritoryStateLastSubmissionId = async () => {
	const results = await db
		.select({
			submissionId: schema.territoryState.submissionId,
		})
		.from(schema.territoryState)
		.orderBy(desc(schema.territoryState.submissionId))
		.limit(1);
	if (results.length === 0) {
		results.push({ submissionId: 0 });
	}
	return { success: true, results };
};

export const getTerritoryStates = async (submissionId: number) => {
	const results = await db
		.select()
		.from(schema.territoryState)
		.where(eq(schema.territoryState.submissionId, submissionId))
		.orderBy(asc(schema.territoryState.factionId), asc(schema.territoryState.territoryId));
	return { success: true, results };
};

export const getTerritoryConflictLastSubmissionId = async () => {
	const results = await db
		.select({
			submissionId: schema.territoryConflict.submissionId,
		})
		.from(schema.territoryConflict)
		.orderBy(desc(schema.territoryConflict.submissionId))
		.limit(1);
	if (results.length === 0) {
		results.push({ submissionId: 0 });
	}
	return { success: true, results };
};

export const getTerritoryConflicts = async (submissionId: number) => {
	const results = await db
		.select()
		.from(schema.territoryConflict)
		.where(eq(schema.territoryConflict.submissionId, submissionId))
		.orderBy(asc(schema.territoryConflict.territoryId), asc(schema.territoryConflict.isDefender));
	return { success: true, results };
};

export const getTerritoryConflictModifiers = async () => {
	const results = await db.select().from(schema.territoryConflictModifier);
	return { success: true, results };
};

export const getTerritoryConflictModifiersByConflictId = async (conflictIds: number[]) => {
	if (conflictIds.length === 0) {
		return { success: true, results: [] };
	}
	const results = await db
		.select({
			conflictId: schema.territoryConflictModifierPair.conflictId,
			modifierId: schema.territoryConflictModifierPair.modifierId,
			modifier: schema.territoryConflictModifier.modifier,
			amount: schema.territoryConflictModifier.amount,
			additionalInfo: schema.territoryConflictModifier.additionalInfo,
		})
		.from(schema.territoryConflictModifierPair)
		.where(inArray(schema.territoryConflictModifierPair.conflictId, conflictIds))
		.innerJoin(
			schema.territoryConflictModifier,
			eq(schema.territoryConflictModifierPair.modifierId, schema.territoryConflictModifier.id),
		);
	return { success: true, results };
};

export const getEntityWorldLocations = async () => {
	const versionedLocations = await getLatestWorldLocations();
	return {
		success: true,
		results:
			versionedLocations && versionedLocations.length > 0 ? [{ json: versionedLocations }] : [],
	};
};

export const getTerritoryConflictLog = async () => {
	const results = await db
		.select()
		.from(schema.territoryConflictLog)
		.orderBy(desc(schema.territoryConflictLog.time), asc(schema.territoryConflictLog.type))
		.limit(300);
	return { success: true, results };
};

export const getWorldEvents = async () => {
	const results = await db
		.select()
		.from(schema.worldEvent)
		.orderBy(
			sql`${schema.worldEvent.completeTime} DESC NULLS FIRST, ${schema.worldEvent.startTime} DESC`,
		);
	return { success: true, results };
};
