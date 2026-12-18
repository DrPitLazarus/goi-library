import { building, dev } from '$app/environment';
import { env } from '$env/dynamic/private';
import { drizzle } from 'drizzle-orm/postgres-js';
import { clan, factionLeader, player, schema } from './schema';
import postgres from 'postgres';
import { asc, count, desc, eq, or, inArray, ilike, sum, sql } from 'drizzle-orm';
import { alias, type PgColumn } from 'drizzle-orm/pg-core';
import { getLatestWorldLocations } from '../server-config';

const dbUrl = dev ? env.DB_URL_DEV : env.DB_URL_PROD;
if (!building && !dbUrl) {
	throw new Error(`${dev ? 'DB_URL_DEV' : 'DB_URL_PROD'} is not set`);
}
const client = postgres(dbUrl ?? '');
export const db = drizzle({ client, casing: 'snake_case' });

export const getCachedRepository = async () => {
	const result = await db
		?.select()
		.from(schema.cachedRepository)
		.orderBy(desc(schema.cachedRepository.createdAt))
		.limit(1);
	return result;
};

export const getSkillConfig = async () => {
	const skillConfig = schema.cachedRepositorySkillConfig;
	const text = schema.cachedRepositoryText;
	const text2 = alias(text, 'text2');
	const result = await db
		?.select({
			activationId: skillConfig.activationId,
			name: skillConfig.name,
			cooldownTime: skillConfig.cooldownTime,
			context: skillConfig.context,
			range: skillConfig.range,
			type: skillConfig.type,
			public: skillConfig.public,
			coopOnly: skillConfig.coopOnly,
			defaultUnlocked: skillConfig.defaultUnlocked,
			goldenAssetId: skillConfig.goldenAssetId,
			specialAbilityId: skillConfig.specialAbilityId,
			nameEn: text.en,
			descriptionEn: text2.en,
		})
		.from(skillConfig)
		.innerJoin(text, eq(skillConfig.nameTextId, text.id))
		.innerJoin(text2, eq(skillConfig.descriptionTextId, text2.id));
	return result;
};

export const getEffects = async (activationIdArray: Array<number>) => {
	const skillEffect = schema.cachedRepositorySkillEffect;
	const result = await db
		?.select({
			activationId: skillEffect.activationId,
			unlockLevel: skillEffect.unlockLevel,
			type: skillEffect.type,
			duration: skillEffect.duration,
			strength: skillEffect.strength,
			scale: skillEffect.scale,
		})
		.from(skillEffect)
		.where(inArray(skillEffect.activationId, activationIdArray))
		.orderBy(asc(skillEffect.type));
	return result;
};

export const getSpecialAbilities = async (activationIdArray: Array<number>) => {
	const specialAbility = schema.cachedRepositorySpecialAbility;
	const result = await db
		?.select({
			id: specialAbility.id,
			activationId: specialAbility.activationId,
			className: specialAbility.className,
			cooldownTime: specialAbility.cooldownTime,
			duration: specialAbility.duration,
			shipwideDisplay: specialAbility.shipwideDisplay,
		})
		.from(specialAbility)
		.where(inArray(specialAbility.activationId, activationIdArray));
	return result;
};

export const getSpecialAbilitiesParams = async () => {
	const specialAbilityParam = schema.cachedRepositorySpecialAbilityParam;
	const result = await db
		?.select({
			specialAbilityId: specialAbilityParam.specialAbilityId,
			key: specialAbilityParam.key,
			value: specialAbilityParam.value,
		})
		.from(specialAbilityParam);
	return result;
};

export const getFloatConstants = async () => {
	const floatConstant = schema.cachedRepositoryFloatConstant;
	const result = await db
		?.select({
			key: floatConstant.key,
			value: floatConstant.value,
		})
		.from(floatConstant)
		.orderBy(asc(floatConstant.key));
	return result;
};

export const getSystemConfiguration = async () => {
	const systemConfiguration = schema.cachedRepositorySystemConfiguration;
	const result = await db
		?.select({
			key: systemConfiguration.key,
			value: systemConfiguration.value,
		})
		.from(systemConfiguration)
		.orderBy(asc(systemConfiguration.key));
	return result;
};

export const getText = async () => {
	const text = schema.cachedRepositoryText;
	const result = await db
		?.select({
			id: text.id,
			key: text.key,
			en: text.en,
		})
		.from(text);
	return result;
};

