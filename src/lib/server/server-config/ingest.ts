import { desc, eq, inArray, isNull, sql } from 'drizzle-orm';
import { db } from '#lib/server/db/client.ts';
import { serverConfigChange, serverConfigEntity, serverConfigVersion } from '../db/schema.ts';
import {
	canonicalStringify,
	normalizeConfigPayload,
	sha256Hex,
	type ChangeCounts,
	type NormalizedEntity,
} from './normalize.ts';

const BATCH_SIZE = 500;
const INGEST_ADVISORY_LOCK_ID = 739182465;

export async function checkServerConfigHash(rawHash: string) {
	const normalizedHash = rawHash.toLowerCase();
	const [latest] = await db
		.select({
			id: serverConfigVersion.id,
			rawHashes: serverConfigVersion.rawHashes,
		})
		.from(serverConfigVersion)
		.orderBy(desc(serverConfigVersion.id))
		.limit(1);

	if (latest && latest.rawHashes.includes(normalizedHash)) {
		await db
			.update(serverConfigVersion)
			.set({ lastSeenAt: new Date() })
			.where(sql`${serverConfigVersion.id} = ${latest.id}`);
		return { uploadNeeded: false, versionId: latest.id };
	}

	return { uploadNeeded: true, latestVersionId: latest?.id ?? null };
}

export interface IngestServerConfigOptions {
	rawData: unknown;
	rawHash?: string | null;
	dataSetId?: string | null;
	submitterId?: number | null;
	label?: string | null;
	seenAt?: Date | null;
}

