import { t as buildDownloadUrl } from "../../../../../../../chunks/customkit.js";
import "../../../../../../../chunks/db.js";
import { E as customkitPlayerLoadout, T as customkitModel } from "../../../../../../../chunks/game-data.js";
import { d as isNotNull, i as and, o as eq, t as db, u as inArray } from "../../../../../../../chunks/client.js";
// src/routes/api/customkit/players/models/batch/+server.ts
var POST = async ({ request, url }) => {
	let body;
	try {
		body = await request.json();
	} catch {
		return Response.json({ error: "Invalid JSON body." }, { status: 400 });
	}
	if (!Array.isArray(body?.userIds)) return Response.json({ players: {} });
	const userIds = Array.from(new Set(body.userIds.map((id) => Number(id)).filter((id) => Number.isInteger(id) && id > 0))).slice(0, 100);
	if (userIds.length === 0) return Response.json({ players: {} });
	const rows = await db.select({
		userId: customkitPlayerLoadout.userId,
		loadoutMetadata: customkitPlayerLoadout.metadata,
		updatedAt: customkitPlayerLoadout.updatedAt,
		modelId: customkitModel.modelId,
		sha256: customkitModel.sha256,
		displayName: customkitModel.displayName,
		format: customkitModel.format,
		fileSize: customkitModel.fileSize,
		modelMetadata: customkitModel.metadata
	}).from(customkitPlayerLoadout).innerJoin(customkitModel, eq(customkitPlayerLoadout.modelId, customkitModel.modelId)).where(and(inArray(customkitPlayerLoadout.userId, userIds), isNotNull(customkitPlayerLoadout.modelId), eq(customkitModel.isBanned, false)));
	const players = {};
	for (const row of rows) {
		const mergedMeta = {
			...row.modelMetadata,
			...row.loadoutMetadata
		};
		players[String(row.userId)] = {
			userId: row.userId,
			modelId: row.modelId,
			sha256: row.sha256,
			displayName: row.displayName,
			format: row.format,
			fileSize: row.fileSize,
			downloadUrl: buildDownloadUrl(url.origin, row.modelId),
			updatedAt: row.updatedAt instanceof Date ? row.updatedAt.toISOString() : String(row.updatedAt),
			metadata: mergedMeta
		};
	}
	return Response.json({ players });
};
export { POST };

//# sourceMappingURL=_server.ts.js.map