export const getDifficultyLevels = async () => {
	const level = schema.cachedRepositoryDifficultyLevel;
	const result = await db
		?.select({
			id: level.id,
			name: level.name,
			public: level.public,
			levelLowerBound: level.levelLowerBound,
			levelUpperBound: level.levelUpperBound,
			worldScoreModifier: level.worldScoreModifier,
			enemyBudgetScale: level.enemyBudgetScale,
		})
		.from(level)
		.orderBy(asc(level.worldScoreModifier));
	return result;
};

export const getDifficultyLevelsModifiers = async () => {
	const modifier = schema.cachedRepositoryDifficultyLevelModifier;
	const result = await db
		?.select({
			difficultyLevelId: modifier.difficultyLevelId,
			id: modifier.id,
			team: modifier.team,
			affectsUnits: modifier.affectsUnits,
			effect: modifier.effect,
			strength: modifier.strength,
		})
		.from(modifier)
		.orderBy(desc(modifier.team), asc(modifier.affectsUnits), asc(modifier.effect));
	return result;
};

export const getClanList = async (
	rawPage: number,
	search: string = '',
	sort: string = 'commendations-desc',
) => {
	console.time('getClanList');
	const itemsPerPage = 25;
	const page = Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : 1;

	// Sort logic
	const sortColumns: { [key: string]: PgColumn } = {
		commendations: clan.commendations,
		members: clan.memberCount,
		id: clan.id,
		tag: clan.tag,
		name: clan.name,
	};
	const sortColumn = sortColumns[sort.replace('-desc', '')] ?? clan.commendations;
	const sortObject = sort.includes('-desc') ? desc(sortColumn) : asc(sortColumn);

	// Execute request
	const tableRowCount = (await db.select({ count: count() }).from(clan))[0].count;

	let itemsQuery = db.select({ count: count() }).from(clan).$dynamic();
	if (search.length > 0) {
		itemsQuery = itemsQuery.where(
			or(ilike(clan.name, `%${search}%`), ilike(clan.tag, `%${search}%`)),
		);
	}
	const items = (await itemsQuery)[0].count;
	const pages = Math.ceil(items / itemsPerPage);

	let query = db
		.select({
			id: clan.id,
			name: clan.name,
			tag: clan.tag,
			commendations: clan.commendations,
			memberCount: clan.memberCount,
		})
		.from(clan)
		// Sort by ID if main sort object has multiple same values to keep order consistant.
		.orderBy(sortObject, asc(clan.id))
		.limit(itemsPerPage)
		.offset(itemsPerPage * (page - 1))
		.$dynamic();
	if (search.length > 0) {
		query = query.where(or(ilike(clan.name, `%${search}%`), ilike(clan.tag, `%${search}%`)));
	}
	const results = await query;

	console.timeEnd('getClanList');
	return { success: true, tableRowCount, itemsPerPage, items, pages, results };
};

export const getClan = async (id: number) => {
	console.time('getClan');
	let results = await db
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
	console.timeEnd('getClan');
	return { success: true, results };
};

export const getPlayerList = async (
	rawPage: number,
	search: string = '',
	sort: string = 'id',
) => {
	console.time('getPlayerList');
	const itemsPerPage = 25;
	const page = Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : 1;

	// Sort logic. Key name here is shown in the url.
	const sortColumns: { [key: string]: PgColumn | any } = {
		id: player.id,
		name: player.name,
		lastOnline: player.lastOnline,
		totalPlayTime: player.playedTimeTotal,
		totalLevels: player.ranksTotal,
	};
	const sortColumn = sortColumns[sort.replace('-desc', '')] ?? player.id;
	const sortObject = sort.includes('-desc') ? desc(sortColumn) : asc(sortColumn);

	// Build queries
	const tableRowCountQuery = db.select({ count: count() }).from(player);

	let itemsQuery = db.select({ count: count() }).from(player).$dynamic();
	if (search.length > 0) {
		itemsQuery = itemsQuery.where(ilike(player.name, `%${search}%`));
	}

	let query = db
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
		.leftJoin(clan, eq(player.clanId, clan.id))
		.orderBy(sortObject, asc(player.id))
		.limit(itemsPerPage)
		.offset(itemsPerPage * (page - 1))
		.$dynamic();
	if (search.length > 0) {
		query = query.where(ilike(player.name, `%${search}%`));
	}

	// Execute queries
	const tableRowCount = (await tableRowCountQuery)[0].count;
	const items = (await itemsQuery)[0].count;
	const results = await query;

	const pages = Math.ceil(items / itemsPerPage);

	console.timeEnd('getPlayerList');
	return { success: true, tableRowCount, itemsPerPage, items, pages, results };
};

