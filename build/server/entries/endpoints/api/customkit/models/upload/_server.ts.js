import { C as validateModelPayload, T as writeModelFileAtomic, _ as isValidSha256, a as computeSha256Hex, b as normalizeFormat, c as getClientIp, f as getStorageExtension, g as isTrustedCustomKitUser, h as getUploadRateLimit, l as getMaxTotalStorageBytes, n as checkRateLimit, p as getTotalTrackedStorageBytes, s as evictOldestUnusedModels, t as buildDownloadUrl, u as getMaxUploadBytes, v as maybeScheduleLazyCleanup, w as verifyClientAuthAndOwnership, x as parseMetadataJson, y as modelFileExists } from "../../../../../../chunks/customkit.js";
import "../../../../../../chunks/db.js";
import { T as customkitModel } from "../../../../../../chunks/game-data.js";
import { A as sql, o as eq, t as db } from "../../../../../../chunks/client.js";
// src/routes/api/customkit/models/upload/+server.ts
var POST = async ({ request, url }) => {
	maybeScheduleLazyCleanup();
	let formData;
	try {
		formData = await request.formData();
	} catch {
		return Response.json({ error: "Expected multipart/form-data body." }, { status: 400 });
	}
	const userId = Number(formData.get("userId"));
	if (!Number.isInteger(userId) || userId <= 0) return Response.json({ error: "Invalid userId." }, { status: 400 });
	const auth = await verifyClientAuthAndOwnership(request, userId);
	if (!auth.ok) return Response.json({ error: auth.error ?? "Unauthorized." }, { status: auth.status ?? 401 });
	const trusted = isTrustedCustomKitUser(userId, auth.steamId);
	const uploadLimit = getUploadRateLimit(trusted);
	if (uploadLimit > 0) {
		const rateKey = `upload:${auth.steamId ?? getClientIp(request)}`;
		if (!checkRateLimit(rateKey, uploadLimit, 36e5)) return Response.json({ error: `Upload rate limit exceeded (${uploadLimit}/hr). Try again later.` }, { status: 429 });
	}
	const fileEntry = formData.get("file");
	if (!fileEntry || typeof fileEntry === "string") return Response.json({ error: "Missing file upload field." }, { status: 400 });
	const maxBytes = getMaxUploadBytes();
	if (fileEntry.size <= 0 || fileEntry.size > maxBytes) return Response.json({ error: `File size must be between 1 byte and ${Math.round(maxBytes / 1048576)} MB.` }, { status: 413 });
	const format = normalizeFormat(String(formData.get("format") ?? ""));
	if (!format) return Response.json({ error: "Invalid or unsupported model format." }, { status: 400 });
	const buffer = Buffer.from(await fileEntry.arrayBuffer());
	if (buffer.length > maxBytes) return Response.json({ error: `File exceeds max upload limit of ${Math.round(maxBytes / 1048576)} MB.` }, { status: 413 });
	const validationError = validateModelPayload(format, buffer);
	if (validationError) return Response.json({ error: validationError }, { status: 400 });
	const computedSha = computeSha256Hex(buffer);
	const claimedSha = String(formData.get("sha256") ?? "").trim().toLowerCase();
	if (claimedSha && isValidSha256(claimedSha) && claimedSha !== computedSha) return Response.json({ error: "SHA-256 mismatch between client digest and uploaded file." }, { status: 400 });
	const displayName = String(formData.get("displayName") ?? fileEntry.name ?? computedSha).trim().slice(0, 128) || computedSha.slice(0, 12);
	const metadata = parseMetadataJson(formData.get("metadata"));
	const existing = await db.select().from(customkitModel).where(eq(customkitModel.sha256, computedSha)).limit(1);
	if (existing.length > 0) {
		const row = existing[0];
		if (row.isBanned) return Response.json({ error: "This model hash has been banned." }, { status: 403 });
		if (!await modelFileExists(row.storageKey)) await writeModelFileAtomic(row.storageKey, buffer);
		await db.update(customkitModel).set({
			lastAccessedAt: sql`NOW()`,
			updatedAt: sql`NOW()`
		}).where(eq(customkitModel.modelId, row.modelId));
		return Response.json({
			modelId: row.modelId,
			sha256: row.sha256,
			displayName: row.displayName,
			format: row.format,
			fileSize: row.fileSize,
			downloadUrl: buildDownloadUrl(url.origin, row.modelId)
		});
	}
	const totalBytes = await getTotalTrackedStorageBytes();
	const maxTotalBytes = getMaxTotalStorageBytes();
	if (totalBytes + buffer.length > maxTotalBytes) {
		const deficit = totalBytes + buffer.length - maxTotalBytes;
		const { freedBytes } = await evictOldestUnusedModels(deficit);
		if (totalBytes - freedBytes + buffer.length > maxTotalBytes) return Response.json({ error: "Server CustomKit storage quota reached. Contact an administrator." }, { status: 507 });
	}
	const storageKey = `${computedSha}${getStorageExtension(format, buffer)}`;
	await writeModelFileAtomic(storageKey, buffer);
	await db.insert(customkitModel).values({
		modelId: computedSha,
		sha256: computedSha,
		displayName,
		format,
		fileSize: buffer.length,
		storageKey,
		uploaderId: userId,
		uploaderSteamId: auth.steamId,
		metadata,
		isPublic: false,
		isBanned: false
	});
	return Response.json({
		modelId: computedSha,
		sha256: computedSha,
		displayName,
		format,
		fileSize: buffer.length,
		downloadUrl: buildDownloadUrl(url.origin, computedSha)
	}, { status: 201 });
};
export { POST };

//# sourceMappingURL=_server.ts.js.map