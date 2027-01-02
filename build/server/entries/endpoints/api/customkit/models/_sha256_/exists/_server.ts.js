import { _ as isValidSha256, t as buildDownloadUrl, y as modelFileExists } from "../../../../../../../chunks/customkit.js";
import "../../../../../../../chunks/db.js";
import { T as customkitModel } from "../../../../../../../chunks/game-data.js";
import { A as sql, o as eq, t as db } from "../../../../../../../chunks/client.js";
// src/routes/api/customkit/models/[sha256]/exists/+server.ts
var GET = async ({ params, url }) => {
	const sha256 = params.sha256?.trim().toLowerCase();
	if (!isValidSha256(sha256)) return Response.json({
		exists: false,
		error: "Invalid SHA-256 hash."
	}, { status: 400 });
	const rows = await db.select().from(customkitModel).where(eq(customkitModel.sha256, sha256)).limit(1);
	if (rows.length === 0) return Response.json({ exists: false });
	const row = rows[0];
	if (row.isBanned) return Response.json({
		exists: false,
		error: "This model is banned."
	}, { status: 403 });
	if (!await modelFileExists(row.storageKey)) return Response.json({ exists: false });
	await db.update(customkitModel).set({ lastAccessedAt: sql`NOW()` }).where(eq(customkitModel.modelId, row.modelId));
	return Response.json({
		exists: true,
		modelId: row.modelId,
		downloadUrl: buildDownloadUrl(url.origin, row.modelId)
	});
};
export { GET };

//# sourceMappingURL=_server.ts.js.map