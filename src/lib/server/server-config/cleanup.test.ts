import { describe, expect, it } from 'vitest';
import {
	planServerConfigCleanup,
	type CleanupChangeRow,
	type CleanupEntityRow,
	type CleanupVersionRow,
} from './cleanup.ts';
import { canonicalStringify, sha256Hex } from './normalize.ts';

function legacyHash(obj: Record<string, unknown>): string {
	return sha256Hex(JSON.stringify(obj));
}

function canonicalHash(obj: Record<string, unknown>): string {
	return sha256Hex(canonicalStringify(obj));
}

function makeVersion(id: number, overrides: Partial<CleanupVersionRow> = {}): CleanupVersionRow {
	const ts = new Date(Date.UTC(2026, 0, id));
	return {
		id,
		contentHash: `old-content-hash-${id}`,
		rawHashes: [`raw-${id}`],
		dataSetId: 'ds-1',
		label: null,
		firstSeenAt: ts,
		lastSeenAt: ts,
		entityCounts: { Item: 1, ShipModel: 1 },
		changeSummary: {},
		...overrides,
	};
}

describe('planServerConfigCleanup', () => {
	it('collapses ping-ponging phantom versions while preserving real versions and remapping pointers', () => {
		const mobula58 = { Id: 19, Offset: 2.43164992332458 };
		const mobula59 = { Id: 19, Offset: 2.43164992332459 };
		const mobulaRealBuff = { Id: 19, Offset: 2.5 };
		const itemV1 = { Id: 5, Damage: 10 };
		const itemV31 = { Id: 5, Damage: 12 };

		// Timeline:
		// v28 (real initial): ShipModel:19 (#100, ...58), Item:5 (#50, dmg 10)
		// v29 (phantom): ShipModel:19 (#100 -> #101, ...59)
		// v30 (phantom): ShipModel:19 (#101 -> #102, ...58)
		// v31 (real): Item:5 (#50 -> #51, dmg 12); ShipModel:19 untouched (#102)
		// v32 (phantom): ShipModel:19 (#102 -> #103, ...59)
		// v33 (real): ShipModel:19 (#103 -> #104, 2.5)
		const versions: CleanupVersionRow[] = [
			makeVersion(28, {
				changeSummary: {
					Item: { added: 1, modified: 0, removed: 0 },
					ShipModel: { added: 1, modified: 0, removed: 0 },
				},
			}),
			makeVersion(29, { changeSummary: { ShipModel: { added: 0, modified: 1, removed: 0 } } }),
			makeVersion(30, { changeSummary: { ShipModel: { added: 0, modified: 1, removed: 0 } } }),
			makeVersion(31, { changeSummary: { Item: { added: 0, modified: 1, removed: 0 } } }),
			makeVersion(32, { changeSummary: { ShipModel: { added: 0, modified: 1, removed: 0 } } }),
			makeVersion(33, { changeSummary: { ShipModel: { added: 0, modified: 1, removed: 0 } } }),
		];

		const entities: CleanupEntityRow[] = [
			{
				id: 50,
				entityType: 'Item',
				entityKey: '5',
				dataHash: legacyHash(itemV1),
				canonicalDataHash: canonicalHash(itemV1),
				validFromVersion: 28,
				validToVersion: 30,
			},
			{
				id: 51,
				entityType: 'Item',
				entityKey: '5',
				dataHash: legacyHash(itemV31),
				canonicalDataHash: canonicalHash(itemV31),
				validFromVersion: 31,
				validToVersion: null,
			},
			{
				id: 100,
				entityType: 'ShipModel',
				entityKey: '19',
				dataHash: legacyHash(mobula58),
				canonicalDataHash: canonicalHash(mobula58),
				validFromVersion: 28,
				validToVersion: 28,
			},
			{
				id: 101,
				entityType: 'ShipModel',
				entityKey: '19',
				dataHash: legacyHash(mobula59),
				canonicalDataHash: canonicalHash(mobula59),
				validFromVersion: 29,
				validToVersion: 29,
			},
			{
				id: 102,
				entityType: 'ShipModel',
				entityKey: '19',
				dataHash: legacyHash(mobula58),
				canonicalDataHash: canonicalHash(mobula58),
				validFromVersion: 30,
				validToVersion: 31,
			},
			{
				id: 103,
				entityType: 'ShipModel',
				entityKey: '19',
				dataHash: legacyHash(mobula59),
				canonicalDataHash: canonicalHash(mobula59),
				validFromVersion: 32,
				validToVersion: 32,
			},
			{
				id: 104,
				entityType: 'ShipModel',
				entityKey: '19',
				dataHash: legacyHash(mobulaRealBuff),
				canonicalDataHash: canonicalHash(mobulaRealBuff),
				validFromVersion: 33,
				validToVersion: null,
			},
		];

		const changes: CleanupChangeRow[] = [
			{
				id: 1,
				versionId: 28,
				entityType: 'Item',
				entityKey: '5',
				changeType: 'added',
				oldEntityId: null,
				newEntityId: 50,
			},
			{
				id: 2,
				versionId: 28,
				entityType: 'ShipModel',
				entityKey: '19',
				changeType: 'added',
				oldEntityId: null,
				newEntityId: 100,
			},
			{
				id: 3,
				versionId: 29,
				entityType: 'ShipModel',
				entityKey: '19',
				changeType: 'modified',
				oldEntityId: 100,
				newEntityId: 101,
			},
			{
				id: 4,
				versionId: 30,
				entityType: 'ShipModel',
				entityKey: '19',
				changeType: 'modified',
				oldEntityId: 101,
				newEntityId: 102,
			},
			{
				id: 5,
				versionId: 31,
				entityType: 'Item',
				entityKey: '5',
				changeType: 'modified',
				oldEntityId: 50,
				newEntityId: 51,
			},
			{
				id: 6,
				versionId: 32,
				entityType: 'ShipModel',
				entityKey: '19',
				changeType: 'modified',
				oldEntityId: 102,
				newEntityId: 103,
			},
			{
				id: 7,
				versionId: 33,
				entityType: 'ShipModel',
				entityKey: '19',
				changeType: 'modified',
				oldEntityId: 103,
				newEntityId: 104,
			},
		];

		const plan = planServerConfigCleanup({ versions, entities, changes });

		expect(plan.deleteVersionIds).toEqual([29, 30, 32]);
		expect(plan.deleteEntityIds).toEqual([101, 102, 103]);
		expect(plan.deleteChangeIds).toEqual([3, 4, 6]);
		expect(plan.repointChangeOldEntities).toEqual([{ changeId: 7, oldEntityId: 100 }]);
		expect(plan.versionRemap).toEqual(
			new Map([
				[29, 28],
				[30, 28],
				[32, 31],
			]),
		);

		const updateByEntityId = new Map(plan.entityUpdates.map((u) => [u.id, u]));
		// Item #50 closed right before v31 (now v28 instead of collapsed v30)
		expect(updateByEntityId.get(50)?.validToVersion).toBe(28);
		// Mobula #100 extended across v29, v30, v31, v32 and closed right before v33 (v31)
		expect(updateByEntityId.get(100)?.validToVersion).toBe(31);
		expect(updateByEntityId.get(100)?.dataHash).toBe(canonicalHash(mobula58));

		const updateByVersionId = new Map(plan.versionUpdates.map((u) => [u.id, u]));
		expect(updateByVersionId.get(28)?.rawHashes).toEqual(['raw-28', 'raw-29', 'raw-30']);
		expect(updateByVersionId.get(28)?.lastSeenAt).toEqual(new Date(Date.UTC(2026, 0, 30)));
		expect(updateByVersionId.get(31)?.rawHashes).toEqual(['raw-31', 'raw-32']);
		expect(updateByVersionId.get(31)?.lastSeenAt).toEqual(new Date(Date.UTC(2026, 0, 32)));
		expect(plan.warnings).toEqual([]);
	});

	it('strips a phantom entity change from a mixed version without deleting the version', () => {
		const mobula58 = { Id: 19, Offset: 2.43164992332458 };
		const mobula59 = { Id: 19, Offset: 2.43164992332459 };
		const item1 = { Id: 1, Damage: 10 };
		const item2 = { Id: 1, Damage: 20 };

		const versions: CleanupVersionRow[] = [
			makeVersion(1, {
				changeSummary: {
					Item: { added: 1, modified: 0, removed: 0 },
					ShipModel: { added: 1, modified: 0, removed: 0 },
				},
			}),
			makeVersion(2, {
				changeSummary: {
					Item: { added: 0, modified: 1, removed: 0 },
					ShipModel: { added: 0, modified: 1, removed: 0 },
				},
			}),
		];

		const entities: CleanupEntityRow[] = [
			{
				id: 10,
				entityType: 'Item',
				entityKey: '1',
				dataHash: canonicalHash(item1),
				canonicalDataHash: canonicalHash(item1),
				validFromVersion: 1,
				validToVersion: 1,
			},
			{
				id: 11,
				entityType: 'Item',
				entityKey: '1',
				dataHash: canonicalHash(item2),
				canonicalDataHash: canonicalHash(item2),
				validFromVersion: 2,
				validToVersion: null,
			},
			{
				id: 20,
				entityType: 'ShipModel',
				entityKey: '19',
				dataHash: legacyHash(mobula58),
				canonicalDataHash: canonicalHash(mobula58),
				validFromVersion: 1,
				validToVersion: 1,
			},
			{
				id: 21,
				entityType: 'ShipModel',
				entityKey: '19',
				dataHash: legacyHash(mobula59),
				canonicalDataHash: canonicalHash(mobula59),
				validFromVersion: 2,
				validToVersion: null,
			},
		];

		const changes: CleanupChangeRow[] = [
			{
				id: 1,
				versionId: 1,
				entityType: 'Item',
				entityKey: '1',
				changeType: 'added',
				oldEntityId: null,
				newEntityId: 10,
			},
			{
				id: 2,
				versionId: 1,
				entityType: 'ShipModel',
				entityKey: '19',
				changeType: 'added',
				oldEntityId: null,
				newEntityId: 20,
			},
			{
				id: 3,
				versionId: 2,
				entityType: 'Item',
				entityKey: '1',
				changeType: 'modified',
				oldEntityId: 10,
				newEntityId: 11,
			},
			{
				id: 4,
				versionId: 2,
				entityType: 'ShipModel',
				entityKey: '19',
				changeType: 'modified',
				oldEntityId: 20,
				newEntityId: 21,
			},
		];

		const plan = planServerConfigCleanup({ versions, entities, changes });

		expect(plan.deleteVersionIds).toEqual([]);
		expect(plan.deleteEntityIds).toEqual([21]);
		expect(plan.deleteChangeIds).toEqual([4]);

		const mobulaUpdate = plan.entityUpdates.find((u) => u.id === 20);
		expect(mobulaUpdate?.validToVersion).toBeNull();

		const v2Update = plan.versionUpdates.find((u) => u.id === 2);
		expect(v2Update?.changeSummary).toEqual({
			Item: { added: 0, modified: 1, removed: 0 },
		});
	});

	it('repoints removed changes that followed a deleted phantom revision', () => {
		const mobula58 = { Id: 19, Offset: 2.43164992332458 };
		const mobula59 = { Id: 19, Offset: 2.43164992332459 };

		const versions: CleanupVersionRow[] = [
			makeVersion(1, {
				entityCounts: { ShipModel: 1 },
				changeSummary: { ShipModel: { added: 1, modified: 0, removed: 0 } },
			}),
			makeVersion(2, {
				entityCounts: { ShipModel: 1 },
				changeSummary: { ShipModel: { added: 0, modified: 1, removed: 0 } },
			}),
			makeVersion(3, {
				entityCounts: {},
				changeSummary: { ShipModel: { added: 0, modified: 0, removed: 1 } },
			}),
		];

		const entities: CleanupEntityRow[] = [
			{
				id: 100,
				entityType: 'ShipModel',
				entityKey: '19',
				dataHash: legacyHash(mobula58),
				canonicalDataHash: canonicalHash(mobula58),
				validFromVersion: 1,
				validToVersion: 1,
			},
			{
				id: 101,
				entityType: 'ShipModel',
				entityKey: '19',
				dataHash: legacyHash(mobula59),
				canonicalDataHash: canonicalHash(mobula59),
				validFromVersion: 2,
				validToVersion: 2,
			},
		];

		const changes: CleanupChangeRow[] = [
			{
				id: 1,
				versionId: 1,
				entityType: 'ShipModel',
				entityKey: '19',
				changeType: 'added',
				oldEntityId: null,
				newEntityId: 100,
			},
			{
				id: 2,
				versionId: 2,
				entityType: 'ShipModel',
				entityKey: '19',
				changeType: 'modified',
				oldEntityId: 100,
				newEntityId: 101,
			},
			{
				id: 3,
				versionId: 3,
				entityType: 'ShipModel',
				entityKey: '19',
				changeType: 'removed',
				oldEntityId: 101,
				newEntityId: null,
			},
		];

		const plan = planServerConfigCleanup({ versions, entities, changes });

		expect(plan.deleteVersionIds).toEqual([2]);
		expect(plan.deleteEntityIds).toEqual([101]);
		expect(plan.deleteChangeIds).toEqual([2]);
		expect(plan.repointChangeOldEntities).toEqual([{ changeId: 3, oldEntityId: 100 }]);
		expect(plan.entityUpdates.find((u) => u.id === 100)?.validToVersion).toBe(1);
	});

	it('produces an empty no-op plan when database is already clean', () => {
		const mobula = { Id: 19, Offset: 2.43164992332458 };
		const hash = canonicalHash(mobula);
		const contentHash = sha256Hex(['ShipModel', '19', hash].join('\0'));

		const versions: CleanupVersionRow[] = [
			makeVersion(1, {
				contentHash,
				entityCounts: { ShipModel: 1 },
				changeSummary: { ShipModel: { added: 1, modified: 0, removed: 0 } },
			}),
		];
		const entities: CleanupEntityRow[] = [
			{
				id: 1,
				entityType: 'ShipModel',
				entityKey: '19',
				dataHash: hash,
				canonicalDataHash: hash,
				validFromVersion: 1,
				validToVersion: null,
			},
		];
		const changes: CleanupChangeRow[] = [
			{
				id: 1,
				versionId: 1,
				entityType: 'ShipModel',
				entityKey: '19',
				changeType: 'added',
				oldEntityId: null,
				newEntityId: 1,
			},
		];

		const plan = planServerConfigCleanup({ versions, entities, changes });

		expect(plan.entityUpdates).toEqual([]);
		expect(plan.repointChangeOldEntities).toEqual([]);
		expect(plan.deleteChangeIds).toEqual([]);
		expect(plan.deleteEntityIds).toEqual([]);
		expect(plan.versionUpdates).toEqual([]);
		expect(plan.deleteVersionIds).toEqual([]);
		expect(plan.warnings).toEqual([]);
	});
});
