import { dev } from '$app/env';
import {
	CUSTOMKIT_ADMIN_SECRET,
	CUSTOMKIT_ALLOW_ASSETBUNDLE,
	CUSTOMKIT_MAX_TOTAL_BYTES,
	CUSTOMKIT_MAX_UPLOAD_BYTES,
	CUSTOMKIT_STORAGE_DIR,
	CUSTOMKIT_TRUSTED_UPLOAD_LIMIT,
	CUSTOMKIT_TRUSTED_USERS,
	CUSTOMKIT_UPLOAD_LIMIT,
	STEAM_API_KEY,
} from '$app/env/private';
import { db } from '#lib/server/db/index.ts';
import {
	customkitBannedSteam,
	customkitModel,
	customkitPlayerLoadout,
} from '#lib/server/db/schema.ts';
import { and, asc, eq, inArray, lt, notInArray, sql } from 'drizzle-orm';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';

const SHA256_REGEX = /^[a-f0-9]{64}$/;
const MAX_DECOMPRESSED_GLB_BYTES = 50 * 1024 * 1024; // 50 MB decompressed safety cap
const STEAM_PROFILE_CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const CLEANUP_INTERVAL_MS = 12 * 60 * 60 * 1000;

let lastCleanupAt = 0;

// In-memory SteamID existence cache (via public ISteamUser/GetPlayerSummaries): steamId -> { valid, expiresAt }
const steamProfileCache = new Map<string, { valid: boolean; expiresAt: number }>();

// In-memory sliding-window rate limiter
const rateBuckets = new Map<string, number[]>();

export function getStorageDir(): string {
	const configured = (CUSTOMKIT_STORAGE_DIR ?? process.env.CUSTOMKIT_STORAGE_DIR)?.trim();
	if (configured) return path.resolve(configured);
	return dev ? path.resolve('./data/customkit/models') : '/data/customkit/models';
}

export function getMaxUploadBytes(): number {
	const parsed = Number(CUSTOMKIT_MAX_UPLOAD_BYTES ?? process.env.CUSTOMKIT_MAX_UPLOAD_BYTES);
	return Number.isFinite(parsed) && parsed > 0 ? parsed : 10 * 1024 * 1024; // 10 MB
}

export function getMaxTotalStorageBytes(): number {
	const parsed = Number(CUSTOMKIT_MAX_TOTAL_BYTES ?? process.env.CUSTOMKIT_MAX_TOTAL_BYTES);
	return Number.isFinite(parsed) && parsed > 0 ? parsed : 256 * 1024 * 1024; // 256 MB
}

export function isAssetBundleUploadAllowed(): boolean {
	return (
		(CUSTOMKIT_ALLOW_ASSETBUNDLE ?? process.env.CUSTOMKIT_ALLOW_ASSETBUNDLE ?? '').toLowerCase() ===
		'true'
	);
}

/**
 * Parses CUSTOMKIT_TRUSTED_USERS (comma, semicolon, or whitespace-separated GoI userIds and/or SteamIDs).
 */
export function getTrustedUsersSet(): Set<string> {
	const raw = (CUSTOMKIT_TRUSTED_USERS ?? process.env.CUSTOMKIT_TRUSTED_USERS ?? '').trim();
	const set = new Set<string>();
	if (!raw) return set;
	for (const entry of raw.split(/[\s,;]+/)) {
		const trimmed = entry.trim();
		if (trimmed) set.add(trimmed);
	}
	return set;
}

export function isTrustedCustomKitUser(
	userId?: number | string | null,
	steamId?: string | null,
): boolean {
	const trusted = getTrustedUsersSet();
	if (trusted.size === 0) return false;
	if (userId !== null && userId !== undefined && trusted.has(String(userId).trim())) {
		return true;
	}
	if (steamId && trusted.has(steamId.trim())) {
		return true;
	}
	return false;
}

/**
 * Hourly upload limit per user. Returns 0 for unlimited.
 * - Regular users: CUSTOMKIT_UPLOAD_LIMIT (default 15/hr)
 * - Trusted users (CUSTOMKIT_TRUSTED_USERS): CUSTOMKIT_TRUSTED_UPLOAD_LIMIT (default 0 = unlimited)
 */
