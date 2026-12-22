import { eq } from 'drizzle-orm';
import { db } from './client.ts';
import { shipBuildLink } from './schema.ts';
import { generateShortCode, isValidShortCode } from '../ship-build-link-utils.ts';

const MAX_CODE_RETRIES = 5;

export interface ShipBuildLinkRecord {
	code: string;
	encoded: string;
	versionId: number | null;
	createdAt: Date;
}

export async function getShipBuildLinkByCode(code: string): Promise<ShipBuildLinkRecord | null> {
	if (!isValidShortCode(code)) return null;
	const [row] = await db
		.select({
			code: shipBuildLink.code,
			encoded: shipBuildLink.encoded,
			versionId: shipBuildLink.versionId,
			createdAt: shipBuildLink.createdAt,
		})
		.from(shipBuildLink)
		.where(eq(shipBuildLink.code, code))
		.limit(1);

	return row ?? null;
}

export async function getShipBuildLinkByHash(contentHash: string): Promise<string | null> {
	const [row] = await db
		.select({ code: shipBuildLink.code })
		.from(shipBuildLink)
		.where(eq(shipBuildLink.contentHash, contentHash))
		.limit(1);

	return row?.code ?? null;
}

export async function createShipBuildLink(params: {
	contentHash: string;
	encoded: string;
	versionId: number | null;
}): Promise<{ code: string; created: boolean }> {
	const existing = await getShipBuildLinkByHash(params.contentHash);
	if (existing) {
		return { code: existing, created: false };
	}

	for (let attempt = 0; attempt < MAX_CODE_RETRIES; attempt++) {
		const candidateCode = generateShortCode();
		const inserted = await db
			.insert(shipBuildLink)
			.values({
				code: candidateCode,
				contentHash: params.contentHash,
				encoded: params.encoded,
				versionId: params.versionId,
			})
			.onConflictDoNothing()
			.returning({ code: shipBuildLink.code });

		if (inserted.length > 0) {
			return { code: inserted[0].code, created: true };
		}

		const concurrent = await getShipBuildLinkByHash(params.contentHash);
		if (concurrent) {
			return { code: concurrent, created: false };
		}
	}

	throw new Error('Failed to generate a unique short build code.');
}
