import mysql from 'mysql2';
import postgres from 'postgres';

const MYSQL_URL = process.env.MYSQL_URL;
const POSTGRES_URL =
	process.env.POSTGRES_URL || process.env.DB_URL_PROD || process.env.DB_URL_DEV;
const SHOULD_TRUNCATE = process.argv.includes('--truncate');

if (!MYSQL_URL || !POSTGRES_URL) {
	console.error(
		[
			'Usage:',
			'  MYSQL_URL="mysql://user:pass@host:3306/db" POSTGRES_URL="postgres://user:pass@host:5432/db" node scripts/migrate-mysql-to-postgres.js [--truncate]',
			'',
			'Environment variables:',
			'  MYSQL_URL     Required. Source MySQL connection string.',
			'  POSTGRES_URL  Target PostgreSQL connection string (falls back to DB_URL_PROD or DB_URL_DEV).',
			'',
			'Flags:',
			'  --truncate    Truncate all 21 target Postgres tables (RESTART IDENTITY CASCADE) before migrating.',
		].join('\n'),
	);
	process.exit(1);
}

/**
 * All 21 tables ordered so foreign-key parents are migrated before children.
 * Note: `player` intentionally omits `ranks_total` and `played_time_total`
 * because they are GENERATED ALWAYS AS (...) STORED in PostgreSQL.
 */
