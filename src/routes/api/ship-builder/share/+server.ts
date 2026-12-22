import type { RequestHandler } from './$types';
import { createShipBuildLink, getShipBuildLinkByHash } from '#lib/server/db/ship-build-links.ts';
import {
	getShipBuilderDataForVersion,
	resolveServerConfigVersion,
} from '#lib/server/server-config.ts';
import {
	checkShareRateLimit,
	computeShipBuildContentHash,
	MAX_ENCODED_BUILD_LENGTH,
} from '#lib/server/ship-build-link-utils.ts';
import { decodeShipBuild, encodeShipBuild, sanitizeShipBuild } from '#lib/ship-builder.ts';

export const POST: RequestHandler = async ({ request, url, getClientAddress }) => {
	let body: unknown;
	try {
		body = await request.json();
	} catch {
		return Response.json({ error: 'Invalid JSON body.' }, { status: 400 });
	}

	const rec = body && typeof body === 'object' ? (body as Record<string, unknown>) : {};
	const rawEncoded = rec.encoded;
	if (
		typeof rawEncoded !== 'string' ||
		rawEncoded.trim().length === 0 ||
		rawEncoded.length > MAX_ENCODED_BUILD_LENGTH
	) {
		return Response.json({ error: 'Invalid or oversized build code.' }, { status: 400 });
	}

	const requestedVersionId =
		typeof rec.versionId === 'number' && Number.isInteger(rec.versionId) && rec.versionId > 0
			? rec.versionId
			: null;

	const versionUrl = new URL(url.href);
	if (requestedVersionId !== null) {
		versionUrl.searchParams.set('v', String(requestedVersionId));
	} else {
		versionUrl.searchParams.delete('v');
	}

	let serverConfig;
	try {
		serverConfig = await resolveServerConfigVersion(versionUrl);
	} catch {
		return Response.json({ error: 'Server config version not found.' }, { status: 404 });
	}

	const selectedVersionId = serverConfig.selectedVersion?.id ?? null;
	if (selectedVersionId === null) {
		return Response.json({ error: 'No server config version available.' }, { status: 404 });
	}

	const isLatestVersion = selectedVersionId === serverConfig.latestVersion?.id;
	const { ships, guns, classSkillSlots, skillsByType } = await getShipBuilderDataForVersion(
		selectedVersionId,
		isLatestVersion,
	);

	const decoded = decodeShipBuild(rawEncoded.trim());
	if (
		!decoded ||
		typeof decoded.shipId !== 'number' ||
		!ships.some((s) => s.id === decoded.shipId)
	) {
		return Response.json({ error: 'Invalid ship build.' }, { status: 400 });
	}

	const sanitized = sanitizeShipBuild(decoded, ships, guns, classSkillSlots, skillsByType);
	const canonicalEncoded = encodeShipBuild(sanitized);
	const storedVersionId = serverConfig.isHistoric ? selectedVersionId : null;
	const contentHash = computeShipBuildContentHash(canonicalEncoded, storedVersionId);

	// Deduplicated links return immediately without consuming rate limit quota
	const existingCode = await getShipBuildLinkByHash(contentHash);
	if (existingCode) {
		const path = `/ship-builder/${existingCode}`;
		return Response.json({ code: existingCode, path, url: `${url.origin}${path}` });
	}

	let clientIp = 'unknown';
	try {
		clientIp = getClientAddress();
	} catch {
		// Adapter may not provide client IP in certain environments
	}

	const rateLimit = checkShareRateLimit(clientIp);
	if (!rateLimit.allowed) {
		return Response.json(
			{ error: 'Too many short links created. Please try again later.' },
			{
				status: 429,
				headers: { 'Retry-After': String(rateLimit.retryAfterSeconds) },
			},
		);
	}

	const { code } = await createShipBuildLink({
		contentHash,
		encoded: canonicalEncoded,
		versionId: storedVersionId,
	});
	const path = `/ship-builder/${code}`;
	return Response.json({ code, path, url: `${url.origin}${path}` }, { status: 201 });
};
