import type { RequestHandler } from './$types';
import { getPlayersFromFactionLeaders } from '#lib/server/db/index.ts';

export const GET: RequestHandler = async ({ url }) => {
	const search = url.searchParams.get('search') || '';
	const players = await getPlayersFromFactionLeaders(search);
	return Response.json(players);
};