export function getUploadRateLimit(isTrusted: boolean): number {
	if (isTrusted) {
		const raw = (
			CUSTOMKIT_TRUSTED_UPLOAD_LIMIT ?? process.env.CUSTOMKIT_TRUSTED_UPLOAD_LIMIT
		)?.trim();
		if (!raw) return 0;
		const parsed = Number(raw);
		return Number.isFinite(parsed) && parsed >= 0 ? Math.floor(parsed) : 0;
	}

	const raw = (CUSTOMKIT_UPLOAD_LIMIT ?? process.env.CUSTOMKIT_UPLOAD_LIMIT)?.trim();
	if (!raw) return 15;
	const parsed = Number(raw);
	return Number.isFinite(parsed) && parsed >= 0 ? Math.floor(parsed) : 15;
}

export function clearRateLimits(): number {
	const count = rateBuckets.size;
	rateBuckets.clear();
	return count;
}

export function isValidSha256(value: string | null | undefined): value is string {
	return typeof value === 'string' && SHA256_REGEX.test(value);
}

export function computeSha256Hex(buffer: Buffer): string {
	return crypto.createHash('sha256').update(buffer).digest('hex');
}

export function isGzipBuffer(buffer: Buffer): boolean {
	return buffer.length >= 2 && buffer[0] === 0x1f && buffer[1] === 0x8b;
}

export function normalizeFormat(raw: string | null | undefined): string | null {
	if (!raw) return null;
	switch (raw.trim().toLowerCase()) {
		case 'glb':
		case 'gltf':
			return 'glb';
		case 'obj':
			return 'obj';
		case 'obj_zip':
		case 'objpackage':
		case 'ckobj':
		case 'zip':
			return 'obj_zip';
		case 'assetbundle':
		case 'bundle':
		case 'unity3d':
			return 'assetbundle';
		default:
			return null;
	}
}

export function getStorageExtension(format: string, buffer: Buffer): string {
	switch (format) {
		case 'glb':
			return isGzipBuffer(buffer) ? '.glb.gz' : '.glb';
		case 'obj':
			return '.obj';
		case 'obj_zip':
			return '.ckobj';
		case 'assetbundle':
			return '.assetbundle';
		default:
			return '.bin';
	}
}

export function resolveModelFilePath(storageKey: string): string {
	const baseDir = getStorageDir();
	const safeName = path.basename(storageKey);
	const fullPath = path.resolve(baseDir, safeName);
	if (!fullPath.startsWith(baseDir + path.sep) && fullPath !== baseDir) {
		throw new Error('Invalid storage key path.');
	}
	return fullPath;
}

export async function writeModelFileAtomic(storageKey: string, data: Buffer): Promise<void> {
	const targetPath = resolveModelFilePath(storageKey);
	await fs.mkdir(path.dirname(targetPath), { recursive: true });
	const tmpPath = `${targetPath}.${crypto.randomBytes(6).toString('hex')}.tmp`;
	await fs.writeFile(tmpPath, data);
	await fs.rename(tmpPath, targetPath);
}

export async function deleteModelFileSafe(storageKey: string): Promise<void> {
	try {
		const targetPath = resolveModelFilePath(storageKey);
		await fs.unlink(targetPath);
	} catch {
		// Already removed or missing
	}
}

export async function modelFileExists(storageKey: string): Promise<boolean> {
	try {
		const targetPath = resolveModelFilePath(storageKey);
		await fs.access(targetPath);
		return true;
	} catch {
		return false;
	}
}

export function buildDownloadUrl(origin: string, modelId: string): string {
	const base = origin.replace(/\/+$/, '');
	return `${base}/api/customkit/models/${encodeURIComponent(modelId)}/download`;
}

export function parseMetadataJson(raw: unknown): Record<string, unknown> {
	if (!raw) return {};
	if (typeof raw === 'object' && !Array.isArray(raw)) {
		return raw as Record<string, unknown>;
	}
	if (typeof raw === 'string') {
		try {
			const parsed: unknown = JSON.parse(raw);
			if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
				return parsed as Record<string, unknown>;
			}
		} catch {
			// Fall through to empty metadata
		}
	}
	return {};
}

export function checkRateLimit(bucketKey: string, limit: number, windowMs: number): boolean {
	const now = Date.now();
	const cutoff = now - windowMs;
	const existing = rateBuckets.get(bucketKey) ?? [];
	const recent = existing.filter((ts) => ts > cutoff);
	if (recent.length >= limit) {
		rateBuckets.set(bucketKey, recent);
		return false;
	}
	recent.push(now);
	rateBuckets.set(bucketKey, recent);
	return true;
}

