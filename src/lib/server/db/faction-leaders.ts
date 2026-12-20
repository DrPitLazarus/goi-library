import { asc, count, desc, eq, ilike, sql, sum } from 'drizzle-orm';
import { db } from './client.ts';
import { factionLeader } from './schema.ts';

export const getFactionLeaderLastSubmissionId = async () => {
	const results = await db
		.select({
			submissionId: factionLeader.submissionId,
		})
		.from(factionLeader)
		.orderBy(desc(factionLeader.submissionId))
		.limit(1);
	if (results.length === 0) {
		results.push({ submissionId: 0 });
	}
	return { success: true, results };
};

export const getFactionLeaders = async (submissionId: number) => {
	const results = await db
		.select()
		.from(factionLeader)
		.where(eq(factionLeader.submissionId, submissionId))
		.orderBy(asc(factionLeader.factionId), asc(factionLeader.rank));
	return { success: true, results };
};

export const getFactionLeaderHistoryForPlayer = async (playerId: number) => {
	const results = await db
		.select()
		.from(factionLeader)
		.where(eq(factionLeader.userId, playerId))
		.orderBy(desc(factionLeader.createdAt));
	return { success: true, results };
};

export const getPlayersFromFactionLeaders = async (search: string = '') => {
	const results = await db
		.select({
			userId: factionLeader.userId,
			userName: factionLeader.userName,
			timesAsLeader: count().as('timesAsLeader'),
			effort: sum(factionLeader.efforts).mapWith(Number).as('effort'),
			topEffort: sql<number>`MAX(${factionLeader.efforts})`.as('topEffort'),
		})
		.from(factionLeader)
		.where(ilike(factionLeader.userName, `%${search}%`))
		.groupBy(factionLeader.userId, factionLeader.userName)
		.orderBy(desc(sql`effort`), asc(factionLeader.userName))
		.limit(100);
	return { success: true, results };
};

export const getFactionEffortFromFactionLeaders = async () => {
	const results = await db
		.select({
			factionId: factionLeader.factionId,
			effort: sum(factionLeader.efforts).mapWith(Number).as('effort'),
			topEffort: sql<number>`MAX(${factionLeader.efforts})`.as('topEffort'),
			fromDate: sql<Date>`MIN(${factionLeader.createdAt})`.as('fromDate'),
			toDate: sql<Date>`MAX(${factionLeader.createdAt})`.as('toDate'),
		})
		.from(factionLeader)
		.groupBy(factionLeader.factionId)
		.orderBy(desc(sql`effort`), asc(factionLeader.factionId));
	return { success: true, results };
};

export const getFactionEffortFromFactionLeadersWeekly = async () => {
	const results = await db
		.select({
			factionId: factionLeader.factionId,
			effort: sum(factionLeader.efforts).mapWith(Number).as('effort'),
			createdAt: sql<Date>`MIN(${factionLeader.createdAt})`.as('created_at'),
		})
		.from(factionLeader)
		.groupBy(factionLeader.factionId, factionLeader.submissionId)
		.orderBy(asc(factionLeader.submissionId), asc(factionLeader.factionId));
	return { success: true, results };
};

export const getFactionLeaderSubmissions = async () => {
	const factionEfforts = db
		.select({
			submissionId: factionLeader.submissionId,
			factionId: factionLeader.factionId,
			factionEfforts: sum(factionLeader.efforts).mapWith(Number).as('faction_efforts'),
		})
		.from(factionLeader)
		.groupBy(factionLeader.submissionId, factionLeader.factionId)
		.as('sq');
	const topFactionEfforts = db
		.selectDistinctOn([factionEfforts.submissionId], {
			submissionId: factionEfforts.submissionId,
			factionId: factionEfforts.factionId,
			factionEfforts: factionEfforts.factionEfforts,
		})
		.from(factionEfforts)
		.orderBy(factionEfforts.submissionId, desc(factionEfforts.factionEfforts))
		.as('top_sq');
	const results = await db
		.select({
			submissionId: factionLeader.submissionId,
			updatedAt: sql<Date>`MAX(${factionLeader.updatedAt})`.as('updated_at'),
			totalEfforts: sum(factionLeader.efforts).mapWith(Number).as('total_efforts'),
			topFactionEffortsId: topFactionEfforts.factionId,
			topFactionEfforts: topFactionEfforts.factionEfforts,
		})
		.from(factionLeader)
		.leftJoin(topFactionEfforts, eq(factionLeader.submissionId, topFactionEfforts.submissionId))
		.groupBy(
			factionLeader.submissionId,
			topFactionEfforts.factionId,
			topFactionEfforts.factionEfforts,
		)
		.orderBy(desc(factionLeader.submissionId));
	return { success: true, results };
};
