import { asc, count, desc, eq, ilike, or } from 'drizzle-orm';
import type { PgColumn } from 'drizzle-orm/pg-core';
import { db } from './client.ts';
import { clan, player } from './schema.ts';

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

export const getPlayerList = async (rawPage: number, search: string = '', sort: string = 'id') => {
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
