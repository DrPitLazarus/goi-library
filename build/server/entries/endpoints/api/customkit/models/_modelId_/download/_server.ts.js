import { S as resolveModelFilePath, _ as isValidSha256 } from "../../../../../../../chunks/customkit.js";
import "../../../../../../../chunks/db.js";
import { T as customkitModel } from "../../../../../../../chunks/game-data.js";
import { A as sql, o as eq, t as db } from "../../../../../../../chunks/client.js";
import { createReadStream } from "node:fs";
import fs$1 from "node:fs/promises";
import { Readable } from "node:stream";
// src/routes/api/customkit/models/[modelId]/download/+server.ts
var GET = async ({ params }) => {
	const modelId = params.modelId?.trim().toLowerCase();
	if (!isValidSha256(modelId)) return Response.json({ error: "Invalid modelId." }, { status: 400 });
	const rows = await db.select().from(customkitModel).where(eq(customkitModel.modelId, modelId)).limit(1);
	if (rows.length === 0 || rows[0].isBanned) return Response.json({ error: "Model not found." }, { status: 404 });
	const row = rows[0];
	const filePath = resolveModelFilePath(row.storageKey);
	let statSize;
	try {
		statSize = (await fs$1.stat(filePath)).size;
	} catch {
		return Response.json({ error: "Model file missing on server." }, { status: 404 });
	}
	db.update(customkitModel).set({ lastAccessedAt: sql`NOW()` }).where(eq(customkitModel.modelId, row.modelId)).catch(() => {});
	const nodeStream = createReadStream(filePath);
	const webStream = Readable.toWeb(nodeStream);
	return new Response(webStream, {
		status: 200,
		headers: {
			"Content-Type": "application/octet-stream",
			"Content-Length": String(statSize),
			"Content-Disposition": `attachment; filename="${row.storageKey}"`,
			"Cache-Control": "public, max-age=31536000, immutable",
			ETag: `"${row.sha256}"`
		}
	});
};
export { GET };

//# sourceMappingURL=_server.ts.js.map