// export const getPlayerList = async (page: number, search: string = '', sort: string = 'id') => {
//     console.time("getPlayerList");
//     const itemsPerPage = 25;

//     // Sort logic. Key name here is shown in the url.
//     const sortColumns: { [key: string]: MySqlColumn | any } = {
//         id: player.id,
//         name: player.name,
//         lastOnline: player.lastOnline,
//         totalPlayTime: player.playedTimeTotal,
//         totalLevels: player.ranksTotal,
//     }
//     const sortColumn = sortColumns[sort.replace("-desc", "")] ?? sortColumns[0];
//     const sortObject = sort.includes("-desc") ? desc(sortColumn) : asc(sortColumn);

//     // Build queries
//     const tableRowCountQuery = db.select({ count: count() })
//         .from(player);

//     let itemsQuery = db.select({ count: count() })
//         .from(player)
//         .$dynamic();
//     if (search.length > 0) {
//         itemsQuery = itemsQuery.where(like(player.name, `%${search}%`));
//     }

//     let query = db.select(
//         {
//             ...getTableColumns(player),
//             clanName: clan.name,
//             clanTag: clan.tag,
//         }
//     )
//         .from(player)
//         .leftJoin(clan, eq(player.clanId, clan.id))
//         .orderBy(sortObject, asc(player.id))
//         .limit(itemsPerPage)
//         .offset(itemsPerPage * (page - 1))
//         .$dynamic();
//     if (search.length > 0) {
//         query = query.where(like(player.name, `%${search}%`))
//     }

//     // Execute queries
//     const tableRowCount = (await tableRowCountQuery)[0].count;
//     const items = (await itemsQuery)[0].count;
//     const results = await query;

//     const pages = Math.ceil(items / itemsPerPage);

//     console.timeEnd("getPlayerList");
//     return { success: true, tableRowCount, itemsPerPage, items, pages, results };
// };

export const getPlayer = async (id: number) => {
	console.time('getPlayer');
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
	console.timeEnd('getPlayer');
	return { success: true, results };
};

export const getClanMembers = async (id: number) => {
	console.time('getClanMembers');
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
	console.timeEnd('getClanMembers');
	return { success: true, results };
};

export const getFactionLeaderLastSubmissionId = async () => {
	console.time('getFactionLeaderLastSubmissionId');
	const results = await db
		.select({
			submissionId: factionLeader.submissionId,
		})
		.from(factionLeader)
		.orderBy(desc(factionLeader.submissionId))
		.limit(1);
	console.timeEnd('getFactionLeaderLastSubmissionId');
	if (results.length === 0) {
		results.push({ submissionId: 0 });
	}
	return { success: true, results };
};

export const getFactionLeaders = async (submissionId: number) => {
	console.time('getFactionLeaders');
	const results = await db
		.select()
		.from(factionLeader)
		.where(eq(factionLeader.submissionId, submissionId))
		.orderBy(asc(factionLeader.factionId), asc(factionLeader.rank));
	console.timeEnd('getFactionLeaders');
	return { success: true, results };
};

export const getFactionLeaderHistoryForPlayer = async (playerId: number) => {
	console.time('getFactionLeaderHistoryForPlayer');
	const results = await db
		.select()
		.from(factionLeader)
		.where(eq(factionLeader.userId, playerId))
		.orderBy(desc(factionLeader.createdAt));
	console.timeEnd('getFactionLeaderHistoryForPlayer');
	return { success: true, results };
};

export const getPlayersFromFactionLeaders = async (search: string = '') => {
	console.time('getPlayersFromFactionLeaders');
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
	console.timeEnd('getPlayersFromFactionLeaders');
	return { success: true, results };
};

export const getFactionEffortFromFactionLeaders = async () => {
	console.time('getFactionEffortFromFactionLeaders');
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
	console.timeEnd('getFactionEffortFromFactionLeaders');
	return { success: true, results };
};

export const getFactionEffortFromFactionLeadersWeekly = async () => {
	console.time('getFactionEffortFromFactionLeadersWeekly');
	const results = await db
		.select({
			factionId: factionLeader.factionId,
			effort: sum(factionLeader.efforts).mapWith(Number).as('effort'),
			createdAt: sql<Date>`MIN(${factionLeader.createdAt})`.as('created_at'),
		})
		.from(factionLeader)
		.groupBy(factionLeader.factionId, factionLeader.submissionId)
		.orderBy(asc(factionLeader.submissionId), asc(factionLeader.factionId));
	console.timeEnd('getFactionEffortFromFactionLeadersWeekly');
	return { success: true, results };
};

