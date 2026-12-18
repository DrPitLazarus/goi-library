import type { PageServerLoad } from './$types';

export const load = (async ({ url }) => {
	let title = "Lusse's Travels";
	return {
		title,
		breadcrumbs: [{ name: title, href: url.pathname }],
	};
}) satisfies PageServerLoad;