export async function ingestServerConfig(opts: IngestServerConfigOptions) {
	const normalized = normalizeConfigPayload(opts.rawData);
	const normalizedRawHash = opts.rawHash ? opts.rawHash.toLowerCase() : null;
	const targetDate = opts.seenAt ?? new Date();

	return await db.transaction(async (tx) => {
		await tx.execute(sql`SELECT pg_advisory_xact_lock(${INGEST_ADVISORY_LOCK_ID})`);

		const [latest] = await tx
			.select()
			.from(serverConfigVersion)
			.orderBy(desc(serverConfigVersion.id))
			.limit(1);

		if (latest && latest.contentHash === normalized.contentHash) {
			const updatedHashes =
				normalizedRawHash && !latest.rawHashes.includes(normalizedRawHash)
					? [...latest.rawHashes, normalizedRawHash]
					: latest.rawHashes;
			const nextLastSeenAt =
				targetDate.getTime() > latest.lastSeenAt.getTime() ? targetDate : latest.lastSeenAt;

			await tx
				.update(serverConfigVersion)
				.set({
					rawHashes: updatedHashes,
					lastSeenAt: nextLastSeenAt,
				})
				.where(sql`${serverConfigVersion.id} = ${latest.id}`);

			return {
				status: 'unchanged' as const,
				versionId: latest.id,
				entityCounts: normalized.entityCounts,
			};
		}

		const activeRows = await tx
			.select({
				id: serverConfigEntity.id,
				entityType: serverConfigEntity.entityType,
				entityKey: serverConfigEntity.entityKey,
				dataHash: serverConfigEntity.dataHash,
			})
			.from(serverConfigEntity)
			.where(isNull(serverConfigEntity.validToVersion));

		const activeMap = new Map<
			string,
			{ id: number; entityType: string; entityKey: string; dataHash: string }
		>();
		for (const row of activeRows) {
			activeMap.set(`${row.entityType}\0${row.entityKey}`, row);
		}

		const changeSummary: Record<string, ChangeCounts> = {};
		const ensureSummary = (entityType: string): ChangeCounts => {
			if (!changeSummary[entityType]) {
				changeSummary[entityType] = { added: 0, modified: 0, removed: 0 };
			}
			return changeSummary[entityType];
		};

		const toInsertEntities: NormalizedEntity[] = [];
		const addedKeys = new Set<string>();
		const modifiedOldByComposite = new Map<string, number>();
		const toCloseEntityIds: number[] = [];
		const removedEntities: Array<{ id: number; entityType: string; entityKey: string }> = [];
		const modifiedCandidates: Array<{
			composite: string;
			existing: { id: number; entityType: string; entityKey: string; dataHash: string };
			entity: NormalizedEntity;
		}> = [];

		for (const entity of normalized.entities) {
			const composite = `${entity.entityType}\0${entity.entityKey}`;
			const existing = activeMap.get(composite);
			if (!existing) {
				toInsertEntities.push(entity);
				addedKeys.add(composite);
				ensureSummary(entity.entityType).added++;
			} else {
				activeMap.delete(composite);
				if (existing.dataHash !== entity.dataHash) {
					modifiedCandidates.push({ composite, existing, entity });
				}
			}
		}

		// Verify hash mismatches against recomputed canonical hashes so rows stored under an
		// older canonicalization scheme self-heal in place instead of creating phantom diffs.
		const staleHashUpdates: Array<{ id: number; dataHash: string }> = [];
		if (modifiedCandidates.length > 0) {
			const candidateIds = modifiedCandidates.map((c) => c.existing.id);
			const existingDataById = new Map<number, unknown>();
			for (let i = 0; i < candidateIds.length; i += BATCH_SIZE) {
				const batch = candidateIds.slice(i, i + BATCH_SIZE);
				const rows = await tx
					.select({
						id: serverConfigEntity.id,
						data: serverConfigEntity.data,
					})
					.from(serverConfigEntity)
					.where(inArray(serverConfigEntity.id, batch));
				for (const row of rows) {
					existingDataById.set(row.id, row.data);
				}
			}

			for (const { composite, existing, entity } of modifiedCandidates) {
				const existingData = existingDataById.get(existing.id);
				const recomputedHash =
					existingData !== undefined
						? sha256Hex(canonicalStringify(existingData))
						: existing.dataHash;

				if (recomputedHash !== existing.dataHash) {
					staleHashUpdates.push({ id: existing.id, dataHash: recomputedHash });
				}

				if (recomputedHash !== entity.dataHash) {
					toCloseEntityIds.push(existing.id);
					toInsertEntities.push(entity);
					modifiedOldByComposite.set(composite, existing.id);
					ensureSummary(entity.entityType).modified++;
				}
			}
		}

		for (const leftover of activeMap.values()) {
			toCloseEntityIds.push(leftover.id);
			removedEntities.push({
				id: leftover.id,
				entityType: leftover.entityType,
				entityKey: leftover.entityKey,
			});
			ensureSummary(leftover.entityType).removed++;
		}

		for (const item of staleHashUpdates) {
			await tx
				.update(serverConfigEntity)
				.set({ dataHash: item.dataHash })
				.where(eq(serverConfigEntity.id, item.id));
		}

		if (
			latest &&
			addedKeys.size === 0 &&
			modifiedOldByComposite.size === 0 &&
			removedEntities.length === 0
		) {
			const updatedHashes =
				normalizedRawHash && !latest.rawHashes.includes(normalizedRawHash)
					? [...latest.rawHashes, normalizedRawHash]
					: latest.rawHashes;
			const nextLastSeenAt =
				targetDate.getTime() > latest.lastSeenAt.getTime() ? targetDate : latest.lastSeenAt;

			await tx
				.update(serverConfigVersion)
				.set({
					contentHash: normalized.contentHash,
					rawHashes: updatedHashes,
					lastSeenAt: nextLastSeenAt,
				})
				.where(eq(serverConfigVersion.id, latest.id));

			return {
				status: 'unchanged' as const,
				versionId: latest.id,
				entityCounts: normalized.entityCounts,
			};
		}

		const [insertedVersion] = await tx
			.insert(serverConfigVersion)
			.values({
				contentHash: normalized.contentHash,
				rawHashes: normalizedRawHash ? [normalizedRawHash] : [],
				dataSetId: opts.dataSetId ?? null,
				label: opts.label ?? null,
				firstSeenAt: targetDate,
				lastSeenAt: targetDate,
				submitterId: opts.submitterId ?? null,
				entityCounts: normalized.entityCounts,
				changeSummary,
			})
			.returning({ id: serverConfigVersion.id });

		const newVersionId = insertedVersion.id;

		if (toCloseEntityIds.length > 0) {
			const closedAtVersion = latest ? latest.id : newVersionId - 1;
			for (let i = 0; i < toCloseEntityIds.length; i += BATCH_SIZE) {
				const batch = toCloseEntityIds.slice(i, i + BATCH_SIZE);
				await tx
					.update(serverConfigEntity)
					.set({ validToVersion: closedAtVersion })
					.where(inArray(serverConfigEntity.id, batch));
			}
		}

		const insertedEntityIds = new Map<string, number>();
		for (let i = 0; i < toInsertEntities.length; i += BATCH_SIZE) {
			const batch = toInsertEntities.slice(i, i + BATCH_SIZE);
			const rows = await tx
				.insert(serverConfigEntity)
				.values(
					batch.map((entity) => ({
						entityType: entity.entityType,
						entityKey: entity.entityKey,
						data: entity.data,
						dataHash: entity.dataHash,
						validFromVersion: newVersionId,
						validToVersion: null,
					})),
				)
				.returning({
					id: serverConfigEntity.id,
					entityType: serverConfigEntity.entityType,
					entityKey: serverConfigEntity.entityKey,
				});

			for (const row of rows) {
				insertedEntityIds.set(`${row.entityType}\0${row.entityKey}`, row.id);
			}
		}

		const changeRows: Array<typeof serverConfigChange.$inferInsert> = [];
		for (const composite of addedKeys) {
			const sep = composite.indexOf('\0');
			const entityType = composite.slice(0, sep);
			const entityKey = composite.slice(sep + 1);
			changeRows.push({
				versionId: newVersionId,
				entityType,
				entityKey,
				changeType: 'added',
				oldEntityId: null,
				newEntityId: insertedEntityIds.get(composite) ?? null,
			});
		}

		for (const [composite, oldEntityId] of modifiedOldByComposite) {
			const sep = composite.indexOf('\0');
			const entityType = composite.slice(0, sep);
			const entityKey = composite.slice(sep + 1);
			changeRows.push({
				versionId: newVersionId,
				entityType,
				entityKey,
				changeType: 'modified',
				oldEntityId,
				newEntityId: insertedEntityIds.get(composite) ?? null,
			});
		}

		for (const removed of removedEntities) {
			changeRows.push({
				versionId: newVersionId,
				entityType: removed.entityType,
				entityKey: removed.entityKey,
				changeType: 'removed',
				oldEntityId: removed.id,
				newEntityId: null,
			});
		}

		for (let i = 0; i < changeRows.length; i += BATCH_SIZE) {
			const batch = changeRows.slice(i, i + BATCH_SIZE);
			await tx.insert(serverConfigChange).values(batch);
		}

		return {
			status: 'created' as const,
			versionId: newVersionId,
			changeSummary,
			entityCounts: normalized.entityCounts,
		};
	});
}
