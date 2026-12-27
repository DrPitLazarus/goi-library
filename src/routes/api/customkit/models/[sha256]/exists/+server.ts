import { buildDownloadUrl, isValidSha256, modelFileExists } from '#lib/server/customkit.ts';
import { db } from '#lib/server/db/index.ts';
import { customkitModel } from '#lib/server/db/schema.ts';
import { eq, sql } from 'drizzle-orm';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ params, url }) => {
	const sha256 = params.sha256?.trim().toLowerCase();
	if (!isValidSha256(sha256)) {
		return Response.json({ exists: false, error: 'Invalid SHA-256 hash.' }, { status: 400 });
	}

	const rows = await db
		.select()
		.from(customkitModel)
		.where(eq(customkitModel.sha256, sha256))
		.limit(1);

	if (rows.length === 0) {
		return Response.json({ exists: false });
	}

	const row = rows[0];
	if (row.isBanned) {
		return Response.json({ exists: false, error: 'This model is banned.' }, { status: 403 });
	}

	const onDisk = await modelFileExists(row.storageKey);
	if (!onDisk) {
		return Response.json({ exists: false });
	}

	await db
		.update(customkitModel)
		.set({ lastAccessedAt: sql`NOW()` })
		.where(eq(customkitModel.modelId, row.modelId));

	return Response.json({
		exists: true,
		modelId: row.modelId,
		downloadUrl: buildDownloadUrl(url.origin, row.modelId),
	});
};
