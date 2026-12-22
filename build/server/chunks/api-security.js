import { timingSafeEqual } from "node:crypto";
import { t as DATAKIT_API_KEY } from "./private.js";
// src/lib/server/api-security.ts
var INGEST_LOCK_IDS = {
	FACTION_LEADERS: 739182466,
	TERRITORY_STATES: 739182467,
	TERRITORY_CONFLICTS: 739182468,
	WORLD_MAP_DATA: 739182469
};
var warnedMissingApiKey = false;
var writeTimestampsByIp = /* @__PURE__ */ new Map();
/**
* Verifies the configured DataKit ingestion API key via Bearer or X-Api-Key header.
* Logs a one-time warning in production if DATAKIT_API_KEY is not configured yet.
*/
function requireIngestAuth(request) {
	const expectedKey = DATAKIT_API_KEY?.trim() ?? "";
	if (!expectedKey) {
		if (!warnedMissingApiKey) {
			warnedMissingApiKey = true;
			console.warn("[security] DATAKIT_API_KEY is not set; write API endpoints are currently unauthenticated.");
		}
		return null;
	}
	const authHeader = request.headers.get("authorization");
	const bearerToken = authHeader && /^Bearer\s+(.+)$/i.test(authHeader) ? authHeader.replace(/^Bearer\s+/i, "").trim() : null;
	const headerKey = request.headers.get("x-api-key")?.trim() ?? null;
	const providedKey = bearerToken || headerKey;
	if (!providedKey) return Response.json({
		success: false,
		message: "Unauthorized."
	}, { status: 401 });
	const expectedBuf = Buffer.from(expectedKey, "utf8");
	const providedBuf = Buffer.from(providedKey, "utf8");
	if (expectedBuf.length !== providedBuf.length || !timingSafeEqual(expectedBuf, providedBuf)) return Response.json({
		success: false,
		message: "Unauthorized."
	}, { status: 401 });
	return null;
}
/**
* Simple in-memory sliding-window rate limiter for mutating API requests.
*/
function checkWriteRateLimit(ip, limit = 60, windowMs = 6e4) {
	const now = Date.now();
	const cutoff = now - windowMs;
	if (writeTimestampsByIp.size > 1e3) for (const [key, timestamps] of writeTimestampsByIp) {
		const recent = timestamps.filter((ts) => ts > cutoff);
		if (recent.length === 0) writeTimestampsByIp.delete(key);
		else writeTimestampsByIp.set(key, recent);
	}
	const recent = (writeTimestampsByIp.get(ip) ?? []).filter((ts) => ts > cutoff);
	if (recent.length >= limit) {
		writeTimestampsByIp.set(ip, recent);
		return Response.json({
			success: false,
			message: "Too many requests."
		}, {
			status: 429,
			headers: { "Retry-After": String(Math.ceil(windowMs / 1e3)) }
		});
	}
	recent.push(now);
	writeTimestampsByIp.set(ip, recent);
	return null;
}
function isRecord(value) {
	return value !== null && typeof value === "object" && !Array.isArray(value);
}
function isFiniteNumber(value) {
	return typeof value === "number" && Number.isFinite(value);
}
function isSafeInt(value) {
	return typeof value === "number" && Number.isSafeInteger(value);
}
function isNonEmptyString(value) {
	return typeof value === "string" && value.length > 0;
}
function parseOptionalInt(value) {
	if (value === null || value === void 0 || value === "") return null;
	if (typeof value === "boolean") return null;
	const parsed = Number(value);
	return Number.isSafeInteger(parsed) ? parsed : null;
}
function parseValidDate(value) {
	if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
	if (typeof value !== "string" && typeof value !== "number") return null;
	if (typeof value === "string" && value.trim() === "") return null;
	const parsed = new Date(value);
	return Number.isNaN(parsed.getTime()) ? null : parsed;
}
function parsePositiveIntParam(raw, fallback) {
	if (raw === null || raw === void 0 || raw === "") return fallback ?? null;
	if (!/^[1-9]\d*$/.test(raw)) return fallback ?? null;
	const parsed = Number(raw);
	return Number.isSafeInteger(parsed) ? parsed : fallback ?? null;
}
async function parseJsonBody(request) {
	try {
		return {
			ok: true,
			data: await request.json()
		};
	} catch {
		return {
			ok: false,
			response: Response.json({
				success: false,
				message: "Invalid JSON body."
			}, { status: 400 })
		};
	}
}
export { isRecord as a, parseOptionalInt as c, requireIngestAuth as d, isNonEmptyString as i, parsePositiveIntParam as l, checkWriteRateLimit as n, isSafeInt as o, isFiniteNumber as r, parseJsonBody as s, INGEST_LOCK_IDS as t, parseValidDate as u };

//# sourceMappingURL=api-security.js.map