const TABLES = [
	{
		name: 'cached_repository',
		columns: ['created_at', 'id', 'json', 'submitter_id'],
		timestamps: ['created_at'],
		jsonb: ['json'],
		booleans: [],
		serialId: true,
		batchSize: 5,
	},
	{
		name: 'cached_repository_float_constant',
		columns: ['created_at', 'key', 'value'],
		timestamps: ['created_at'],
		jsonb: [],
		booleans: [],
	},
	{
		name: 'cached_repository_system_configuration',
		columns: ['created_at', 'key', 'value'],
		timestamps: ['created_at'],
		jsonb: [],
		booleans: [],
	},
	{
		name: 'cached_repository_text',
		columns: ['created_at', 'id', 'key', 'en'],
		timestamps: ['created_at'],
		jsonb: [],
		booleans: [],
	},
	{
		name: 'cached_repository_skill_config',
		columns: [
			'created_at',
			'activation_id',
			'name',
			'name_text_id',
			'cooldown_time',
			'context',
			'range',
			'type',
			'description_text_id',
			'public',
			'coop_only',
			'default_unlocked',
			'golden_asset_id',
			'special_ability_id',
		],
		timestamps: ['created_at'],
		jsonb: [],
		booleans: ['public', 'coop_only', 'default_unlocked'],
	},
	{
		name: 'cached_repository_skill_effect',
		columns: [
			'created_at',
			'id',
			'activation_id',
			'unlock_level',
			'type',
			'duration',
			'strength',
			'scale',
		],
		timestamps: ['created_at'],
		jsonb: [],
		booleans: [],
	},
	{
		name: 'cached_repository_skill_effect_descriptor',
		columns: [
			'created_at',
			'id',
			'type',
			'context',
			'mixed_format_string',
			'duration_format_string',
			'strength_format_string',
		],
		timestamps: ['created_at'],
		jsonb: [],
		booleans: [],
	},
	{
		name: 'cached_repository_special_ability',
		columns: [
			'created_at',
			'id',
			'activation_id',
			'class_name',
			'cooldown_time',
			'duration',
			'shipwide_display',
		],
		timestamps: ['created_at'],
		jsonb: [],
		booleans: ['shipwide_display'],
	},
	{
		name: 'cached_repository_special_ability_param',
		columns: ['created_at', 'id', 'special_ability_id', 'key', 'value'],
		timestamps: ['created_at'],
		jsonb: [],
		booleans: [],
		serialId: true,
	},
	{
		name: 'cached_repository_item',
		columns: ['created_at', 'id'],
		timestamps: ['created_at'],
		jsonb: [],
		booleans: [],
	},
	{
		name: 'cached_repository_difficulty_level',
		columns: [
			'created_at',
			'id',
			'name',
			'public',
			'level_lower_bound',
			'level_upper_bound',
			'world_score_modifier',
			'enemy_budge_scale',
		],
		timestamps: ['created_at'],
		jsonb: [],
		booleans: ['public'],
	},
	{
		name: 'cached_repository_difficulty_level_modifier',
		columns: [
			'created_at',
			'difficulty_level_id',
			'id',
			'team',
			'affects_units',
			'effect',
			'strength',
		],
		timestamps: ['created_at'],
		jsonb: [],
		booleans: [],
	},
	{
		name: 'clan',
		columns: [
			'created_at',
			'updated_at',
			'id',
			'name',
			'tag',
			'quote',
			'message1',
			'message2',
			'message3',
			'xp',
			'commendations',
			'member_count',
			'submitter_id',
		],
		timestamps: ['created_at', 'updated_at'],
		jsonb: [],
		booleans: [],
	},
	{
		name: 'player',
		columns: [
			'created_at',
			'updated_at',
			'id',
			'name',
			'last_online',
			'last_known_class',
			'clan_role',
			'profile_picture',
			'clan_id',
			'title_id',
			'title',
			'description',
			'join_date',
			'skirmish_matches',
			'alliance_matches',
			'match_completion_rate',
			'faction_id',
			'ranks',
			'played_time',
			'badges',
			'achievements',
			'appearance',
			'submitter_id',
		],
		timestamps: ['created_at', 'updated_at', 'last_online', 'join_date'],
		jsonb: ['ranks', 'played_time', 'badges', 'achievements', 'appearance'],
		booleans: [],
	},
	{
		name: 'faction_leader',
		columns: [
			'created_at',
			'updated_at',
			'id',
			'submission_id',
			'faction_id',
			'rank',
			'user_id',
			'user_name',
			'efforts',
			'submitter_id',
		],
		timestamps: ['created_at', 'updated_at'],
		jsonb: [],
		booleans: [],
		serialId: true,
	},
	{
		name: 'territory_state',
		columns: [
			'created_at',
			'updated_at',
			'id',
			'submission_id',
			'territory_id',
			'faction_id',
			'alliance_id',
			'submitter_id',
		],
		timestamps: ['created_at', 'updated_at'],
		jsonb: [],
		booleans: [],
		serialId: true,
	},
	{
		name: 'territory_conflict',
		columns: [
			'created_at',
			'updated_at',
			'id',
			'submission_id',
			'territory_id',
			'faction_id',
			'is_defender',
			'efforts',
			'goal',
			'additional_goal',
			'wall',
			'leaders_deployed_count',
			'submitter_id',
		],
		timestamps: ['created_at', 'updated_at'],
		jsonb: [],
		booleans: ['is_defender'],
		serialId: true,
	},
	{
		name: 'territory_conflict_modifier',
		columns: [
			'created_at',
			'updated_at',
			'id',
			'modifier',
			'amount',
			'additional_info',
			'submitter_id',
		],
		timestamps: ['created_at', 'updated_at'],
		jsonb: [],
		booleans: [],
		serialId: true,
	},
	{
		name: 'territory_conflict_modifier_pair',
		columns: ['conflict_id', 'modifier_id'],
		timestamps: [],
		jsonb: [],
		booleans: [],
	},
	{
		name: 'territory_conflict_log',
		columns: [
			'created_at',
			'updated_at',
			'submission_id',
			'faction_id',
			'target_faction_id',
			'territory_id',
			'type',
			'time',
			'submitter_id',
		],
		timestamps: ['created_at', 'updated_at', 'time'],
		jsonb: [],
		booleans: [],
	},
	{
		name: 'world_event',
		columns: [
			'created_at',
			'updated_at',
			'id',
			'name',
			'type',
			'raw_objectives',
			'objectives',
			'description',
			'image_id',
			'start_time',
			'end_time',
			'complete_time',
			'completed_factions',
			'progress',
			'progress_history',
			'rewards',
			'reward_buff',
			'reward_buff_amount',
			'reward_buff_hours',
			'reward_multiplier',
			'duration_modifier',
			'original_duration_seconds',
			'event_type',
			'alliance_id',
			'submitter_id',
		],
		timestamps: ['created_at', 'updated_at', 'start_time', 'end_time', 'complete_time'],
		jsonb: ['raw_objectives', 'completed_factions', 'progress', 'progress_history', 'rewards'],
		booleans: [],
	},
];

