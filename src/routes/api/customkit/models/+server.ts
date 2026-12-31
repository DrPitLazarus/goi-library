import { buildDownloadUrl } from '#lib/server/customkit.ts';
import { db } from '#lib/server/db/index.ts';
import { customkitModel } from '#lib/server/db/schema.ts';
import { and, asc, eq, sql } from 'drizzle-orm';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ url }) => {
	const rows = await db
		.select()
		.from(customkitModel)
		.where(and(eq(customkitModel.isPublic, true), eq(customkitModel.isBanned, false)))
		.orderBy(sql`LOWER(${customkitModel.displayName}) ASC`, asc(customkitModel.displayName));

	const models = rows.map((row) => ({
		modelId: row.modelId,
		sha256: row.sha256,
		displayName: row.displayName,
		format: row.format,
		fileSize: row.fileSize,
		downloadUrl: buildDownloadUrl(url.origin, row.modelId),
		metadata: row.metadata ?? {},
	}));

	return Response.json({ models });
};
