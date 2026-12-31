import { dev } from '$app/env';
import {
	cleanupOrphanedModels,
	clearRateLimits,
	createAdminSessionToken,
	deleteModelFileSafe,
	getAdminSecret,
	getMaxTotalStorageBytes,
	getMaxUploadBytes,
	getStorageDir,
	getTrustedUsersSet,
	getUploadRateLimit,
	isTrustedCustomKitUser,
	isValidSha256,
	modelFileExists,
	verifyAdminSecret,
	verifyAdminSessionToken,
} from '#lib/server/customkit.ts';
import { db } from '#lib/server/db/index.ts';
import {
	customkitBannedSteam,
	customkitModel,
	customkitPlayerLoadout,
	player,
} from '#lib/server/db/schema.ts';
import { fail } from '@sveltejs/kit';
import { desc, eq, inArray, sql } from 'drizzle-orm';
import type { Actions, PageServerLoad } from './$types';

const ADMIN_COOKIE_NAME = 'customkit_admin_session';

export const load: PageServerLoad = async ({ cookies }) => {
	const adminConfigured = getAdminSecret().length > 0;
	const sessionCookie = cookies.get(ADMIN_COOKIE_NAME);
	const authenticated = adminConfigured && verifyAdminSessionToken(sessionCookie);

	const baseData = {
		title: 'CustomKit Admin',
		breadcrumbs: [{ name: 'CustomKit Admin', href: '/admin/customkit' }],
		adminConfigured,
		authenticated,
	};

	if (!authenticated) {
		return {
			...baseData,
			stats: null,
			models: [],
			loadouts: [],
			bannedSteam: [],
		};
	}

	const [modelRows, loadoutRows, bannedRows] = await Promise.all([
		db.select().from(customkitModel).orderBy(desc(customkitModel.lastAccessedAt)),
		db.select().from(customkitPlayerLoadout).orderBy(desc(customkitPlayerLoadout.updatedAt)),
		db.select().from(customkitBannedSteam).orderBy(desc(customkitBannedSteam.createdAt)),
	]);

	// Resolve GoI player names for uploaders & loadouts from the player table when available
	const allUserIds = Array.from(
		new Set(
			[...modelRows.map((m) => m.uploaderId), ...loadoutRows.map((l) => l.userId)].filter(
				(id) => Number.isInteger(id) && id > 0,
			),
		),
	);

	const playerNameById = new Map<number, string>();
	if (allUserIds.length > 0) {
		const playerRows = await db
			.select({ id: player.id, name: player.name })
			.from(player)
			.where(inArray(player.id, allUserIds));
		for (const p of playerRows) {
			playerNameById.set(p.id, p.name);
		}
	}

	const equippedCountByModel = new Map<string, number>();
	for (const l of loadoutRows) {
		if (l.modelId) {
			equippedCountByModel.set(l.modelId, (equippedCountByModel.get(l.modelId) ?? 0) + 1);
		}
	}

	const modelById = new Map(modelRows.map((m) => [m.modelId, m]));

	const models = await Promise.all(
		modelRows.map(async (m) => ({
			modelId: m.modelId,
			sha256: m.sha256,
			displayName: m.displayName,
			format: m.format,
			fileSize: m.fileSize,
			storageKey: m.storageKey,
			uploaderId: m.uploaderId,
			uploaderName: playerNameById.get(m.uploaderId) ?? null,
			uploaderSteamId: m.uploaderSteamId,
			isPublic: m.isPublic,
			isBanned: m.isBanned,
			equippedCount: equippedCountByModel.get(m.modelId) ?? 0,
			filePresentOnDisk: m.isBanned ? false : await modelFileExists(m.storageKey),
			lastAccessedAt: m.lastAccessedAt.toISOString(),
			createdAt: m.createdAt.toISOString(),
		})),
	);

	const loadouts = loadoutRows.map((l) => {
		const model = l.modelId ? modelById.get(l.modelId) : null;
		const meta = (l.metadata ?? {}) as Record<string, unknown>;
		const faceExpression =
			typeof meta.faceExpression === 'string' && meta.faceExpression.trim()
				? meta.faceExpression.trim()
				: null;
		const faceEnabled = typeof meta.faceEnabled === 'boolean' ? meta.faceEnabled : null;
		const faceBlink = typeof meta.faceBlink === 'boolean' ? meta.faceBlink : null;
		return {
			userId: l.userId,
			playerName: playerNameById.get(l.userId) ?? null,
			steamId: l.steamId,
			hasAuthToken: Boolean(l.authTokenHash),
			isTrusted: isTrustedCustomKitUser(l.userId, l.steamId),
			modelId: l.modelId,
			modelDisplayName: model?.displayName ?? null,
			faceExpression,
			faceEnabled,
			faceBlink,
			updatedAt: l.updatedAt.toISOString(),
		};
	});

	const bannedSteam = bannedRows.map((b) => ({
		steamId: b.steamId,
		reason: b.reason,
		createdAt: b.createdAt.toISOString(),
	}));

	const totalBytes = models.reduce((sum, m) => sum + (m.isBanned ? 0 : m.fileSize), 0);

	return {
		...baseData,
		stats: {
			storageDir: getStorageDir(),
			totalBytes,
			maxTotalBytes: getMaxTotalStorageBytes(),
			maxUploadBytes: getMaxUploadBytes(),
			totalModels: models.length,
			publicModels: models.filter((m) => m.isPublic && !m.isBanned).length,
			bannedModels: models.filter((m) => m.isBanned).length,
			activeLoadouts: loadouts.filter((l) => Boolean(l.modelId)).length,
			uploadLimit: getUploadRateLimit(false),
			trustedUploadLimit: getUploadRateLimit(true),
			trustedUserCount: getTrustedUsersSet().size,
		},
		models,
		loadouts,
		bannedSteam,
	};
};

