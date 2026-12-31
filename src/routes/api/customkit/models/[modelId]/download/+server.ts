import { isValidSha256, resolveModelFilePath } from '#lib/server/customkit.ts';
import { db } from '#lib/server/db/index.ts';
import { customkitModel } from '#lib/server/db/schema.ts';
import { eq, sql } from 'drizzle-orm';
import { createReadStream } from 'node:fs';
import fs from 'node:fs/promises';
import { Readable } from 'node:stream';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ params }) => {
	const modelId = params.modelId?.trim().toLowerCase();
	if (!isValidSha256(modelId)) {
		return Response.json({ error: 'Invalid modelId.' }, { status: 400 });
	}

	const rows = await db
		.select()
		.from(customkitModel)
		.where(eq(customkitModel.modelId, modelId))
		.limit(1);

	if (rows.length === 0 || rows[0].isBanned) {
		return Response.json({ error: 'Model not found.' }, { status: 404 });
	}

	const row = rows[0];
	const filePath = resolveModelFilePath(row.storageKey);

	let statSize: number;
	try {
		const st = await fs.stat(filePath);
		statSize = st.size;
	} catch {
		return Response.json({ error: 'Model file missing on server.' }, { status: 404 });
	}

	// Update lastAccessedAt without blocking the download response
	db.update(customkitModel)
		.set({ lastAccessedAt: sql`NOW()` })
		.where(eq(customkitModel.modelId, row.modelId))
		.catch(() => {});

	const nodeStream = createReadStream(filePath);
	const webStream = Readable.toWeb(nodeStream) as ReadableStream<Uint8Array>;

	return new Response(webStream, {
		status: 200,
		headers: {
			'Content-Type': 'application/octet-stream',
			'Content-Length': String(statSize),
			'Content-Disposition': `attachment; filename="${row.storageKey}"`,
			'Cache-Control': 'public, max-age=31536000, immutable',
			ETag: `"${row.sha256}"`,
		},
	});
};
