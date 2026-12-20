import { getPlayer } from '#lib/server/db/index.ts';
import { parsePlayerName } from '#lib/shared.ts';
import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

export const load = (async ({ params, url }) => {
	let title = 'Player Detail';
	if (!/^\d+$/.test(params.id)) error(404, 'Player not found or not scanned yet.');
	const playerId = Number(params.id);
	if (!Number.isSafeInteger(playerId)) error(404, 'Player not found or not scanned yet.');
	const player = await getPlayer(playerId);
	if (player.results.length !== 1) error(404, 'Player not found or not scanned yet.');
	const p = player.results[0];
	const clanTag = p.clanId !== 0 && p.clanTag !== null ? `[${p.clanTag}] ` : '';
	const playerName = parsePlayerName(p.name).displayName;
	title = `Player: ${clanTag}${playerName}`;

	return {
		title,
		breadcrumbs: [
			{ name: 'Players', href: '/players' },
			{ name: 'Player Detail', href: url.pathname },
		],
		player,
		playerName,
	};
}) satisfies PageServerLoad;
