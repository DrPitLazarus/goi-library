import type { PageServerLoad } from './$types';
import { query } from '#lib/server/db/index.ts';
import { error } from '@sveltejs/kit';

export const load = (async ({ params, url }) => {
	let title = 'World Map Missions';
	const rawWorldEvents = await query.getWorldEvents();
	const worldEvents = {
		...rawWorldEvents,
		results: rawWorldEvents.results.map((event) => ({
			...event,
			logs: (event.logs ?? []).map(({ itemId, time, itemName, itemType, itemAmount }) => ({
				itemId,
				time,
				...(itemName !== undefined ? { itemName } : {}),
				...(itemType !== undefined ? { itemType } : {}),
				...(itemAmount !== undefined ? { itemAmount } : {}),
			})),
		})),
	};

	return {
		title,
		breadcrumbs: [{ name: title, href: url.pathname }],
		worldEvents,
	};
}) satisfies PageServerLoad;
