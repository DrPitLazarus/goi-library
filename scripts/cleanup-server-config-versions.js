import postgres from 'postgres';
import { planServerConfigCleanup } from '../src/lib/server/server-config/cleanup.ts';
import { canonicalStringify, sha256Hex } from '../src/lib/server/server-config/normalize.ts';

const INGEST_ADVISORY_LOCK_ID = 739182465;
const ENTITY_FETCH_BATCH_SIZE = 500;
const SQL_BATCH_SIZE = 500;

function printUsage() {
	console.log(
		[
			'Usage:',
			'  node --env-file=.env scripts/cleanup-server-config-versions.js [--apply] [--verbose] [--db-url <url>]',
			'',
			'Description:',
			'  Recomputes canonical data_hash / content_hash values using 12-digit float normalization,',
			'  strips phantom float-noise-only entity revisions, collapses empty phantom versions into',
			'  their preceding version (merging raw_hashes and last_seen_at), and remaps any',
			'  ship_build_link.version_id references.',
			'',
			'Environment variables:',
			'  POSTGRES_URL / DB_URL_PROD / DB_URL_DEV  Target PostgreSQL connection string.',
			'',
			'Flags:',
			'  --apply          Apply changes inside a single locked transaction (default is dry-run).',
			'  --verbose        Print every stripped phantom entity change.',
			'  --db-url <url>   Explicit PostgreSQL connection string (overrides env vars).',
			'  --help, -h       Show this help text.',
		].join('\n'),
	);
}

function parseArgs(argv) {
	const args = {
		apply: false,
		verbose: false,
		dbUrl: null,
		help: false,
	};

	for (let i = 0; i < argv.length; i++) {
		const arg = argv[i];
		if (arg === '--apply') {
			args.apply = true;
		} else if (arg === '--verbose') {
			args.verbose = true;
		} else if (arg === '--help' || arg === '-h') {
			args.help = true;
		} else if (arg === '--db-url' && i + 1 < argv.length) {
			args.dbUrl = argv[++i];
		} else {
			console.error(`Unknown or incomplete argument: ${arg}`);
			printUsage();
			process.exit(1);
		}
	}

	return args;
}

async function loadStateAndPlan(sql) {
	const versionRows = await sql`
		SELECT
			id,
			content_hash,
			raw_hashes,
			data_set_id,
			label,
			first_seen_at,
			last_seen_at,
			entity_counts,
			change_summary
		FROM server_config_version
		ORDER BY id ASC
	`;

	const versions = versionRows.map((row) => ({
		id: Number(row.id),
		contentHash: String(row.content_hash),
		rawHashes: Array.isArray(row.raw_hashes) ? row.raw_hashes.map(String) : [],
		dataSetId: row.data_set_id ?? null,
		label: row.label ?? null,
		firstSeenAt: new Date(row.first_seen_at),
		lastSeenAt: new Date(row.last_seen_at),
		entityCounts: row.entity_counts ?? {},
		changeSummary: row.change_summary ?? {},
	}));

	// Stream server_config_entity in ID batches so large JSONB payloads are discarded immediately.
	const entities = [];
	let lastEntityId = 0;
	while (true) {
		const batch = await sql`
			SELECT
				id,
				entity_type,
				entity_key,
				data,
				data_hash,
				valid_from_version,
				valid_to_version
			FROM server_config_entity
			WHERE id > ${lastEntityId}
			ORDER BY id ASC
			LIMIT ${ENTITY_FETCH_BATCH_SIZE}
		`;
		if (batch.length === 0) break;

		for (const row of batch) {
			const id = Number(row.id);
			lastEntityId = id;
			const canonicalDataHash = sha256Hex(canonicalStringify(row.data));
			entities.push({
				id,
				entityType: String(row.entity_type),
				entityKey: String(row.entity_key),
				dataHash: String(row.data_hash),
				canonicalDataHash,
				validFromVersion: Number(row.valid_from_version),
				validToVersion: row.valid_to_version === null ? null : Number(row.valid_to_version),
			});
		}
	}

	const changeRows = await sql`
		SELECT
			id,
			version_id,
			entity_type,
			entity_key,
			change_type,
			old_entity_id,
			new_entity_id
		FROM server_config_change
		ORDER BY id ASC
	`;

	const changes = changeRows.map((row) => ({
		id: Number(row.id),
		versionId: Number(row.version_id),
		entityType: String(row.entity_type),
		entityKey: String(row.entity_key),
		changeType: String(row.change_type),
		oldEntityId: row.old_entity_id === null ? null : Number(row.old_entity_id),
		newEntityId: row.new_entity_id === null ? null : Number(row.new_entity_id),
	}));

	const plan = planServerConfigCleanup({ versions, entities, changes });

	const shipBuildRemapCounts = new Map();
	if (plan.deleteVersionIds.length > 0) {
		const linkRows = await sql`
			SELECT version_id, COUNT(*)::int AS count
			FROM ship_build_link
			WHERE version_id IN ${sql(plan.deleteVersionIds)}
			GROUP BY version_id
		`;
		for (const row of linkRows) {
			shipBuildRemapCounts.set(Number(row.version_id), Number(row.count));
		}
	}

	return {
		counts: {
			versions: versions.length,
			entities: entities.length,
			changes: changes.length,
		},
		plan,
		shipBuildRemapCounts,
	};
}

