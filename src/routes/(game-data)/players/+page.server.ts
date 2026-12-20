import { query } from '#lib/server/db/index.ts';
import type { PageServerLoad } from './$types';

export const load = (async ({ url }) => {
	let title = 'Players';
	const rawPage = url.searchParams.get('page');
	const page = rawPage && /^[1-9]\d*$/.test(rawPage) ? Number(rawPage) : 1;
	const search = url.searchParams.get('search') || '';
	const sort = url.searchParams.get('sort') || 'totalPlayTime-desc';

	const players = await query.getPlayerList(page, search, sort);

	return {
		title,
		breadcrumbs: [{ name: title, href: url.pathname }],
		players,
	};
}) satisfies PageServerLoad;