const NULLABLE_TIMESTAMPS = new Set(['world_event.complete_time']);

function stripNulBytes(str) {
	return str.includes('\u0000') ? str.replace(/\u0000/g, '') : str;
}

function normalizeTimestamp(value, tableName, columnName) {
	if (value == null) return null;
	if (value instanceof Date) {
		return Number.isNaN(value.getTime()) ? null : value.toISOString();
	}
	const str = String(value).trim();
	if (str === '' || str.startsWith('0000-00-00')) {
		if (NULLABLE_TIMESTAMPS.has(`${tableName}.${columnName}`)) {
			return null;
		}
		console.warn(
			`[warn] ${tableName}.${columnName} had zero/empty timestamp (${JSON.stringify(value)}), substituting 1970-01-01T00:00:00Z`,
		);
		return '1970-01-01T00:00:00Z';
	}
	if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}/.test(str)) {
		return `${str.replace(' ', 'T')}Z`;
	}
	return str;
}

function normalizeJsonb(pg, value) {
	if (value == null) return null;
	let parsed = value;
	if (typeof value === 'string') {
		parsed = JSON.parse(stripNulBytes(value));
	} else {
		const serialized = JSON.stringify(value);
		if (serialized && serialized.includes('\\u0000')) {
			parsed = JSON.parse(serialized.replace(/\\u0000/g, ''));
		}
	}
	return pg.json(parsed);
}

function transformRow(pg, table, row) {
	const tsSet = new Set(table.timestamps);
	const jsonbSet = new Set(table.jsonb);
	const boolSet = new Set(table.booleans);

	const out = {};
	for (const col of table.columns) {
		let val = row[col];
		if (boolSet.has(col)) {
			val = val == null ? null : Boolean(val);
		} else if (tsSet.has(col)) {
			val = normalizeTimestamp(val, table.name, col);
		} else if (jsonbSet.has(col)) {
			val = normalizeJsonb(pg, val);
		} else if (typeof val === 'string') {
			val = stripNulBytes(val);
		}
		out[col] = val;
	}
	return out;
}

async function flushBatch(pg, table, batch) {
	if (batch.length === 0) return;
	await pg`INSERT INTO ${pg(table.name)} ${pg(batch, ...table.columns)} ON CONFLICT DO NOTHING`;
}

async function migrateTable(mysqlStreamConn, mysqlMetaConn, pg, table) {
	const batchSize = table.batchSize ?? 500;
	const [[countRow]] = await mysqlMetaConn.query(
		`SELECT COUNT(*) AS cnt FROM \`${table.name}\``,
	);
	const totalRows = Number(countRow.cnt);

	if (totalRows === 0) {
		console.log(`[skip] ${table.name}: 0 rows in MySQL`);
		return;
	}

	const selectCols = table.columns.map((c) => `\`${c}\``).join(', ');
	const selectSql = `SELECT ${selectCols} FROM \`${table.name}\``;

	let migrated = 0;
	let batch = [];
	const logEvery = batchSize * 10;

	const logProgress = (force = false) => {
		if (force || migrated % logEvery === 0 || migrated === totalRows) {
			const pct = ((migrated / totalRows) * 100).toFixed(1);
			console.log(
				`  ${table.name}: ${migrated.toLocaleString()} / ${totalRows.toLocaleString()} (${pct}%)`,
			);
		}
	};

	const stream = mysqlStreamConn.query(selectSql).stream({ highWaterMark: batchSize });
	for await (const row of stream) {
		batch.push(transformRow(pg, table, row));
		if (batch.length >= batchSize) {
			await flushBatch(pg, table, batch);
			migrated += batch.length;
			batch = [];
			logProgress();
		}
	}

	if (batch.length > 0) {
		await flushBatch(pg, table, batch);
		migrated += batch.length;
		logProgress(true);
	}
}