function printReport({ counts, plan, shipBuildRemapCounts, verbose, apply }) {
	const dataHashOnlyUpdates = plan.entityUpdates.filter((u) => u.dataHashChanged).length;
	const validToUpdates = plan.entityUpdates.filter((u) => u.validToChanged).length;
	let totalShipBuildLinksToRemap = 0;
	for (const count of shipBuildRemapCounts.values()) {
		totalShipBuildLinksToRemap += count;
	}

	console.log(`Mode: ${apply ? 'APPLY' : 'DRY-RUN (read-only)'}`);
	console.log(
		`Scanned: ${counts.versions} versions, ${counts.entities} entity revisions, ${counts.changes} change rows`,
	);
	console.log('');
	console.log('Planned changes:');
	console.log(`  - Collapse phantom versions:        ${plan.deleteVersionIds.length}`);
	console.log(`  - Delete phantom entity revisions:  ${plan.deleteEntityIds.length}`);
	console.log(`  - Delete phantom change rows:       ${plan.deleteChangeIds.length}`);
	console.log(`  - Repoint surviving change rows:    ${plan.repointChangeOldEntities.length}`);
	console.log(
		`  - Update surviving entity rows:     ${plan.entityUpdates.length} (${dataHashOnlyUpdates} data_hash, ${validToUpdates} valid_to_version)`,
	);
	console.log(`  - Update surviving version rows:    ${plan.versionUpdates.length}`);
	console.log(`  - Remap ship_build_link rows:       ${totalShipBuildLinksToRemap}`);

	if (plan.collapsedVersions.length > 0) {
		console.log('');
		console.log('Collapsed versions:');
		for (const item of plan.collapsedVersions) {
			const labelPart = item.label ? ` label="${item.label}"` : '';
			const linkCount = shipBuildRemapCounts.get(item.versionId) ?? 0;
			const linkPart = linkCount > 0 ? `, remapping ${linkCount} ship_build_link(s)` : '';
			console.log(
				`  v${item.versionId} -> v${item.targetVersionId}${labelPart} (${item.strippedChangeCount} phantom change(s), +${item.mergedRawHashesCount} raw hash(es), firstSeen=${item.firstSeenAt.toISOString()}${linkPart})`,
			);
		}
	}

	if (verbose && plan.strippedChanges.length > 0) {
		console.log('');
		console.log('Stripped phantom entity changes:');
		for (const item of plan.strippedChanges) {
			console.log(
				`  v${item.versionId} ${item.entityType}:${item.entityKey} (entity #${item.newEntityId} -> #${item.oldEntityId}, change #${item.changeId})`,
			);
		}
	}

	if (plan.warnings.length > 0) {
		console.log('');
		console.log('Warnings:');
		for (const warning of plan.warnings) {
			console.log(`  ! ${warning}`);
		}
	}
}

