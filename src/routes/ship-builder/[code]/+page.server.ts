import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { getShipBuildLinkByCode } from '#lib/server/db/ship-build-links.ts';
import { isValidShortCode } from '#lib/server/ship-build-link-utils.ts';
import { loadShipBuilderPageData } from '#lib/server/ship-builder-page.ts';

export const load = (async ({ params, url, setHeaders }) => {
	if (!isValidShortCode(params.code)) {
		error(404, 'Build link not found.');
	}

	const link = await getShipBuildLinkByCode(params.code);
	if (!link) {
		error(404, 'Build link not found.');
	}

	return loadShipBuilderPageData({
		url,
		setHeaders,
		encodedOverride: link.encoded,
		versionIdOverride: link.versionId,
		shortCode: link.code,
	});
}) satisfies PageServerLoad;