async function resetSequences(pg) {
	console.log('\nResetting serial sequences...');
	for (const table of TABLES.filter((t) => t.serialId)) {
		const [{ max_id }] = await pg`SELECT MAX(id) AS max_id FROM ${pg(table.name)}`;
		const isCalled = max_id != null;
		const nextVal = max_id != null ? Number(max_id) : 1;
		await pg`SELECT setval(pg_get_serial_sequence(${table.name}, 'id'), ${nextVal}, ${isCalled})`;
		console.log(`  ${table.name}.id sequence -> ${nextVal} (is_called=${isCalled})`);
	}
}

async function verifyCounts(mysqlMetaConn, pg) {
	console.log('\nVerifying row counts (MySQL vs PostgreSQL)...');
	let mismatchCount = 0;

	for (const table of TABLES) {
		const [[myRow]] = await mysqlMetaConn.query(
			`SELECT COUNT(*) AS cnt FROM \`${table.name}\``,
		);
		const [pgRow] = await pg`SELECT COUNT(*)::bigint AS cnt FROM ${pg(table.name)}`;
		const myCount = Number(myRow.cnt);
		const pgCount = Number(pgRow.cnt);
		const match = myCount === pgCount;
		if (!match) mismatchCount++;
		const status = match ? 'OK' : 'MISMATCH';
		console.log(
			`  [${status}] ${table.name.padEnd(42)} MySQL=${String(myCount).padStart(8)}  Postgres=${String(pgCount).padStart(8)}`,
		);
	}

	return mismatchCount;
}

async function main() {
	const startedAt = Date.now();
	const mysqlStreamConn = mysql.createConnection({
		uri: MYSQL_URL,
		timezone: 'Z',
		dateStrings: true,
	});
	const mysqlMetaConn = mysqlStreamConn.promise();
	// Separate connection for metadata/count queries while streaming on mysqlStreamConn
	const mysqlCountConn = mysql
		.createConnection({
			uri: MYSQL_URL,
			timezone: 'Z',
			dateStrings: true,
		})
		.promise();

	const pg = postgres(POSTGRES_URL, {
		max: 5,
		connection: { TimeZone: 'UTC' },
	});

	try {
		await mysqlMetaConn.ping();
		await mysqlCountConn.ping();
		await pg`SELECT 1`;
		console.log('Connected to MySQL and PostgreSQL.');

		if (SHOULD_TRUNCATE) {
			console.log('Truncating target PostgreSQL tables (--truncate)...');
			const tableList = TABLES.map((t) => `"${t.name}"`).join(', ');
			await pg.unsafe(`TRUNCATE TABLE ${tableList} RESTART IDENTITY CASCADE`);
		}

		console.log('\nStarting data migration...');
		for (const table of TABLES) {
			console.log(`\nMigrating ${table.name}...`);
			await migrateTable(mysqlStreamConn, mysqlCountConn, pg, table);
		}

		await resetSequences(pg);
		const mismatches = await verifyCounts(mysqlCountConn, pg);

		const elapsedSec = ((Date.now() - startedAt) / 1000).toFixed(1);
		if (mismatches > 0) {
			console.error(`\nCompleted in ${elapsedSec}s with ${mismatches} table count mismatch(es).`);
			process.exitCode = 1;
		} else {
			console.log(`\nAll 21 tables migrated and verified cleanly in ${elapsedSec}s!`);
		}
	} finally {
		await Promise.allSettled([
			mysqlMetaConn.end(),
			mysqlCountConn.end(),
			pg.end({ timeout: 5 }),
		]);
	}
}

main().catch((err) => {
	console.error('\nMigration failed:', err);
	process.exit(1);
});
