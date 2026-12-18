import { building, dev } from '$app/environment';
import { env } from '$env/dynamic/private';
import { drizzle } from 'drizzle-orm/postgres-js';
import { clan, factionLeader, player, schema } from './schema';
import postgres from 'postgres';
import { asc, count, desc, eq, or, inArray, ilike, sum, sql } from 'drizzle-orm';
import type { PgColumn } from 'drizzle-orm/pg-core';
import { getLatestWorldLocations } from '../server-config';

const dbUrl = dev ? env.DB_URL_DEV : env.DB_URL_PROD;
if (!building && !dbUrl) {
	throw new Error(`${dev ? 'DB_URL_DEV' : 'DB_URL_PROD'} is not set`);
}
const client = postgres(dbUrl ?? '');
export const db = drizzle({ client, casing: 'snake_case' });

export const getClanList = async (
	rawPage: number,
	search: string = '',
	sort: string = 'commendations-desc',
) => {
	const itemsPerPage = 25;
	const page = Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : 1;

	const sortColumns: { [key: string]: PgColumn } = {
		commendations: clan.commendations,
		members: clan.memberCount,
		id: clan.id,
		tag: clan.tag,
		name: clan.name,
	};
	const sortColumn = sortColumns[sort.replace('-desc', '')] ?? clan.commendations;
	const sortObject = sort.includes('-desc') ? desc(sortColumn) : asc(sortColumn);

	const searchFilter =
		search.length > 0
			? or(ilike(clan.name, `%${search}%`), ilike(clan.tag, `%${search}%`))
			: undefined;

	const tableRowCountQuery = db.select({ count: count() }).from(clan);
	const listQueryBase = db
		.select({
			id: clan.id,
			name: clan.name,
			tag: clan.tag,
			commendations: clan.commendations,
			memberCount: clan.memberCount,
		})
		.from(clan);
	const listQuery = (searchFilter ? listQueryBase.where(searchFilter) : listQueryBase)
		.orderBy(sortObject, asc(clan.id))
		.limit(itemsPerPage)
		.offset(itemsPerPage * (page - 1));

	let tableRowCount: number;
	let items: number;
	let results: Awaited<typeof listQuery>;

	if (searchFilter) {
		const [tableRowCountRes, itemsRes, listRes] = await Promise.all([
			tableRowCountQuery,
			db.select({ count: count() }).from(clan).where(searchFilter),
			listQuery,
		]);
		tableRowCount = tableRowCountRes[0].count;
		items = itemsRes[0].count;
		results = listRes;
	} else {
		const [tableRowCountRes, listRes] = await Promise.all([tableRowCountQuery, listQuery]);
		tableRowCount = tableRowCountRes[0].count;
		items = tableRowCount;
		results = listRes;
	}

	const pages = Math.ceil(items / itemsPerPage);
	return { success: true, tableRowCount, itemsPerPage, items, pages, results };
};

export const getClan = async (id: number) => {
	const results = await db
		.select({
			id: clan.id,
			name: clan.name,
			tag: clan.tag,
			commendations: clan.commendations,
			memberCount: clan.memberCount,
			quote: clan.quote,
			message1: clan.message1,
			message2: clan.message2,
			updatedAt: clan.updatedAt,
		})
		.from(clan)
		.where(eq(clan.id, id));
	return { success: true, results };
};

export const getPlayerList = async (
	rawPage: number,
	search: string = '',
	sort: string = 'id',
) => {
	const itemsPerPage = 25;
	const page = Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : 1;

	const sortColumns: { [key: string]: PgColumn } = {
		id: player.id,
		name: player.name,
		lastOnline: player.lastOnline,
		totalPlayTime: player.playedTimeTotal,
		totalLevels: player.ranksTotal,
	};
	const sortColumn = sortColumns[sort.replace('-desc', '')] ?? player.id;
	const sortObject = sort.includes('-desc') ? desc(sortColumn) : asc(sortColumn);

	const searchFilter = search.length > 0 ? ilike(player.name, `%${search}%`) : undefined;

	const tableRowCountQuery = db.select({ count: count() }).from(player);
	const listQueryBase = db
		.select({
			id: player.id,
			name: player.name,
			lastOnline: player.lastOnline,
			ranks: player.ranks,
			ranksTotal: player.ranksTotal,
			factionId: player.factionId,
			playedTimeTotal: player.playedTimeTotal,
			clanTag: clan.tag,
		})
		.from(player)
		.leftJoin(clan, eq(player.clanId, clan.id));
	const listQuery = (searchFilter ? listQueryBase.where(searchFilter) : listQueryBase)
		.orderBy(sortObject, asc(player.id))
		.limit(itemsPerPage)
		.offset(itemsPerPage * (page - 1));

	let tableRowCount: number;
	let items: number;
	let results: Awaited<typeof listQuery>;

	if (searchFilter) {
		const [tableRowCountRes, itemsRes, listRes] = await Promise.all([
			tableRowCountQuery,
			db.select({ count: count() }).from(player).where(searchFilter),
			listQuery,
		]);
		tableRowCount = tableRowCountRes[0].count;
		items = itemsRes[0].count;
		results = listRes;
	} else {
		const [tableRowCountRes, listRes] = await Promise.all([tableRowCountQuery, listQuery]);
		tableRowCount = tableRowCountRes[0].count;
		items = tableRowCount;
		results = listRes;
	}

	const pages = Math.ceil(items / itemsPerPage);
	return { success: true, tableRowCount, itemsPerPage, items, pages, results };
};

export const getPlayer = async (id: number) => {
	const results = await db
		.select({
			id: player.id,
			name: player.name,
			title: player.title,
			description: player.description,
			joinDate: player.joinDate,
			lastOnline: player.lastOnline,
			updatedAt: player.updatedAt,
			ranks: player.ranks,
			ranksTotal: player.ranksTotal,
			factionId: player.factionId,
			skirmishMatches: player.skirmishMatches,
			allianceMatches: player.allianceMatches,
			playedTime: player.playedTime,
			playedTimeTotal: player.playedTimeTotal,
			clanId: clan.id,
			clanName: clan.name,
			clanTag: clan.tag,
			clanRole: player.clanRole,
		})
		.from(player)
		.leftJoin(clan, eq(player.clanId, clan.id))
		.where(eq(player.id, id));
	return { success: true, results };
};

export const getClanMembers = async (id: number) => {
	const results = await db
		.select({
			id: player.id,
			name: player.name,
			clanRole: player.clanRole,
			lastOnline: player.lastOnline,
		})
		.from(player)
		.where(eq(player.clanId, id))
		.orderBy(desc(player.lastOnline));
	return { success: true, results };
};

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
		results: versionedLocations && versionedLocations.length > 0 ? [{ json: versionedLocations }] : [],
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

export const query = {
	getClanList,
	getClan,
	getPlayerList,
	getClanMembers,
	getFactionLeaderHistoryForPlayer,
	getFactionLeaderLastSubmissionId,
	getFactionLeaders,
	getFactionLeaderSubmissions,
	getTerritoryStateLastSubmissionId,
	getTerritoryStates,
	getTerritoryConflictLastSubmissionId,
	getTerritoryConflictLog,
	getTerritoryConflicts,
	getTerritoryConflictModifiers,
	getTerritoryConflictModifiersByConflictId,
	getEntityWorldLocations,
	getWorldEvents,
};