export const getFactionLeaderSubmissions = async () => {
	console.time('getFactionLeaderSubmissions');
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
	console.timeEnd('getFactionLeaderSubmissions');
	return { success: true, results };
};

export const getTerritoryStateLastSubmissionId = async () => {
	console.time('getTerritoryStateLastSubmissionId');
	const results = await db
		.select({
			submissionId: schema.territoryState.submissionId,
		})
		.from(schema.territoryState)
		.orderBy(desc(schema.territoryState.submissionId))
		.limit(1);
	console.timeEnd('getTerritoryStateLastSubmissionId');
	if (results.length === 0) {
		results.push({ submissionId: 0 });
	}
	return { success: true, results };
};

export const getTerritoryStates = async (submissionId: number) => {
	console.time('getTerritoryStates');
	const results = await db
		.select()
		.from(schema.territoryState)
		.where(eq(schema.territoryState.submissionId, submissionId))
		.orderBy(asc(schema.territoryState.factionId), asc(schema.territoryState.territoryId));
	console.timeEnd('getTerritoryStates');
	return { success: true, results };
};

export const getTerritoryConflictLastSubmissionId = async () => {
	console.time('getTerritoryConflictLastSubmissionId');
	const results = await db
		.select({
			submissionId: schema.territoryConflict.submissionId,
		})
		.from(schema.territoryConflict)
		.orderBy(desc(schema.territoryConflict.submissionId))
		.limit(1);
	console.timeEnd('getTerritoryConflictLastSubmissionId');
	if (results.length === 0) {
		results.push({ submissionId: 0 });
	}
	return { success: true, results };
};

export const getTerritoryConflicts = async (submissionId: number) => {
	console.time('getTerritoryConflicts');
	const results = await db
		.select()
		.from(schema.territoryConflict)
		.where(eq(schema.territoryConflict.submissionId, submissionId))
		// orderBy is important for the isEqual check.
		.orderBy(asc(schema.territoryConflict.territoryId), asc(schema.territoryConflict.isDefender));
	// console.log(results);
	console.timeEnd('getTerritoryConflicts');
	return { success: true, results };
};

export const getTerritoryConflictModifiers = async () => {
	console.time('getTerritoryConflictModifiers');
	const results = await db.select().from(schema.territoryConflictModifier);
	console.timeEnd('getTerritoryConflictModifiers');
	return { success: true, results };
};

export const getTerritoryConflictModifiersByConflictId = async (conflictIds: number[]) => {
	console.time('getTerritoryConflictModifiersByConflictId');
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
	console.timeEnd('getTerritoryConflictModifiersByConflictId');
	return { success: true, results };
};

export const getEntityWorldLocations = async () => {
	console.time('getEntityWorldLocations');
	const versionedLocations = await getLatestWorldLocations();
	if (versionedLocations && versionedLocations.length > 0) {
		console.timeEnd('getEntityWorldLocations');
		return { success: true, results: [{ json: versionedLocations }] };
	}

	const results = await db
		.select({ json: sql`${schema.cachedRepository.json}->'Muse.Goi2.Entity.WorldLocation'` })
		.from(schema.cachedRepository)
		.orderBy(desc(schema.cachedRepository.id))
		.limit(1);
	console.timeEnd('getEntityWorldLocations');
	return { success: true, results };
};

export const getTerritoryConflictLog = async () => {
	console.time('getTerritoryConflictLog');
	const results = await db
		.select()
		.from(schema.territoryConflictLog)
		.orderBy(desc(schema.territoryConflictLog.time), asc(schema.territoryConflictLog.type))
		.limit(300);
	console.timeEnd('getTerritoryConflictLog');
	return { success: true, results };
};

export const getWorldEvents = async () => {
	console.time('getWorldEvents');
	const base = db.select().from(schema.worldEvent);
	const results = await base.orderBy(
		sql`${schema.worldEvent.completeTime} DESC NULLS FIRST, ${schema.worldEvent.startTime} DESC`,
	);
	console.timeEnd('getWorldEvents');
	return { success: true, results };
};

export const query = {
	getCachedRepository,
	getSkillConfig,
	getEffects,
	getSpecialAbilities,
	getSpecialAbilitiesParams,
	getFloatConstants,
	getSystemConfiguration,
	getText,
	getDifficultyLevels,
	getDifficultyLevelsModifiers,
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
