import { a as CUSTOMKIT_MAX_UPLOAD_BYTES, c as CUSTOMKIT_TRUSTED_USERS, f as STEAM_API_KEY, i as CUSTOMKIT_MAX_TOTAL_BYTES, l as CUSTOMKIT_UPLOAD_LIMIT, o as CUSTOMKIT_STORAGE_DIR, r as CUSTOMKIT_ALLOW_ASSETBUNDLE, s as CUSTOMKIT_TRUSTED_UPLOAD_LIMIT } from "./private.js";
import "./admin-auth.js";
import "./db.js";
import { E as customkitPlayerLoadout, T as customkitModel, w as customkitBannedSteam } from "./game-data.js";
import { A as sql, h as notInArray, i as and, n as asc, o as eq, p as lt, t as db, u as inArray } from "./client.js";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import zlib from "node:zlib";
// src/lib/server/customkit.ts
var SHA256_REGEX = /^[a-f0-9]{64}$/;
var MAX_DECOMPRESSED_GLB_BYTES = 52428800;
var STEAM_PROFILE_CACHE_TTL_MS = 864e5;
var CLEANUP_INTERVAL_MS = 432e5;
var lastCleanupAt = 0;
var steamProfileCache = /* @__PURE__ */ new Map();
var rateBuckets = /* @__PURE__ */ new Map();
function getStorageDir() {
	const configured = (CUSTOMKIT_STORAGE_DIR ?? process.env.CUSTOMKIT_STORAGE_DIR)?.trim();
	if (configured) return path.resolve(configured);
	return "/data/customkit/models";
}
function getMaxUploadBytes() {
	const parsed = Number(CUSTOMKIT_MAX_UPLOAD_BYTES ?? process.env.CUSTOMKIT_MAX_UPLOAD_BYTES);
	return Number.isFinite(parsed) && parsed > 0 ? parsed : 0xa00000;
}
function getMaxTotalStorageBytes() {
	const parsed = Number(CUSTOMKIT_MAX_TOTAL_BYTES ?? process.env.CUSTOMKIT_MAX_TOTAL_BYTES);
	return Number.isFinite(parsed) && parsed > 0 ? parsed : 268435456;
}
function isAssetBundleUploadAllowed() {
	return (CUSTOMKIT_ALLOW_ASSETBUNDLE ?? process.env.CUSTOMKIT_ALLOW_ASSETBUNDLE ?? "").toLowerCase() === "true";
}
/**
* Parses CUSTOMKIT_TRUSTED_USERS (comma, semicolon, or whitespace-separated GoI userIds and/or SteamIDs).
*/
function getTrustedUsersSet() {
	const raw = (CUSTOMKIT_TRUSTED_USERS ?? process.env.CUSTOMKIT_TRUSTED_USERS ?? "").trim();
	const set = /* @__PURE__ */ new Set();
	if (!raw) return set;
	for (const entry of raw.split(/[\s,;]+/)) {
		const trimmed = entry.trim();
		if (trimmed) set.add(trimmed);
	}
	return set;
}
function isTrustedCustomKitUser(userId, steamId) {
	const trusted = getTrustedUsersSet();
	if (trusted.size === 0) return false;
	if (userId !== null && userId !== void 0 && trusted.has(String(userId).trim())) return true;
	if (steamId && trusted.has(steamId.trim())) return true;
	return false;
}
/**
* Hourly upload limit per user. Returns 0 for unlimited.
* - Regular users: CUSTOMKIT_UPLOAD_LIMIT (default 15/hr)
* - Trusted users (CUSTOMKIT_TRUSTED_USERS): CUSTOMKIT_TRUSTED_UPLOAD_LIMIT (default 0 = unlimited)
*/
function getUploadRateLimit(isTrusted) {
	if (isTrusted) {
		const raw = (CUSTOMKIT_TRUSTED_UPLOAD_LIMIT ?? process.env.CUSTOMKIT_TRUSTED_UPLOAD_LIMIT)?.trim();
		if (!raw) return 0;
		const parsed = Number(raw);
		return Number.isFinite(parsed) && parsed >= 0 ? Math.floor(parsed) : 0;
	}
	const raw = (CUSTOMKIT_UPLOAD_LIMIT ?? process.env.CUSTOMKIT_UPLOAD_LIMIT)?.trim();
	if (!raw) return 15;
	const parsed = Number(raw);
	return Number.isFinite(parsed) && parsed >= 0 ? Math.floor(parsed) : 15;
}
function clearRateLimits() {
	const count = rateBuckets.size;
	rateBuckets.clear();
	return count;
}
function isValidSha256(value) {
	return typeof value === "string" && SHA256_REGEX.test(value);
}
function computeSha256Hex(buffer) {
	return crypto.createHash("sha256").update(buffer).digest("hex");
}
function isGzipBuffer(buffer) {
	return buffer.length >= 2 && buffer[0] === 31 && buffer[1] === 139;
}
function normalizeFormat(raw) {
	if (!raw) return null;
	switch (raw.trim().toLowerCase()) {
		case "glb":
		case "gltf": return "glb";
		case "obj": return "obj";
		case "obj_zip":
		case "objpackage":
		case "ckobj":
		case "zip": return "obj_zip";
		case "assetbundle":
		case "bundle":
		case "unity3d": return "assetbundle";
		default: return null;
	}
}
function getStorageExtension(format, buffer) {
	switch (format) {
		case "glb": return isGzipBuffer(buffer) ? ".glb.gz" : ".glb";
		case "obj": return ".obj";
		case "obj_zip": return ".ckobj";
		case "assetbundle": return ".assetbundle";
		default: return ".bin";
	}
}
function resolveModelFilePath(storageKey) {
	const baseDir = getStorageDir();
	const safeName = path.basename(storageKey);
	const fullPath = path.resolve(baseDir, safeName);
	if (!fullPath.startsWith(baseDir + path.sep) && fullPath !== baseDir) throw new Error("Invalid storage key path.");
	return fullPath;
}
async function writeModelFileAtomic(storageKey, data) {
	const targetPath = resolveModelFilePath(storageKey);
	await fs.mkdir(path.dirname(targetPath), { recursive: true });
	const tmpPath = `${targetPath}.${crypto.randomBytes(6).toString("hex")}.tmp`;
	await fs.writeFile(tmpPath, data);
	await fs.rename(tmpPath, targetPath);
}
async function deleteModelFileSafe(storageKey) {
	try {
		const targetPath = resolveModelFilePath(storageKey);
		await fs.unlink(targetPath);
	} catch {}
}
async function modelFileExists(storageKey) {
	try {
		const targetPath = resolveModelFilePath(storageKey);
		await fs.access(targetPath);
		return true;
	} catch {
		return false;
	}
}
function buildDownloadUrl(origin, modelId) {
	return `${origin.replace(/\/+$/, "")}/api/customkit/models/${encodeURIComponent(modelId)}/download`;
}
function parseMetadataJson(raw) {
	if (!raw) return {};
	if (typeof raw === "object" && !Array.isArray(raw)) return raw;
	if (typeof raw === "string") try {
		const parsed = JSON.parse(raw);
		if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) return parsed;
	} catch {}
	return {};
}
function checkRateLimit(bucketKey, limit, windowMs) {
	const now = Date.now();
	const cutoff = now - windowMs;
	const recent = (rateBuckets.get(bucketKey) ?? []).filter((ts) => ts > cutoff);
	if (recent.length >= limit) {
		rateBuckets.set(bucketKey, recent);
		return false;
	}
	recent.push(now);
	rateBuckets.set(bucketKey, recent);
	return true;
}
function getClientIp(request) {
	const forwarded = request.headers.get("x-forwarded-for");
	if (forwarded) return forwarded.split(",")[0].trim();
	return request.headers.get("x-real-ip")?.trim() || "unknown";
}
/**
* Validates payload magic headers and basic structural integrity for uploaded models.
* Returns null if valid, or an error message string if invalid.
*/
function validateModelPayload(format, buffer) {
	if (!buffer || buffer.length < 16) return "Uploaded file is empty or too small.";
	if (format === "assetbundle") {
		if (!isAssetBundleUploadAllowed()) return "AssetBundle uploads are disabled on this server (use .glb or .glb.gz).";
		const head = buffer.subarray(0, 8).toString("ascii");
		if (!head.startsWith("UnityFS") && !head.startsWith("UnityRaw") && !head.startsWith("UnityWeb")) return "Invalid Unity AssetBundle header.";
		return null;
	}
	if (format === "glb") {
		let glbBytes = buffer;
		if (isGzipBuffer(buffer)) try {
			glbBytes = zlib.gunzipSync(buffer, { maxOutputLength: MAX_DECOMPRESSED_GLB_BYTES });
		} catch (err) {
			return `Invalid or oversized GZip GLB payload (${err instanceof Error ? err.message : "invalid gzip stream"}).`;
		}
		if (glbBytes.length < 20) return "Decompressed GLB payload is too small.";
		const magic = glbBytes.readUInt32LE(0);
		const version = glbBytes.readUInt32LE(4);
		if (magic !== 0x46546c67 || version !== 2) return "Invalid glTF 2.0 binary (.glb) header.";
		const jsonChunkLen = glbBytes.readUInt32LE(12);
		if (glbBytes.readUInt32LE(16) !== 0x4e4f534a || 20 + jsonChunkLen > glbBytes.length) return "Corrupt glTF 2.0 JSON chunk.";
		try {
			const jsonText = glbBytes.subarray(20, 20 + jsonChunkLen).toString("utf8");
			const parsed = JSON.parse(jsonText);
			if (!parsed || typeof parsed !== "object" || !("asset" in parsed)) return "glTF JSON chunk is missing required asset metadata.";
		} catch {
			return "glTF JSON chunk is not valid JSON.";
		}
		return null;
	}
	if (format === "obj_zip") {
		if (buffer[0] !== 80 || buffer[1] !== 75 || buffer[2] !== 3 || buffer[3] !== 4) return "Invalid ZIP header for obj_zip package.";
		return null;
	}
	if (format === "obj") {
		const sample = buffer.subarray(0, Math.min(buffer.length, 65536)).toString("utf8");
		if (!/(^|\n)\s*v\s+-?\d/m.test(sample)) return "Invalid Wavefront OBJ file (no vertex definitions found).";
		return null;
	}
	return `Unsupported format '${format}'.`;
}
async function verifySteamAccountExists(steamId) {
	const apiKey = (STEAM_API_KEY ?? process.env.STEAM_API_KEY)?.trim();
	if (!apiKey) return true;
	if (!/^7656119\d{10}$/.test(steamId)) return true;
	const cached = steamProfileCache.get(steamId);
	if (cached && cached.expiresAt > Date.now()) return cached.valid;
	try {
		const url = `https://api.steampowered.com/ISteamUser/GetPlayerSummaries/v2/?key=${encodeURIComponent(apiKey)}&steamids=${encodeURIComponent(steamId)}`;
		const resp = await fetch(url, { method: "GET" });
		if (!resp.ok) return true;
		const data = await resp.json();
		const valid = Array.isArray(data?.response?.players) && data.response.players.length > 0;
		steamProfileCache.set(steamId, {
			valid,
			expiresAt: Date.now() + STEAM_PROFILE_CACHE_TTL_MS
		});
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
async function verifyClientAuthAndOwnership(request, userId) {
	const rawToken = request.headers.get("x-customkit-token")?.trim() ?? "";
	if (!/^[a-fA-F0-9]{32,128}$/.test(rawToken)) {
		console.warn(`[CustomKit Auth] 401 Missing or invalid X-CustomKit-Token header (userId=${userId}).`);
		return {
			ok: false,
			status: 401,
			error: "Missing or invalid X-CustomKit-Token header (update CustomKit).",
			steamId: null,
			authTokenHash: null
		};
	}
	const authTokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
	const rawSteamId = request.headers.get("x-steam-id")?.trim() ?? "";
	const steamId = /^\d{5,24}$/.test(rawSteamId) ? rawSteamId : null;
	if (steamId) {
		if ((await db.select({ steamId: customkitBannedSteam.steamId }).from(customkitBannedSteam).where(eq(customkitBannedSteam.steamId, steamId)).limit(1)).length > 0) return {
			ok: false,
			status: 403,
			error: "Your account is banned from CustomKit.",
			steamId,
			authTokenHash
		};
		if (!await verifySteamAccountExists(steamId)) {
			console.warn(`[CustomKit Auth] 401 Unrecognized SteamID '${steamId}' (userId=${userId}).`);
			return {
				ok: false,
				status: 401,
				error: "Unrecognized Steam account.",
				steamId,
				authTokenHash
			};
		}
	}
	if (Number.isInteger(userId) && userId > 0) {
		const existing = await db.select({
			authTokenHash: customkitPlayerLoadout.authTokenHash,
			steamId: customkitPlayerLoadout.steamId
		}).from(customkitPlayerLoadout).where(eq(customkitPlayerLoadout.userId, userId)).limit(1);
		if (existing.length > 0 && existing[0].authTokenHash) {
			const storedBuf = Buffer.from(existing[0].authTokenHash, "utf8");
			const providedBuf = Buffer.from(authTokenHash, "utf8");
			if (storedBuf.length !== providedBuf.length || !crypto.timingSafeEqual(storedBuf, providedBuf)) {
				console.warn(`[CustomKit Auth] 403 Token mismatch for userId=${userId}.`);
				return {
					ok: false,
					status: 403,
					error: "Client token does not match the owner of this GoI userId.",
					steamId,
					authTokenHash
				};
			}
		}
	}
	return {
		ok: true,
		steamId,
		authTokenHash
	};
}
async function getTotalTrackedStorageBytes() {
	const rows = await db.select({ total: sql`COALESCE(SUM(${customkitModel.fileSize}), 0)::bigint` }).from(customkitModel).where(eq(customkitModel.isBanned, false));
	return Number(rows[0]?.total ?? 0);
}
/**
* Deletes non-public, non-banned models that are not currently equipped by any player
* and have not been accessed in `maxAgeDays` days.
*/
async function cleanupOrphanedModels(maxAgeDays = 30) {
	const cutoff = /* @__PURE__ */ new Date(Date.now() - maxAgeDays * 24 * 60 * 60 * 1e3);
	const equippedIds = (await db.select({ modelId: customkitPlayerLoadout.modelId }).from(customkitPlayerLoadout)).map((r) => r.modelId).filter((id) => typeof id === "string" && id.length > 0);
	const conditions = [
		eq(customkitModel.isPublic, false),
		eq(customkitModel.isBanned, false),
		lt(customkitModel.lastAccessedAt, cutoff)
	];
	if (equippedIds.length > 0) conditions.push(notInArray(customkitModel.modelId, equippedIds));
	const stale = await db.select({
		modelId: customkitModel.modelId,
		storageKey: customkitModel.storageKey,
		fileSize: customkitModel.fileSize
	}).from(customkitModel).where(and(...conditions));
	if (stale.length === 0) return {
		deletedCount: 0,
		freedBytes: 0
	};
	let freedBytes = 0;
	for (const item of stale) {
		await deleteModelFileSafe(item.storageKey);
		freedBytes += item.fileSize;
	}
	await db.delete(customkitModel).where(inArray(customkitModel.modelId, stale.map((s) => s.modelId)));
	return {
		deletedCount: stale.length,
		freedBytes
	};
}
/**
* Evicts the least-recently-accessed non-public, unequipped models until at least
* `bytesToFree` bytes have been reclaimed. Equipped and public catalog models are never evicted.
*/
async function evictOldestUnusedModels(bytesToFree) {
	if (bytesToFree <= 0) return {
		deletedCount: 0,
		freedBytes: 0
	};
	const equippedIds = (await db.select({ modelId: customkitPlayerLoadout.modelId }).from(customkitPlayerLoadout)).map((r) => r.modelId).filter((id) => typeof id === "string" && id.length > 0);
	const conditions = [eq(customkitModel.isPublic, false), eq(customkitModel.isBanned, false)];
	if (equippedIds.length > 0) conditions.push(notInArray(customkitModel.modelId, equippedIds));
	const candidates = await db.select({
		modelId: customkitModel.modelId,
		storageKey: customkitModel.storageKey,
		fileSize: customkitModel.fileSize
	}).from(customkitModel).where(and(...conditions)).orderBy(asc(customkitModel.lastAccessedAt));
	const toDelete = [];
	let freedBytes = 0;
	for (const item of candidates) {
		await deleteModelFileSafe(item.storageKey);
		toDelete.push(item.modelId);
		freedBytes += item.fileSize;
		if (freedBytes >= bytesToFree) break;
	}
	if (toDelete.length > 0) await db.delete(customkitModel).where(inArray(customkitModel.modelId, toDelete));
	return {
		deletedCount: toDelete.length,
		freedBytes
	};
}
function maybeScheduleLazyCleanup() {
	const now = Date.now();
	if (now - lastCleanupAt < CLEANUP_INTERVAL_MS) return;
	lastCleanupAt = now;
	cleanupOrphanedModels(30).then(({ deletedCount, freedBytes }) => {
		if (deletedCount > 0) console.log(`[CustomKit] Cleaned up ${deletedCount} orphaned model(s), freed ${(freedBytes / 1048576).toFixed(1)} MB.`);
	}).catch((err) => {
		console.warn("[CustomKit] Lazy orphan cleanup error:", err);
	});
}
export { validateModelPayload as C, resolveModelFilePath as S, writeModelFileAtomic as T, isValidSha256 as _, computeSha256Hex as a, normalizeFormat as b, getClientIp as c, getStorageDir as d, getStorageExtension as f, isTrustedCustomKitUser as g, getUploadRateLimit as h, clearRateLimits as i, getMaxTotalStorageBytes as l, getTrustedUsersSet as m, checkRateLimit as n, deleteModelFileSafe as o, getTotalTrackedStorageBytes as p, cleanupOrphanedModels as r, evictOldestUnusedModels as s, buildDownloadUrl as t, getMaxUploadBytes as u, maybeScheduleLazyCleanup as v, verifyClientAuthAndOwnership as w, parseMetadataJson as x, modelFileExists as y };

//# sourceMappingURL=customkit.js.map