async function applyPlan(tx, plan) {
	// 1. Repoint surviving change rows away from to-be-deleted phantom entity IDs.
	for (let i = 0; i < plan.repointChangeOldEntities.length; i += SQL_BATCH_SIZE) {
		const batch = plan.repointChangeOldEntities
			.slice(i, i + SQL_BATCH_SIZE)
			.map((item) => [item.changeId, item.oldEntityId]);
		await tx`
			UPDATE server_config_change AS c
			SET old_entity_id = v.old_entity_id::int
			FROM (VALUES ${tx(batch)}) AS v(change_id, old_entity_id)
			WHERE c.id = v.change_id::int
		`;
	}

	// 2. Delete phantom change rows so nothing references to-be-deleted entity rows.
	for (let i = 0; i < plan.deleteChangeIds.length; i += SQL_BATCH_SIZE) {
		const batch = plan.deleteChangeIds.slice(i, i + SQL_BATCH_SIZE);
		await tx`DELETE FROM server_config_change WHERE id IN ${tx(batch)}`;
	}

	// 3. Delete phantom entity rows before extending surviving rows to valid_to_version = NULL.
	for (let i = 0; i < plan.deleteEntityIds.length; i += SQL_BATCH_SIZE) {
		const batch = plan.deleteEntityIds.slice(i, i + SQL_BATCH_SIZE);
		await tx`DELETE FROM server_config_entity WHERE id IN ${tx(batch)}`;
	}

	// 4. Update surviving entity rows (canonical data_hash and extended/remapped valid_to_version).
	for (let i = 0; i < plan.entityUpdates.length; i += SQL_BATCH_SIZE) {
		const batch = plan.entityUpdates
			.slice(i, i + SQL_BATCH_SIZE)
			.map((item) => [item.id, item.dataHash, item.validToVersion]);
		await tx`
			UPDATE server_config_entity AS e
			SET
				data_hash = v.data_hash,
				valid_to_version = v.valid_to_version::int
			FROM (VALUES ${tx(batch)}) AS v(id, data_hash, valid_to_version)
			WHERE e.id = v.id::int
		`;
	}

	// 5. Update surviving version rows (content_hash, raw_hashes, timestamps, label, counts, summary).
	for (const item of plan.versionUpdates) {
		await tx`
			UPDATE server_config_version
			SET
				content_hash = ${item.contentHash},
				raw_hashes = ${tx.json(item.rawHashes)},
				label = ${item.label},
				first_seen_at = ${item.firstSeenAt},
				last_seen_at = ${item.lastSeenAt},
				entity_counts = ${tx.json(item.entityCounts)},
				change_summary = ${tx.json(item.changeSummary)}
			WHERE id = ${item.id}
		`;
	}

	// 6. Remap any shared ship build links pinned to collapsed version IDs.
	for (const [oldVersionId, targetVersionId] of plan.versionRemap.entries()) {
		await tx`
			UPDATE ship_build_link
			SET version_id = ${targetVersionId}
			WHERE version_id = ${oldVersionId}
		`;
	}

	// 7. Delete collapsed versions (no remaining foreign-key references).
	for (let i = 0; i < plan.deleteVersionIds.length; i += SQL_BATCH_SIZE) {
		const batch = plan.deleteVersionIds.slice(i, i + SQL_BATCH_SIZE);
		await tx`DELETE FROM server_config_version WHERE id IN ${tx(batch)}`;
	}

	// 8. In-transaction sanity check: ensure no duplicate active entities remain.
	const dupActive = await tx`
		SELECT entity_type, entity_key, COUNT(*)::int AS count
		FROM server_config_entity
		WHERE valid_to_version IS NULL
		GROUP BY entity_type, entity_key
		HAVING COUNT(*) > 1
		LIMIT 5
	`;
	if (dupActive.length > 0) {
		throw new Error(
			`Post-cleanup check failed: found duplicate active entities: ${JSON.stringify(dupActive)}`,
		);
	}
}

const args = parseArgs(process.argv.slice(2));
if (args.help) {
	printUsage();
	process.exit(0);
}

const dbUrl =
	args.dbUrl || process.env.POSTGRES_URL || process.env.DB_URL_PROD || process.env.DB_URL_DEV;
if (!dbUrl) {
	console.error(
		'Missing database URL. Pass --db-url <url> or set POSTGRES_URL / DB_URL_PROD / DB_URL_DEV (e.g. via node --env-file=.env).',
	);
	process.exit(1);
}

const sql = postgres(dbUrl);

try {
	if (!args.apply) {
		const state = await loadStateAndPlan(sql);
		printReport({ ...state, verbose: args.verbose, apply: false });

		const hasChanges =
			state.plan.deleteVersionIds.length > 0 ||
			state.plan.deleteEntityIds.length > 0 ||
			state.plan.deleteChangeIds.length > 0 ||
			state.plan.entityUpdates.length > 0 ||
			state.plan.versionUpdates.length > 0;

		console.log('');
		if (hasChanges) {
			console.log('Dry-run complete. No changes were written. Re-run with --apply to execute.');
		} else {
			console.log('Database is already clean. Nothing to do.');
		}
	} else {
		await sql.begin(async (tx) => {
			await tx`SELECT pg_advisory_xact_lock(${INGEST_ADVISORY_LOCK_ID})`;
			const state = await loadStateAndPlan(tx);
			printReport({ ...state, verbose: args.verbose, apply: true });

			const hasChanges =
				state.plan.deleteVersionIds.length > 0 ||
				state.plan.deleteEntityIds.length > 0 ||
				state.plan.deleteChangeIds.length > 0 ||
				state.plan.entityUpdates.length > 0 ||
				state.plan.versionUpdates.length > 0;

			if (!hasChanges) {
				console.log('');
				console.log('Database is already clean. Nothing to do.');
				return;
			}

			await applyPlan(tx, state.plan);
			console.log('');
			console.log('Cleanup committed successfully.');
		});
	}
} finally {
	await sql.end();
}