export function getClientIp(request: Request): string {
	const forwarded = request.headers.get('x-forwarded-for');
	if (forwarded) return forwarded.split(',')[0].trim();
	return request.headers.get('x-real-ip')?.trim() || 'unknown';
}

/**
 * Validates payload magic headers and basic structural integrity for uploaded models.
 * Returns null if valid, or an error message string if invalid.
 */
export function validateModelPayload(format: string, buffer: Buffer): string | null {
	if (!buffer || buffer.length < 16) {
		return 'Uploaded file is empty or too small.';
	}

	if (format === 'assetbundle') {
		if (!isAssetBundleUploadAllowed()) {
			return 'AssetBundle uploads are disabled on this server (use .glb or .glb.gz).';
		}
		const head = buffer.subarray(0, 8).toString('ascii');
		if (
			!head.startsWith('UnityFS') &&
			!head.startsWith('UnityRaw') &&
			!head.startsWith('UnityWeb')
		) {
			return 'Invalid Unity AssetBundle header.';
		}
		return null;
	}

	if (format === 'glb') {
		let glbBytes = buffer;
		if (isGzipBuffer(buffer)) {
			try {
				glbBytes = zlib.gunzipSync(buffer, { maxOutputLength: MAX_DECOMPRESSED_GLB_BYTES });
			} catch (err: unknown) {
				const msg = err instanceof Error ? err.message : 'invalid gzip stream';
				return `Invalid or oversized GZip GLB payload (${msg}).`;
			}
		}

		if (glbBytes.length < 20) {
			return 'Decompressed GLB payload is too small.';
		}

		const magic = glbBytes.readUInt32LE(0);
		const version = glbBytes.readUInt32LE(4);
		if (magic !== 0x46546c67 || version !== 2) {
			return 'Invalid glTF 2.0 binary (.glb) header.';
		}

		const jsonChunkLen = glbBytes.readUInt32LE(12);
		const jsonChunkType = glbBytes.readUInt32LE(16);
		if (jsonChunkType !== 0x4e4f534a || 20 + jsonChunkLen > glbBytes.length) {
			return 'Corrupt glTF 2.0 JSON chunk.';
		}

		try {
			const jsonText = glbBytes.subarray(20, 20 + jsonChunkLen).toString('utf8');
			const parsed: unknown = JSON.parse(jsonText);
			if (!parsed || typeof parsed !== 'object' || !('asset' in parsed)) {
				return 'glTF JSON chunk is missing required asset metadata.';
			}
		} catch {
			return 'glTF JSON chunk is not valid JSON.';
		}
		return null;
	}

	if (format === 'obj_zip') {
		if (buffer[0] !== 0x50 || buffer[1] !== 0x4b || buffer[2] !== 0x03 || buffer[3] !== 0x04) {
			return 'Invalid ZIP header for obj_zip package.';
		}
		return null;
	}

	if (format === 'obj') {
		const sample = buffer.subarray(0, Math.min(buffer.length, 65536)).toString('utf8');
		if (!/(^|\n)\s*v\s+-?\d/m.test(sample)) {
			return 'Invalid Wavefront OBJ file (no vertex definitions found).';
		}
		return null;
	}

	return `Unsupported format '${format}'.`;
}

export interface ClientAuthResult {
	ok: boolean;
	status?: number;
	error?: string;
	steamId: string | null;
	authTokenHash: string | null;
}

async function verifySteamAccountExists(steamId: string): Promise<boolean> {
	const apiKey = (STEAM_API_KEY ?? process.env.STEAM_API_KEY)?.trim();
	if (!apiKey) return true;

	// Standard 64-bit SteamIDs are 17 digits starting with 7656119...
	if (!/^7656119\d{10}$/.test(steamId)) {
		return true;
	}

	const cached = steamProfileCache.get(steamId);
	if (cached && cached.expiresAt > Date.now()) {
		return cached.valid;
	}

	try {
		const url = `https://api.steampowered.com/ISteamUser/GetPlayerSummaries/v2/?key=${encodeURIComponent(apiKey)}&steamids=${encodeURIComponent(steamId)}`;
		const resp = await fetch(url, { method: 'GET' });
		if (!resp.ok) return true;
		const data = (await resp.json()) as { response?: { players?: Array<{ steamid?: string }> } };
		const valid = Array.isArray(data?.response?.players) && data.response.players.length > 0;
		steamProfileCache.set(steamId, { valid, expiresAt: Date.now() + STEAM_PROFILE_CACHE_TTL_MS });
		return valid;
	} catch {
		return true;
	}
}