function requireSession(cookies: Parameters<PageServerLoad>[0]['cookies']): boolean {
	return verifyAdminSessionToken(cookies.get(ADMIN_COOKIE_NAME));
}

export const actions: Actions = {
	login: async ({ request, cookies }) => {
		if (!getAdminSecret()) {
			return fail(500, {
				error: 'CUSTOMKIT_ADMIN_SECRET is not configured in server environment.',
			});
		}
		const formData = await request.formData();
		const secret = String(formData.get('secret') ?? '');
		if (!verifyAdminSecret(secret)) {
			return fail(401, { error: 'Invalid admin secret.' });
		}
		const token = createAdminSessionToken();
		if (!token) {
			return fail(500, { error: 'Failed to create session token.' });
		}
		cookies.set(ADMIN_COOKIE_NAME, token, {
			path: '/admin/customkit',
			httpOnly: true,
			sameSite: 'lax',
			secure: !dev,
			maxAge: 60 * 60 * 24 * 7,
		});
		return { message: 'Signed in.' };
	},

	logout: async ({ cookies }) => {
		cookies.delete(ADMIN_COOKIE_NAME, { path: '/admin/customkit' });
		return { message: 'Signed out.' };
	},

	togglePublic: async ({ request, cookies }) => {
		if (!requireSession(cookies)) return fail(401, { error: 'Unauthorized.' });
		const formData = await request.formData();
		const modelId = String(formData.get('modelId') ?? '')
			.trim()
			.toLowerCase();
		const isPublic = formData.get('isPublic') === 'true';
		if (!isValidSha256(modelId)) return fail(400, { error: 'Invalid modelId.' });

		await db
			.update(customkitModel)
			.set({ isPublic, updatedAt: sql`NOW()` })
			.where(eq(customkitModel.modelId, modelId));
		return {
			message: isPublic
				? 'Published model to server catalog.'
				: 'Removed model from public catalog.',
		};
	},

	banModel: async ({ request, cookies }) => {
		if (!requireSession(cookies)) return fail(401, { error: 'Unauthorized.' });
		const formData = await request.formData();
		const modelId = String(formData.get('modelId') ?? '')
			.trim()
			.toLowerCase();
		if (!isValidSha256(modelId)) return fail(400, { error: 'Invalid modelId.' });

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
		return { message: 'Model banned and file deleted from disk.' };
	},

	unbanModel: async ({ request, cookies }) => {
		if (!requireSession(cookies)) return fail(401, { error: 'Unauthorized.' });
		const formData = await request.formData();
		const modelId = String(formData.get('modelId') ?? '')
			.trim()
			.toLowerCase();
		if (!isValidSha256(modelId)) return fail(400, { error: 'Invalid modelId.' });

		await db.delete(customkitModel).where(eq(customkitModel.modelId, modelId));
		return { message: 'Model hash unbanned (can be uploaded again).' };
	},

	deleteModel: async ({ request, cookies }) => {
		if (!requireSession(cookies)) return fail(401, { error: 'Unauthorized.' });
		const formData = await request.formData();
		const modelId = String(formData.get('modelId') ?? '')
			.trim()
			.toLowerCase();
		if (!isValidSha256(modelId)) return fail(400, { error: 'Invalid modelId.' });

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
		return { message: 'Model deleted from disk and database.' };
	},

	unequipPlayer: async ({ request, cookies }) => {
		if (!requireSession(cookies)) return fail(401, { error: 'Unauthorized.' });
		const formData = await request.formData();
		const userId = Number(formData.get('userId'));
		if (!Number.isInteger(userId) || userId <= 0) return fail(400, { error: 'Invalid userId.' });

		await db
			.update(customkitPlayerLoadout)
			.set({ modelId: null, metadata: {}, updatedAt: sql`NOW()` })
			.where(eq(customkitPlayerLoadout.userId, userId));
		return { message: `Reset player #${userId} to Vanilla.` };
	},

	resetUserToken: async ({ request, cookies }) => {
		if (!requireSession(cookies)) return fail(401, { error: 'Unauthorized.' });
		const formData = await request.formData();
		const userId = Number(formData.get('userId'));
		if (!Number.isInteger(userId) || userId <= 0) return fail(400, { error: 'Invalid userId.' });

		await db
			.update(customkitPlayerLoadout)
			.set({ authTokenHash: null, updatedAt: sql`NOW()` })
			.where(eq(customkitPlayerLoadout.userId, userId));
		return { message: `Cleared client token lock for player #${userId}.` };
	},

	banSteam: async ({ request, cookies }) => {
		if (!requireSession(cookies)) return fail(401, { error: 'Unauthorized.' });
		const formData = await request.formData();
		const steamId = String(formData.get('steamId') ?? '').trim();
		const reason =
			String(formData.get('reason') ?? '')
				.trim()
				.slice(0, 255) || null;
		if (!/^\d{5,24}$/.test(steamId)) {
			return fail(400, { error: 'Invalid SteamID (expected digits only).' });
		}
		await db.insert(customkitBannedSteam).values({ steamId, reason }).onConflictDoUpdate({
			target: customkitBannedSteam.steamId,
			set: { reason },
		});
		return { message: `Banned SteamID ${steamId}.` };
	},

	unbanSteam: async ({ request, cookies }) => {
		if (!requireSession(cookies)) return fail(401, { error: 'Unauthorized.' });
		const formData = await request.formData();
		const steamId = String(formData.get('steamId') ?? '').trim();
		if (!/^\d{5,24}$/.test(steamId)) {
			return fail(400, { error: 'Invalid SteamID.' });
		}
		await db.delete(customkitBannedSteam).where(eq(customkitBannedSteam.steamId, steamId));
		return { message: `Unbanned SteamID ${steamId}.` };
	},

	cleanup: async ({ request, cookies }) => {
		if (!requireSession(cookies)) return fail(401, { error: 'Unauthorized.' });
		const formData = await request.formData();
		const maxAgeDays = Number(formData.get('maxAgeDays'));
		const days = Number.isFinite(maxAgeDays) && maxAgeDays > 0 ? maxAgeDays : 30;
		const { deletedCount, freedBytes } = await cleanupOrphanedModels(days);
		const mb = (freedBytes / (1024 * 1024)).toFixed(2);
		return {
			message:
				deletedCount > 0
					? `Cleaned up ${deletedCount} orphaned model(s), freed ${mb} MB.`
					: `No unused non-public models older than ${days} day(s) found.`,
		};
	},

	clearRateLimits: async ({ cookies }) => {
		if (!requireSession(cookies)) return fail(401, { error: 'Unauthorized.' });
		const cleared = clearRateLimits();
		return {
			message:
				cleared > 0
					? `Cleared ${cleared} active rate-limit bucket(s).`
					: 'No active rate-limit buckets to clear.',
		};
	},
};
