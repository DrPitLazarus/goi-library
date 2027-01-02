import { _ as isValidSha256, c as getClientIp, g as isTrustedCustomKitUser, n as checkRateLimit, w as verifyClientAuthAndOwnership, x as parseMetadataJson } from "../../../../../../../chunks/customkit.js";
import "../../../../../../../chunks/db.js";
import { E as customkitPlayerLoadout, T as customkitModel } from "../../../../../../../chunks/game-data.js";
import { A as sql, o as eq, t as db } from "../../../../../../../chunks/client.js";
// src/routes/api/customkit/players/[userId]/model/+server.ts
var PUT = async ({ params, request }) => {
	const userId = Number(params.userId);
	if (!Number.isInteger(userId) || userId <= 0) return Response.json({ error: "Invalid userId." }, { status: 400 });
	const auth = await verifyClientAuthAndOwnership(request, userId);
	if (!auth.ok) return Response.json({ error: auth.error ?? "Unauthorized." }, { status: auth.status ?? 401 });
	if (!isTrustedCustomKitUser(userId, auth.steamId)) {
		const rateKey = `equip:${auth.steamId ?? getClientIp(request)}`;
		if (!checkRateLimit(rateKey, 30, 6e4)) return Response.json({ error: "Too many equip requests." }, { status: 429 });
	}
	let body;
	try {
		body = await request.json();
	} catch {
		return Response.json({ error: "Invalid JSON body." }, { status: 400 });
	}
	const modelId = String(body.modelId ?? body.sha256 ?? "").trim().toLowerCase();
	if (!isValidSha256(modelId)) return Response.json({ error: "Invalid modelId." }, { status: 400 });
	const modelRows = await db.select({
		modelId: customkitModel.modelId,
		isBanned: customkitModel.isBanned
	}).from(customkitModel).where(eq(customkitModel.modelId, modelId)).limit(1);
	if (modelRows.length === 0) return Response.json({ error: "Model not found on server. Upload it first." }, { status: 404 });
	if (modelRows[0].isBanned) return Response.json({ error: "This model has been banned." }, { status: 403 });
	const metadata = parseMetadataJson(body.metadata);
	await db.insert(customkitPlayerLoadout).values({
		userId,
		steamId: auth.steamId,
		authTokenHash: auth.authTokenHash,
		modelId,
		metadata
	}).onConflictDoUpdate({
		target: customkitPlayerLoadout.userId,
		set: {
			modelId,
			metadata,
			...auth.steamId ? { steamId: sql`COALESCE(${customkitPlayerLoadout.steamId}, ${auth.steamId})` } : {},
			...auth.authTokenHash ? { authTokenHash: sql`COALESCE(${customkitPlayerLoadout.authTokenHash}, ${auth.authTokenHash})` } : {},
			updatedAt: sql`NOW()`
		}
	});
	await db.update(customkitModel).set({ lastAccessedAt: sql`NOW()` }).where(eq(customkitModel.modelId, modelId));
	return Response.json({
		ok: true,
		userId,
		modelId,
		updatedAt: (/* @__PURE__ */ new Date()).toISOString()
	});
};
var DELETE = async ({ params, request }) => {
	const userId = Number(params.userId);
	if (!Number.isInteger(userId) || userId <= 0) return Response.json({ error: "Invalid userId." }, { status: 400 });
	const auth = await verifyClientAuthAndOwnership(request, userId);
	if (!auth.ok) return Response.json({ error: auth.error ?? "Unauthorized." }, { status: auth.status ?? 401 });
	await db.update(customkitPlayerLoadout).set({
		modelId: null,
		metadata: {},
		updatedAt: sql`NOW()`
	}).where(eq(customkitPlayerLoadout.userId, userId));
	return Response.json({
		ok: true,
		userId
	});
};
export { DELETE, PUT };

//# sourceMappingURL=_server.ts.js.map