/**
 * Seamlessly authenticates mutating CustomKit requests using an auto-generated per-client secret
 * token (X-CustomKit-Token, stored only as SHA-256) bound to userId on first use (TOFU), plus
 * optional SteamID validation (via public GetPlayerSummaries) & ban checking.
 */
export async function verifyClientAuthAndOwnership(
	request: Request,
	userId: number,
): Promise<ClientAuthResult> {
	const rawToken = request.headers.get('x-customkit-token')?.trim() ?? '';
	if (!/^[a-fA-F0-9]{32,128}$/.test(rawToken)) {
		console.warn(
			`[CustomKit Auth] 401 Missing or invalid X-CustomKit-Token header (userId=${userId}).`,
		);
		return {
			ok: false,
			status: 401,
			error: 'Missing or invalid X-CustomKit-Token header (update CustomKit).',
			steamId: null,
			authTokenHash: null,
		};
	}

	const authTokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

	const rawSteamId = request.headers.get('x-steam-id')?.trim() ?? '';
	const steamId = /^\d{5,24}$/.test(rawSteamId) ? rawSteamId : null;

	if (steamId) {
		const banned = await db
			.select({ steamId: customkitBannedSteam.steamId })
			.from(customkitBannedSteam)
			.where(eq(customkitBannedSteam.steamId, steamId))
			.limit(1);
		if (banned.length > 0) {
			return {
				ok: false,
				status: 403,
				error: 'Your account is banned from CustomKit.',
				steamId,
				authTokenHash,
			};
		}

		const exists = await verifySteamAccountExists(steamId);
		if (!exists) {
			console.warn(`[CustomKit Auth] 401 Unrecognized SteamID '${steamId}' (userId=${userId}).`);
			return {
				ok: false,
				status: 401,
				error: 'Unrecognized Steam account.',
				steamId,
				authTokenHash,
			};
		}
	}

	// Enforce Trust-On-First-Use userId <-> authTokenHash ownership binding
	if (Number.isInteger(userId) && userId > 0) {
		const existing = await db
			.select({
				authTokenHash: customkitPlayerLoadout.authTokenHash,
				steamId: customkitPlayerLoadout.steamId,
			})
			.from(customkitPlayerLoadout)
			.where(eq(customkitPlayerLoadout.userId, userId))
			.limit(1);

		if (existing.length > 0 && existing[0].authTokenHash) {
			const storedBuf = Buffer.from(existing[0].authTokenHash, 'utf8');
			const providedBuf = Buffer.from(authTokenHash, 'utf8');
			if (
				storedBuf.length !== providedBuf.length ||
				!crypto.timingSafeEqual(storedBuf, providedBuf)
			) {
				console.warn(`[CustomKit Auth] 403 Token mismatch for userId=${userId}.`);
				return {
					ok: false,
					status: 403,
					error: 'Client token does not match the owner of this GoI userId.',
					steamId,
					authTokenHash,
				};
			}
		}
	}

	return { ok: true, steamId, authTokenHash };
}

export function getAdminSecret(): string {
	return (CUSTOMKIT_ADMIN_SECRET ?? process.env.CUSTOMKIT_ADMIN_SECRET)?.trim() ?? '';
}

export function verifyAdminSecret(provided: string | null | undefined): boolean {
	const secret = getAdminSecret();
	if (!secret || !provided) return false;
	const providedBuf = Buffer.from(provided.trim(), 'utf8');
	const secretBuf = Buffer.from(secret, 'utf8');
	if (providedBuf.length !== secretBuf.length) return false;
	return crypto.timingSafeEqual(providedBuf, secretBuf);
}

export function createAdminSessionToken(): string | null {
	const secret = getAdminSecret();
	if (!secret) return null;
	return crypto.createHmac('sha256', secret).update('customkit-admin-session-v1').digest('hex');
}

export function verifyAdminSessionToken(token: string | null | undefined): boolean {
	const expected = createAdminSessionToken();
	if (!expected || !token) return false;
	const a = Buffer.from(token.trim(), 'utf8');
	const b = Buffer.from(expected, 'utf8');
	if (a.length !== b.length) return false;
	return crypto.timingSafeEqual(a, b);
}

export function isAuthorizedAdmin(request: Request): boolean {
	const auth = request.headers.get('authorization')?.trim() ?? '';
	if (!auth.startsWith('Bearer ')) return false;
	return verifyAdminSecret(auth.slice(7));
}

