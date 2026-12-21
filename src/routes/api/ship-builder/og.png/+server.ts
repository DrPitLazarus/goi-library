import type { RequestHandler } from './$types';
import {
	getShipBuilderDataForVersion,
	resolveServerConfigVersion,
} from '#lib/server/server-config.ts';
import {
	buildShipBuilderOgSvg,
	renderShipBuilderOgPng,
	resolveOgIconDataUris,
} from '#lib/server/ship-builder-og.ts';
import { decodeShipBuild, sanitizeShipBuild } from '#lib/ship-builder.ts';

const OG_CACHE_MAX = 50;
const ogPngCache = new Map<string, Uint8Array>();

export const GET: RequestHandler = async ({ url }) => {
	const serverConfig = await resolveServerConfigVersion(url);
	const selectedVersionId = serverConfig.selectedVersion?.id ?? null;
	if (selectedVersionId === null) {
		return new Response('No server config version available.', { status: 404 });
	}

	const rawB = url.searchParams.get('b') ?? '';
	const cacheKey = `${selectedVersionId}:${rawB}`;
	const cachedPng = ogPngCache.get(cacheKey);
	const cacheControl = serverConfig.isHistoric
		? 'public, max-age=86400, immutable'
		: 'public, max-age=3600, s-maxage=86400';

	if (cachedPng) {
		return new Response(Buffer.from(cachedPng), {
			headers: {
				'Content-Type': 'image/png',
				'Cache-Control': cacheControl,
			},
		});
	}

	const isLatestVersion = selectedVersionId === serverConfig.latestVersion?.id;
	const { ships, guns, classSkillSlots, skillsByType } = await getShipBuilderDataForVersion(
		selectedVersionId,
		isLatestVersion,
	);

	const decoded = decodeShipBuild(rawB);
	const build = sanitizeShipBuild(decoded, ships, guns, classSkillSlots, skillsByType);
	const ship = ships.find((s) => s.id === build.shipId) ?? ships[0] ?? null;

	if (!ship) {
		return new Response('Ship not found.', { status: 404 });
	}

	const icons = await resolveOgIconDataUris(ship, build, guns);
	const svg = buildShipBuilderOgSvg({
		ship,
		build,
		guns,
		classSkillSlots,
		icons,
		versionId: serverConfig.isHistoric ? selectedVersionId : null,
	});
	const png = await renderShipBuilderOgPng(svg);

	if (ogPngCache.size >= OG_CACHE_MAX) {
		const oldestKey = ogPngCache.keys().next().value;
		if (oldestKey !== undefined) {
			ogPngCache.delete(oldestKey);
		}
	}
	ogPngCache.set(cacheKey, png);

	return new Response(Buffer.from(png), {
		headers: {
			'Content-Type': 'image/png',
			'Cache-Control': cacheControl,
		},
	});
};
