import { buildDownloadUrl } from '#lib/server/customkit.ts';
import { db } from '#lib/server/db/index.ts';
import { customkitModel, customkitPlayerLoadout } from '#lib/server/db/schema.ts';
import { and, eq, inArray, isNotNull } from 'drizzle-orm';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request, url }) => {
	let body: { userIds?: unknown };
	try {
		body = (await request.json()) as { userIds?: unknown };
	} catch {
		return Response.json({ error: 'Invalid JSON body.' }, { status: 400 });
	}

	if (!Array.isArray(body?.userIds)) {
		return Response.json({ players: {} });
	}

	const userIds = Array.from(
		new Set(
			body.userIds
				.map((id) => Number(id))
				.filter((id) => Number.isInteger(id) && id > 0),
		),
	).slice(0, 100);

	if (userIds.length === 0) {
		return Response.json({ players: {} });
	}

	const rows = await db
		.select({
			userId: customkitPlayerLoadout.userId,
			loadoutMetadata: customkitPlayerLoadout.metadata,
			updatedAt: customkitPlayerLoadout.updatedAt,
			modelId: customkitModel.modelId,
			sha256: customkitModel.sha256,
			displayName: customkitModel.displayName,
			format: customkitModel.format,
			fileSize: customkitModel.fileSize,
			modelMetadata: customkitModel.metadata,
		})
		.from(customkitPlayerLoadout)
		.innerJoin(customkitModel, eq(customkitPlayerLoadout.modelId, customkitModel.modelId))
		.where(
			and(
				inArray(customkitPlayerLoadout.userId, userIds),
				isNotNull(customkitPlayerLoadout.modelId),
				eq(customkitModel.isBanned, false),
			),
		);

	const players: Record<string, unknown> = {};
	for (const row of rows) {
		const mergedMeta = {
			...row.modelMetadata,
			...row.loadoutMetadata,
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
			metadata: mergedMeta,
		};
	}

	return Response.json({ players });
};
