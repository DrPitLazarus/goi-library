import {
	cleanupOrphanedModels,
	deleteModelFileSafe,
	getMaxTotalStorageBytes,
	getStorageDir,
	isAuthorizedAdmin,
	isValidSha256,
} from '#lib/server/customkit.ts';
import { db } from '#lib/server/db/index.ts';
import {
	customkitBannedSteam,
	customkitModel,
	customkitPlayerLoadout,
} from '#lib/server/db/schema.ts';
import { desc, eq, sql } from 'drizzle-orm';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ request }) => {
	if (!isAuthorizedAdmin(request)) {
		return Response.json({ error: 'Unauthorized.' }, { status: 401 });
	}

	const models = await db
		.select()
		.from(customkitModel)
		.orderBy(desc(customkitModel.lastAccessedAt));

	const loadouts = await db.select().from(customkitPlayerLoadout);
	const bannedSteam = await db.select().from(customkitBannedSteam);

	const totalBytes = models.reduce((acc, m) => acc + (m.isBanned ? 0 : m.fileSize), 0);

	return Response.json({
		storageDir: getStorageDir(),
		totalBytes,
		maxTotalBytes: getMaxTotalStorageBytes(),
		modelCount: models.length,
		activeLoadoutCount: loadouts.filter((l) => l.modelId).length,
		models,
		bannedSteam,
	});
};

export const POST: RequestHandler = async ({ request }) => {
	if (!isAuthorizedAdmin(request)) {
		return Response.json({ error: 'Unauthorized.' }, { status: 401 });
	}

	let body: Record<string, unknown>;
	try {
		body = (await request.json()) as Record<string, unknown>;
	} catch {
		return Response.json({ error: 'Invalid JSON body.' }, { status: 400 });
	}

	const action = String(body.action ?? '').trim();

	if (action === 'cleanup') {
		const days = Number(body.maxAgeDays);
		const result = await cleanupOrphanedModels(Number.isFinite(days) && days > 0 ? days : 30);
		return Response.json({ ok: true, ...result });
	}

	if (action === 'setPublic') {
		const modelId = String(body.modelId ?? '')
			.trim()
			.toLowerCase();
		if (!isValidSha256(modelId)) {
			return Response.json({ error: 'Invalid modelId.' }, { status: 400 });
		}
		const isPublic = Boolean(body.isPublic);
		await db
			.update(customkitModel)
			.set({ isPublic, updatedAt: sql`NOW()` })
			.where(eq(customkitModel.modelId, modelId));
		return Response.json({ ok: true, modelId, isPublic });
	}

	if (action === 'banModel') {
		const modelId = String(body.modelId ?? '')
			.trim()
			.toLowerCase();
		if (!isValidSha256(modelId)) {
			return Response.json({ error: 'Invalid modelId.' }, { status: 400 });
		}
		const rows = await db
			.select({ storageKey: customkitModel.storageKey })
			.from(customkitModel)
			.where(eq(customkitModel.modelId, modelId))
			.limit(1);
		if (rows.length > 0) {
			await deleteModelFileSafe(rows[0].storageKey);
		}
		await db
			.update(customkitModel)
			.set({ isBanned: true, isPublic: false, updatedAt: sql`NOW()` })
			.where(eq(customkitModel.modelId, modelId));
		await db
			.update(customkitPlayerLoadout)
			.set({ modelId: null, updatedAt: sql`NOW()` })
			.where(eq(customkitPlayerLoadout.modelId, modelId));
		return Response.json({ ok: true, modelId, isBanned: true });
	}

	if (action === 'deleteModel') {
		const modelId = String(body.modelId ?? '')
			.trim()
			.toLowerCase();
		if (!isValidSha256(modelId)) {
			return Response.json({ error: 'Invalid modelId.' }, { status: 400 });
		}
		const rows = await db
			.select({ storageKey: customkitModel.storageKey })
			.from(customkitModel)
			.where(eq(customkitModel.modelId, modelId))
			.limit(1);
		if (rows.length > 0) {
			await deleteModelFileSafe(rows[0].storageKey);
		}
		await db
			.update(customkitPlayerLoadout)
			.set({ modelId: null, updatedAt: sql`NOW()` })
			.where(eq(customkitPlayerLoadout.modelId, modelId));
		await db.delete(customkitModel).where(eq(customkitModel.modelId, modelId));
		return Response.json({ ok: true, modelId, deleted: true });
	}

	if (action === 'banSteam') {
		const steamId = String(body.steamId ?? '').trim();
		if (!/^\d{10,24}$/.test(steamId)) {
			return Response.json({ error: 'Invalid steamId.' }, { status: 400 });
		}
		const reason = String(body.reason ?? '').trim().slice(0, 255) || null;
		await db
			.insert(customkitBannedSteam)
			.values({ steamId, reason })
			.onConflictDoUpdate({
				target: customkitBannedSteam.steamId,
				set: { reason },
			});
		return Response.json({ ok: true, steamId, banned: true });
	}

	if (action === 'unbanSteam') {
		const steamId = String(body.steamId ?? '').trim();
		if (!/^\d{10,24}$/.test(steamId)) {
			return Response.json({ error: 'Invalid steamId.' }, { status: 400 });
		}
		await db.delete(customkitBannedSteam).where(eq(customkitBannedSteam.steamId, steamId));
		return Response.json({ ok: true, steamId, banned: false });
	}

	if (action === 'resetUserToken') {
		const userId = Number(body.userId);
		if (!Number.isInteger(userId) || userId <= 0) {
			return Response.json({ error: 'Invalid userId.' }, { status: 400 });
		}
		await db
			.update(customkitPlayerLoadout)
			.set({ authTokenHash: null, updatedAt: sql`NOW()` })
			.where(eq(customkitPlayerLoadout.userId, userId));
		return Response.json({ ok: true, userId, tokenReset: true });
	}

	return Response.json({ error: `Unknown action '${action}'.` }, { status: 400 });
};
