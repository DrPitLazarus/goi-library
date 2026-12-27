import {
	checkRateLimit,
	getClientIp,
	isTrustedCustomKitUser,
	isValidSha256,
	parseMetadataJson,
	verifyClientAuthAndOwnership,
} from '#lib/server/customkit.ts';
import { db } from '#lib/server/db/index.ts';
import { customkitModel, customkitPlayerLoadout } from '#lib/server/db/schema.ts';
import { eq, sql } from 'drizzle-orm';
import type { RequestHandler } from './$types';

export const PUT: RequestHandler = async ({ params, request }) => {
	const userId = Number(params.userId);
	if (!Number.isInteger(userId) || userId <= 0) {
		return Response.json({ error: 'Invalid userId.' }, { status: 400 });
	}

	const auth = await verifyClientAuthAndOwnership(request, userId);
	if (!auth.ok) {
		return Response.json({ error: auth.error ?? 'Unauthorized.' }, { status: auth.status ?? 401 });
	}

	if (!isTrustedCustomKitUser(userId, auth.steamId)) {
		const rateKey = `equip:${auth.steamId ?? getClientIp(request)}`;
		if (!checkRateLimit(rateKey, 30, 60 * 1000)) {
			return Response.json({ error: 'Too many equip requests.' }, { status: 429 });
		}
	}

	let body: Record<string, unknown>;
	try {
		body = (await request.json()) as Record<string, unknown>;
	} catch {
		return Response.json({ error: 'Invalid JSON body.' }, { status: 400 });
	}

	const modelId = String(body.modelId ?? body.sha256 ?? '')
		.trim()
		.toLowerCase();
	if (!isValidSha256(modelId)) {
		return Response.json({ error: 'Invalid modelId.' }, { status: 400 });
	}

	const modelRows = await db
		.select({
			modelId: customkitModel.modelId,
			isBanned: customkitModel.isBanned,
		})
		.from(customkitModel)
		.where(eq(customkitModel.modelId, modelId))
		.limit(1);

	if (modelRows.length === 0) {
		return Response.json({ error: 'Model not found on server. Upload it first.' }, { status: 404 });
	}
	if (modelRows[0].isBanned) {
		return Response.json({ error: 'This model has been banned.' }, { status: 403 });
	}

	const metadata = parseMetadataJson(body.metadata);

	await db
		.insert(customkitPlayerLoadout)
		.values({
			userId,
			steamId: auth.steamId,
			authTokenHash: auth.authTokenHash,
			modelId,
			metadata,
		})
		.onConflictDoUpdate({
			target: customkitPlayerLoadout.userId,
			set: {
				modelId,
				metadata,
				...(auth.steamId
					? { steamId: sql<string>`COALESCE(${customkitPlayerLoadout.steamId}, ${auth.steamId})` }
					: {}),
				...(auth.authTokenHash
					? {
							authTokenHash: sql<string>`COALESCE(${customkitPlayerLoadout.authTokenHash}, ${auth.authTokenHash})`,
						}
					: {}),
				updatedAt: sql`NOW()`,
			},
		});

	await db
		.update(customkitModel)
		.set({ lastAccessedAt: sql`NOW()` })
		.where(eq(customkitModel.modelId, modelId));

	return Response.json({
		ok: true,
		userId,
		modelId,
		updatedAt: new Date().toISOString(),
	});
};

export const DELETE: RequestHandler = async ({ params, request }) => {
	const userId = Number(params.userId);
	if (!Number.isInteger(userId) || userId <= 0) {
		return Response.json({ error: 'Invalid userId.' }, { status: 400 });
	}

	const auth = await verifyClientAuthAndOwnership(request, userId);
	if (!auth.ok) {
		return Response.json({ error: auth.error ?? 'Unauthorized.' }, { status: auth.status ?? 401 });
	}

	// Keep the row with modelId = null so the verified userId <-> steamId ownership binding is preserved
	await db
		.update(customkitPlayerLoadout)
		.set({
			modelId: null,
			metadata: {},
			updatedAt: sql`NOW()`,
		})
		.where(eq(customkitPlayerLoadout.userId, userId));

	return Response.json({ ok: true, userId });
};
