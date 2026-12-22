import { o as eq, t as db } from "./client.js";
import { D as shipBuildLink } from "./game-data.js";
import { createHash, randomBytes } from "node:crypto";
var SHORT_CODE_REGEX = /^[A-Za-z0-9]{4,12}$/;
var MAX_ENCODED_BUILD_LENGTH = 2048;
var BASE62_ALPHABET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
var RATE_LIMIT_MAX_NEW_LINKS = 20;
var RATE_LIMIT_WINDOW_MS = 36e5;
var rateLimitBuckets = /* @__PURE__ */ new Map();
function computeShipBuildContentHash(encoded, versionId) {
	return createHash("sha256").update(`${versionId ?? "latest"}:${encoded}`).digest("hex");
}
function isValidShortCode(code) {
	return typeof code === "string" && SHORT_CODE_REGEX.test(code);
}
function generateShortCode(length = 7) {
	let result = "";
	const maxValidByte = 248;
	while (result.length < length) {
		const bytes = randomBytes(length * 2);
		for (let i = 0; i < bytes.length && result.length < length; i++) {
			const b = bytes[i];
			if (b < maxValidByte) result += BASE62_ALPHABET[b % 62];
		}
	}
	return result;
}
function checkShareRateLimit(ip, nowMs = Date.now()) {
	const cutoff = nowMs - RATE_LIMIT_WINDOW_MS;
	if (rateLimitBuckets.size > 500) for (const [key, timestamps] of rateLimitBuckets) {
		const fresh = timestamps.filter((t) => t > cutoff);
		if (fresh.length === 0) rateLimitBuckets.delete(key);
		else rateLimitBuckets.set(key, fresh);
	}
	const key = ip || "unknown";
	const existing = (rateLimitBuckets.get(key) ?? []).filter((t) => t > cutoff);
	if (existing.length >= RATE_LIMIT_MAX_NEW_LINKS) {
		const oldest = existing[0];
		const retryAfterSeconds = Math.max(1, Math.ceil((oldest + RATE_LIMIT_WINDOW_MS - nowMs) / 1e3));
		rateLimitBuckets.set(key, existing);
		return {
			allowed: false,
			retryAfterSeconds
		};
	}
	existing.push(nowMs);
	rateLimitBuckets.set(key, existing);
	return {
		allowed: true,
		retryAfterSeconds: 0
	};
}
// src/lib/server/db/ship-build-links.ts
var MAX_CODE_RETRIES = 5;
async function getShipBuildLinkByCode(code) {
	if (!isValidShortCode(code)) return null;
	const [row] = await db.select({
		code: shipBuildLink.code,
		encoded: shipBuildLink.encoded,
		versionId: shipBuildLink.versionId,
		createdAt: shipBuildLink.createdAt
	}).from(shipBuildLink).where(eq(shipBuildLink.code, code)).limit(1);
	return row ?? null;
}
async function getShipBuildLinkByHash(contentHash) {
	const [row] = await db.select({ code: shipBuildLink.code }).from(shipBuildLink).where(eq(shipBuildLink.contentHash, contentHash)).limit(1);
	return row?.code ?? null;
}
async function createShipBuildLink(params) {
	const existing = await getShipBuildLinkByHash(params.contentHash);
	if (existing) return {
		code: existing,
		created: false
	};
	for (let attempt = 0; attempt < MAX_CODE_RETRIES; attempt++) {
		const candidateCode = generateShortCode();
		const inserted = await db.insert(shipBuildLink).values({
			code: candidateCode,
			contentHash: params.contentHash,
			encoded: params.encoded,
			versionId: params.versionId
		}).onConflictDoNothing().returning({ code: shipBuildLink.code });
		if (inserted.length > 0) return {
			code: inserted[0].code,
			created: true
		};
		const concurrent = await getShipBuildLinkByHash(params.contentHash);
		if (concurrent) return {
			code: concurrent,
			created: false
		};
	}
	throw new Error("Failed to generate a unique short build code.");
}
export { checkShareRateLimit as a, MAX_ENCODED_BUILD_LENGTH as i, getShipBuildLinkByCode as n, computeShipBuildContentHash as o, getShipBuildLinkByHash as r, isValidShortCode as s, createShipBuildLink as t };

//# sourceMappingURL=ship-build-links.js.map