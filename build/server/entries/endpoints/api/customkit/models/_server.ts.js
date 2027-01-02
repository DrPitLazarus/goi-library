import { t as buildDownloadUrl } from "../../../../../chunks/customkit.js";
import "../../../../../chunks/db.js";
import { T as customkitModel } from "../../../../../chunks/game-data.js";
import { A as sql, i as and, n as asc, o as eq, t as db } from "../../../../../chunks/client.js";
// src/routes/api/customkit/models/+server.ts
var GET = async ({ url }) => {
	const models = (await db.select().from(customkitModel).where(and(eq(customkitModel.isPublic, true), eq(customkitModel.isBanned, false))).orderBy(sql`LOWER(${customkitModel.displayName}) ASC`, asc(customkitModel.displayName))).map((row) => ({
		modelId: row.modelId,
		sha256: row.sha256,
		displayName: row.displayName,
		format: row.format,
		fileSize: row.fileSize,
		downloadUrl: buildDownloadUrl(url.origin, row.modelId),
		metadata: row.metadata ?? {}
	}));
	return Response.json({ models });
};
export { GET };

//# sourceMappingURL=_server.ts.js.map