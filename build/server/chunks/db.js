import { D as sql, l as ilike, n as asc, o as eq, p as or, r as desc, t as db, u as inArray } from "./client.js";
import { C as schema, S as player, b as clan, c as getLatestWorldLocations, x as factionLeader } from "./game-data.js";
import "./ship-build-links.js";
// node_modules/.pnpm/drizzle-orm@0.45.4_gel@2.1._15582abe11c38d912b968246a6d72a70/node_modules/drizzle-orm/sql/functions/aggregate.js
function count(expression) {
	return sql`count(${expression || sql.raw("*")})`.mapWith(Number);
}
function sum(expression) {
	return sql`sum(${expression})`.mapWith(String);
}
// src/lib/server/db/players-clans.ts
var getClanList = async (rawPage, search = "", sort = "commendations-desc") => {
	const itemsPerPage = 25;
	const page = Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : 1;
	const sortColumn = {
		commendations: clan.commendations,
		members: clan.memberCount,
		id: clan.id,
		tag: clan.tag,
		name: clan.name
	}[sort.replace("-desc", "")] ?? clan.commendations;
	const sortObject = sort.includes("-desc") ? desc(sortColumn) : asc(sortColumn);
	const searchFilter = search.length > 0 ? or(ilike(clan.name, `%${search}%`), ilike(clan.tag, `%${search}%`)) : void 0;
	const tableRowCountQuery = db.select({ count: count() }).from(clan);
	const listQueryBase = db.select({
		id: clan.id,
		name: clan.name,
		tag: clan.tag,
		commendations: clan.commendations,
		memberCount: clan.memberCount
	}).from(clan);
	const listQuery = (searchFilter ? listQueryBase.where(searchFilter) : listQueryBase).orderBy(sortObject, asc(clan.id)).limit(itemsPerPage).offset(itemsPerPage * (page - 1));
	let tableRowCount;
	let items;
	let results;
	if (searchFilter) {
		const [tableRowCountRes, itemsRes, listRes] = await Promise.all([
			tableRowCountQuery,
			db.select({ count: count() }).from(clan).where(searchFilter),
			listQuery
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
	return {
		success: true,
		tableRowCount,
		itemsPerPage,
		items,
		pages,
		results
	};
};
var getClan = async (id) => {
	return {
		success: true,
		results: await db.select({
			id: clan.id,
			name: clan.name,
			tag: clan.tag,
			commendations: clan.commendations,
			memberCount: clan.memberCount,
			quote: clan.quote,
			message1: clan.message1,
			message2: clan.message2,
			updatedAt: clan.updatedAt
		}).from(clan).where(eq(clan.id, id))
	};
};
var getPlayerList = async (rawPage, search = "", sort = "id") => {
	const itemsPerPage = 25;
	const page = Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : 1;
	const sortColumn = {
		id: player.id,
		name: player.name,
		lastOnline: player.lastOnline,
		totalPlayTime: player.playedTimeTotal,
		totalLevels: player.ranksTotal
	}[sort.replace("-desc", "")] ?? player.id;
	const sortObject = sort.includes("-desc") ? desc(sortColumn) : asc(sortColumn);
	const searchFilter = search.length > 0 ? ilike(player.name, `%${search}%`) : void 0;
	const tableRowCountQuery = db.select({ count: count() }).from(player);
	const listQueryBase = db.select({
		id: player.id,
		name: player.name,
		lastOnline: player.lastOnline,
		ranks: player.ranks,
		ranksTotal: player.ranksTotal,
		factionId: player.factionId,
		playedTimeTotal: player.playedTimeTotal,
		clanTag: clan.tag
	}).from(player).leftJoin(clan, eq(player.clanId, clan.id));
	const listQuery = (searchFilter ? listQueryBase.where(searchFilter) : listQueryBase).orderBy(sortObject, asc(player.id)).limit(itemsPerPage).offset(itemsPerPage * (page - 1));
	let tableRowCount;
	let items;
	let results;
	if (searchFilter) {
		const [tableRowCountRes, itemsRes, listRes] = await Promise.all([
			tableRowCountQuery,
			db.select({ count: count() }).from(player).where(searchFilter),
			listQuery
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
	return {
		success: true,
		tableRowCount,
		itemsPerPage,
		items,
		pages,
		results
	};
};
var getPlayer = async (id) => {
	return {
		success: true,
		results: await db.select({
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
			clanRole: player.clanRole
		}).from(player).leftJoin(clan, eq(player.clanId, clan.id)).where(eq(player.id, id))
	};
};
var getClanMembers = async (id) => {
	return {
		success: true,
		results: await db.select({
			id: player.id,
			name: player.name,
			clanRole: player.clanRole,
			lastOnline: player.lastOnline
		}).from(player).where(eq(player.clanId, id)).orderBy(desc(player.lastOnline))
	};
};
// src/lib/server/db/faction-leaders.ts
var getFactionLeaderLastSubmissionId = async () => {
	const results = await db.select({ submissionId: factionLeader.submissionId }).from(factionLeader).orderBy(desc(factionLeader.submissionId)).limit(1);
	if (results.length === 0) results.push({ submissionId: 0 });
	return {
		success: true,
		results
	};
};
var getFactionLeaders = async (submissionId) => {
	return {
		success: true,
		results: await db.select().from(factionLeader).where(eq(factionLeader.submissionId, submissionId)).orderBy(asc(factionLeader.factionId), asc(factionLeader.rank))
	};
};
var getFactionLeaderHistoryForPlayer = async (playerId) => {
	return {
		success: true,
		results: await db.select().from(factionLeader).where(eq(factionLeader.userId, playerId)).orderBy(desc(factionLeader.createdAt))
	};
};
var getPlayersFromFactionLeaders = async (search = "") => {
	return {
		success: true,
		results: await db.select({
			userId: factionLeader.userId,
			userName: factionLeader.userName,
			timesAsLeader: count().as("timesAsLeader"),
			effort: sum(factionLeader.efforts).mapWith(Number).as("effort"),
			topEffort: sql`MAX(${factionLeader.efforts})`.as("topEffort")
		}).from(factionLeader).where(ilike(factionLeader.userName, `%${search}%`)).groupBy(factionLeader.userId, factionLeader.userName).orderBy(desc(sql`effort`), asc(factionLeader.userName)).limit(100)
	};
};
var getFactionEffortFromFactionLeaders = async () => {
	return {
		success: true,
		results: await db.select({
			factionId: factionLeader.factionId,
			effort: sum(factionLeader.efforts).mapWith(Number).as("effort"),
			topEffort: sql`MAX(${factionLeader.efforts})`.as("topEffort"),
			fromDate: sql`MIN(${factionLeader.createdAt})`.as("fromDate"),
			toDate: sql`MAX(${factionLeader.createdAt})`.as("toDate")
		}).from(factionLeader).groupBy(factionLeader.factionId).orderBy(desc(sql`effort`), asc(factionLeader.factionId))
	};
};
var getFactionEffortFromFactionLeadersWeekly = async () => {
	return {
		success: true,
		results: await db.select({
			factionId: factionLeader.factionId,
			effort: sum(factionLeader.efforts).mapWith(Number).as("effort"),
			createdAt: sql`MIN(${factionLeader.createdAt})`.as("created_at")
		}).from(factionLeader).groupBy(factionLeader.factionId, factionLeader.submissionId).orderBy(asc(factionLeader.submissionId), asc(factionLeader.factionId))
	};
};
var getFactionLeaderSubmissions = async () => {
	const factionEfforts = db.select({
		submissionId: factionLeader.submissionId,
		factionId: factionLeader.factionId,
		factionEfforts: sum(factionLeader.efforts).mapWith(Number).as("faction_efforts")
	}).from(factionLeader).groupBy(factionLeader.submissionId, factionLeader.factionId).as("sq");
	const topFactionEfforts = db.selectDistinctOn([factionEfforts.submissionId], {
		submissionId: factionEfforts.submissionId,
		factionId: factionEfforts.factionId,
		factionEfforts: factionEfforts.factionEfforts
	}).from(factionEfforts).orderBy(factionEfforts.submissionId, desc(factionEfforts.factionEfforts)).as("top_sq");
	return {
		success: true,
		results: await db.select({
			submissionId: factionLeader.submissionId,
			updatedAt: sql`MAX(${factionLeader.updatedAt})`.as("updated_at"),
			totalEfforts: sum(factionLeader.efforts).mapWith(Number).as("total_efforts"),
			topFactionEffortsId: topFactionEfforts.factionId,
			topFactionEfforts: topFactionEfforts.factionEfforts
		}).from(factionLeader).leftJoin(topFactionEfforts, eq(factionLeader.submissionId, topFactionEfforts.submissionId)).groupBy(factionLeader.submissionId, topFactionEfforts.factionId, topFactionEfforts.factionEfforts).orderBy(desc(factionLeader.submissionId))
	};
};
// src/lib/server/db/world-map.ts
var getTerritoryStateLastSubmissionId = async () => {
	const results = await db.select({ submissionId: schema.territoryState.submissionId }).from(schema.territoryState).orderBy(desc(schema.territoryState.submissionId)).limit(1);
	if (results.length === 0) results.push({ submissionId: 0 });
	return {
		success: true,
		results
	};
};
var getTerritoryStates = async (submissionId) => {
	return {
		success: true,
		results: await db.select().from(schema.territoryState).where(eq(schema.territoryState.submissionId, submissionId)).orderBy(asc(schema.territoryState.factionId), asc(schema.territoryState.territoryId))
	};
};
var getTerritoryConflictLastSubmissionId = async () => {
	const results = await db.select({ submissionId: schema.territoryConflict.submissionId }).from(schema.territoryConflict).orderBy(desc(schema.territoryConflict.submissionId)).limit(1);
	if (results.length === 0) results.push({ submissionId: 0 });
	return {
		success: true,
		results
	};
};
var getTerritoryConflicts = async (submissionId) => {
	return {
		success: true,
		results: await db.select().from(schema.territoryConflict).where(eq(schema.territoryConflict.submissionId, submissionId)).orderBy(asc(schema.territoryConflict.territoryId), asc(schema.territoryConflict.isDefender))
	};
};
var getTerritoryConflictModifiers = async () => {
	return {
		success: true,
		results: await db.select().from(schema.territoryConflictModifier)
	};
};
var getTerritoryConflictModifiersByConflictId = async (conflictIds) => {
	if (conflictIds.length === 0) return {
		success: true,
		results: []
	};
	return {
		success: true,
		results: await db.select({
			conflictId: schema.territoryConflictModifierPair.conflictId,
			modifierId: schema.territoryConflictModifierPair.modifierId,
			modifier: schema.territoryConflictModifier.modifier,
			amount: schema.territoryConflictModifier.amount,
			additionalInfo: schema.territoryConflictModifier.additionalInfo
		}).from(schema.territoryConflictModifierPair).where(inArray(schema.territoryConflictModifierPair.conflictId, conflictIds)).innerJoin(schema.territoryConflictModifier, eq(schema.territoryConflictModifierPair.modifierId, schema.territoryConflictModifier.id))
	};
};
var getEntityWorldLocations = async () => {
	const versionedLocations = await getLatestWorldLocations();
	return {
		success: true,
		results: versionedLocations && versionedLocations.length > 0 ? [{ json: versionedLocations }] : []
	};
};
var getTerritoryConflictLog = async () => {
	return {
		success: true,
		results: await db.select().from(schema.territoryConflictLog).orderBy(desc(schema.territoryConflictLog.time), asc(schema.territoryConflictLog.type)).limit(300)
	};
};
var getWorldEvents = async () => {
	return {
		success: true,
		results: await db.select().from(schema.worldEvent).orderBy(sql`${schema.worldEvent.completeTime} DESC NULLS FIRST, ${schema.worldEvent.startTime} DESC`)
	};
};
// src/lib/server/db/index.ts
var query = {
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
	getWorldEvents
};
export { getFactionLeaderSubmissions as a, getClanList as c, getFactionLeaderHistoryForPlayer as i, getClanMembers as l, getFactionEffortFromFactionLeaders as n, getPlayersFromFactionLeaders as o, getFactionEffortFromFactionLeadersWeekly as r, getClan as s, query as t, getPlayer as u };

//# sourceMappingURL=db.js.map