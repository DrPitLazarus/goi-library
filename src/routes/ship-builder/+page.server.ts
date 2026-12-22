import type { PageServerLoad } from './$types';
import { loadShipBuilderPageData } from '#lib/server/ship-builder-page.ts';

export const load = (async ({ url, setHeaders }) => {
	return loadShipBuilderPageData({ url, setHeaders });
}) satisfies PageServerLoad;