export async function getTotalTrackedStorageBytes(): Promise<number> {
	const rows = await db
		.select({ total: sql<number>`COALESCE(SUM(${customkitModel.fileSize}), 0)::bigint` })
		.from(customkitModel)
		.where(eq(customkitModel.isBanned, false));
	return Number(rows[0]?.total ?? 0);
}

/**
 * Deletes non-public, non-banned models that are not currently equipped by any player
 * and have not been accessed in `maxAgeDays` days.
 */
export async function cleanupOrphanedModels(
	maxAgeDays = 30,
): Promise<{ deletedCount: number; freedBytes: number }> {
	const cutoff = new Date(Date.now() - maxAgeDays * 24 * 60 * 60 * 1000);
	const equippedRows = await db
		.select({ modelId: customkitPlayerLoadout.modelId })
		.from(customkitPlayerLoadout);
	const equippedIds = equippedRows
		.map((r) => r.modelId)
		.filter((id): id is string => typeof id === 'string' && id.length > 0);

	const conditions = [
		eq(customkitModel.isPublic, false),
		eq(customkitModel.isBanned, false),
		lt(customkitModel.lastAccessedAt, cutoff),
	];
	if (equippedIds.length > 0) {
		conditions.push(notInArray(customkitModel.modelId, equippedIds));
	}

	const stale = await db
		.select({
			modelId: customkitModel.modelId,
			storageKey: customkitModel.storageKey,
			fileSize: customkitModel.fileSize,
		})
		.from(customkitModel)
		.where(and(...conditions));

	if (stale.length === 0) {
		return { deletedCount: 0, freedBytes: 0 };
	}

	let freedBytes = 0;
	for (const item of stale) {
		await deleteModelFileSafe(item.storageKey);
		freedBytes += item.fileSize;
	}

	await db.delete(customkitModel).where(
		inArray(
			customkitModel.modelId,
			stale.map((s) => s.modelId),
		),
	);

	return { deletedCount: stale.length, freedBytes };
}

/**
 * Evicts the least-recently-accessed non-public, unequipped models until at least
 * `bytesToFree` bytes have been reclaimed. Equipped and public catalog models are never evicted.
 */
export async function evictOldestUnusedModels(
	bytesToFree: number,
): Promise<{ deletedCount: number; freedBytes: number }> {
	if (bytesToFree <= 0) return { deletedCount: 0, freedBytes: 0 };

	const equippedRows = await db
		.select({ modelId: customkitPlayerLoadout.modelId })
		.from(customkitPlayerLoadout);
	const equippedIds = equippedRows
		.map((r) => r.modelId)
		.filter((id): id is string => typeof id === 'string' && id.length > 0);

	const conditions = [eq(customkitModel.isPublic, false), eq(customkitModel.isBanned, false)];
	if (equippedIds.length > 0) {
		conditions.push(notInArray(customkitModel.modelId, equippedIds));
	}

	const candidates = await db
		.select({
			modelId: customkitModel.modelId,
			storageKey: customkitModel.storageKey,
			fileSize: customkitModel.fileSize,
		})
		.from(customkitModel)
		.where(and(...conditions))
		.orderBy(asc(customkitModel.lastAccessedAt));

	const toDelete: string[] = [];
	let freedBytes = 0;
	for (const item of candidates) {
		await deleteModelFileSafe(item.storageKey);
		toDelete.push(item.modelId);
		freedBytes += item.fileSize;
		if (freedBytes >= bytesToFree) break;
	}

	if (toDelete.length > 0) {
		await db.delete(customkitModel).where(inArray(customkitModel.modelId, toDelete));
	}

	return { deletedCount: toDelete.length, freedBytes };
}

export function maybeScheduleLazyCleanup(): void {
	const now = Date.now();
	if (now - lastCleanupAt < CLEANUP_INTERVAL_MS) return;
	lastCleanupAt = now;
	cleanupOrphanedModels(30)
		.then(({ deletedCount, freedBytes }) => {
			if (deletedCount > 0) {
				console.log(
					`[CustomKit] Cleaned up ${deletedCount} orphaned model(s), freed ${(freedBytes / (1024 * 1024)).toFixed(1)} MB.`,
				);
			}
		})
		.catch((err) => {
			console.warn('[CustomKit] Lazy orphan cleanup error:', err);
		});
}
