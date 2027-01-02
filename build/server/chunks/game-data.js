import { A as sql, C as real, D as boolean, E as doublePrecision, M as foreignKey, N as entityKind, O as TableAliasProxyHandler, P as is, S as serial, T as integer, _ as primaryKey, b as timestamp, c as gte, f as isNull, g as or, i as and, j as IndexedColumn, k as SQL, m as lte, n as asc, o as eq, r as desc, t as db, u as inArray, v as pgTable, w as jsonb, x as text, y as varchar } from "./client.js";
import { l as normalizeDamageType } from "./damage-calculator.js";
import { s as normalizeWorldLocations } from "./world-event-resources.js";
import { t as error } from "./exports.js";
// node_modules/.pnpm/drizzle-orm@0.45.4_gel@2.1._15582abe11c38d912b968246a6d72a70/node_modules/drizzle-orm/pg-core/indexes.js
var IndexBuilderOn = class {
	constructor(unique, name) {
		this.unique = unique;
		this.name = name;
	}
	static [entityKind] = "PgIndexBuilderOn";
	on(...columns) {
		return new IndexBuilder(columns.map((it) => {
			if (is(it, SQL)) return it;
			it = it;
			const clonedIndexedColumn = new IndexedColumn(it.name, !!it.keyAsName, it.columnType, it.indexConfig);
			it.indexConfig = JSON.parse(JSON.stringify(it.defaultConfig));
			return clonedIndexedColumn;
		}), this.unique, false, this.name);
	}
	onOnly(...columns) {
		return new IndexBuilder(columns.map((it) => {
			if (is(it, SQL)) return it;
			it = it;
			const clonedIndexedColumn = new IndexedColumn(it.name, !!it.keyAsName, it.columnType, it.indexConfig);
			it.indexConfig = it.defaultConfig;
			return clonedIndexedColumn;
		}), this.unique, true, this.name);
	}
	/**
	* Specify what index method to use. Choices are `btree`, `hash`, `gist`, `spgist`, `gin`, `brin`, or user-installed access methods like `bloom`. The default method is `btree.
	*
	* If you have the `pg_vector` extension installed in your database, you can use the `hnsw` and `ivfflat` options, which are predefined types.
	*
	* **You can always specify any string you want in the method, in case Drizzle doesn't have it natively in its types**
	*
	* @param method The name of the index method to be used
	* @param columns
	* @returns
	*/
	using(method, ...columns) {
		return new IndexBuilder(columns.map((it) => {
			if (is(it, SQL)) return it;
			it = it;
			const clonedIndexedColumn = new IndexedColumn(it.name, !!it.keyAsName, it.columnType, it.indexConfig);
			it.indexConfig = JSON.parse(JSON.stringify(it.defaultConfig));
			return clonedIndexedColumn;
		}), this.unique, true, this.name, method);
	}
};
var IndexBuilder = class {
	static [entityKind] = "PgIndexBuilder";
	/** @internal */
	config;
	constructor(columns, unique, only, name, method = "btree") {
		this.config = {
			name,
			columns,
			unique,
			only,
			method
		};
	}
	concurrently() {
		this.config.concurrently = true;
		return this;
	}
	with(obj) {
		this.config.with = obj;
		return this;
	}
	where(condition) {
		this.config.where = condition;
		return this;
	}
	/** @internal */
	build(table) {
		return new Index(this.config, table);
	}
};
var Index = class {
	static [entityKind] = "PgIndex";
	config;
	constructor(config, table) {
		this.config = {
			...config,
			table
		};
	}
};
function index(name) {
	return new IndexBuilderOn(false, name);
}
// node_modules/.pnpm/drizzle-orm@0.45.4_gel@2.1._15582abe11c38d912b968246a6d72a70/node_modules/drizzle-orm/pg-core/alias.js
function alias(table, alias2) {
	return new Proxy(table, new TableAliasProxyHandler(alias2, false));
}
// src/lib/server/db/schema.ts
var timestampColumns = {
	createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
	updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow()
};
/**
* @deprecated Legacy unversioned cached_repository* tables. Retained temporarily
* to keep migrations non-destructive while server_config_* serves all config data.
*/
var cachedRepository = pgTable("cached_repository", {
	createdAt: timestampColumns.createdAt,
	id: serial().primaryKey(),
	json: jsonb().default({}),
	submitterId: integer().notNull()
}, (table) => [index("created_at_index").on(table.createdAt)]);
var cachedRepositoryFloatConstant = pgTable("cached_repository_float_constant", {
	createdAt: timestampColumns.createdAt,
	key: varchar("key", { length: 255 }).primaryKey(),
	value: doublePrecision("value").notNull()
});
var cachedRepositorySystemConfiguration = pgTable("cached_repository_system_configuration", {
	createdAt: timestampColumns.createdAt,
	key: varchar("key", { length: 255 }).primaryKey(),
	value: text("value").notNull()
});
var cachedRepositoryText = pgTable("cached_repository_text", {
	createdAt: timestampColumns.createdAt,
	id: integer("id").primaryKey(),
	key: varchar("key", { length: 255 }).notNull(),
	en: text("en").notNull()
});
var cachedRepositorySkillConfig = pgTable("cached_repository_skill_config", {
	createdAt: timestampColumns.createdAt,
	activationId: integer("activation_id").primaryKey(),
	name: varchar("name", { length: 255 }).notNull(),
	nameTextId: integer("name_text_id").notNull(),
	cooldownTime: doublePrecision("cooldown_time").notNull(),
	context: varchar("context", { length: 255 }).notNull(),
	range: varchar("range", { length: 255 }).notNull(),
	type: varchar("type", { length: 255 }).notNull(),
	descriptionTextId: integer("description_text_id").notNull(),
	public: boolean("public").notNull(),
	coopOnly: boolean("coop_only").notNull(),
	defaultUnlocked: boolean("default_unlocked").notNull(),
	goldenAssetId: integer("golden_asset_id").notNull(),
	specialAbilityId: integer("special_ability_id")
});
var cachedRepositorySkillEffect = pgTable("cached_repository_skill_effect", {
	createdAt: timestampColumns.createdAt,
	id: integer("id").primaryKey(),
	activationId: integer("activation_id").notNull(),
	unlockLevel: integer("unlock_level").notNull(),
	type: varchar("type", { length: 255 }).notNull(),
	duration: doublePrecision("duration").notNull(),
	strength: doublePrecision("strength").notNull(),
	scale: doublePrecision("scale").notNull()
});
var cachedRepositorySkillEffectDescriptor = pgTable("cached_repository_skill_effect_descriptor", {
	createdAt: timestampColumns.createdAt,
	id: integer("id").primaryKey(),
	type: varchar("type", { length: 255 }).notNull(),
	context: text("context").notNull(),
	mixedFormatString: text("mixed_format_string").notNull(),
	durationFormatString: text("duration_format_string").notNull(),
	strengthFormatString: text("strength_format_string").notNull()
});
var cachedRepositorySpecialAbility = pgTable("cached_repository_special_ability", {
	createdAt: timestampColumns.createdAt,
	id: integer("id").primaryKey(),
	activationId: integer("activation_id").notNull(),
	className: varchar("class_name", { length: 255 }).notNull(),
	cooldownTime: integer("cooldown_time").notNull(),
	duration: integer("duration").notNull(),
	shipwideDisplay: boolean("shipwide_display").notNull()
});
var cachedRepositorySpecialAbilityParam = pgTable("cached_repository_special_ability_param", {
	createdAt: timestampColumns.createdAt,
	id: serial("id").primaryKey(),
	specialAbilityId: integer("special_ability_id").notNull(),
	key: varchar("key", { length: 255 }).notNull(),
	value: varchar("value", { length: 255 }).notNull()
});
var cachedRepositoryItem = pgTable("cached_repository_item", {
	createdAt: timestampColumns.createdAt,
	id: integer("id").primaryKey()
});
var cachedRepositoryDifficultyLevel = pgTable("cached_repository_difficulty_level", {
	createdAt: timestampColumns.createdAt,
	id: integer("id").primaryKey(),
	name: varchar("name", { length: 255 }).notNull(),
	public: boolean("public").notNull(),
	levelLowerBound: integer("level_lower_bound").notNull(),
	levelUpperBound: integer("level_upper_bound").notNull(),
	worldScoreModifier: doublePrecision("world_score_modifier").notNull(),
	enemyBudgetScale: doublePrecision("enemy_budge_scale").notNull()
});
var cachedRepositoryDifficultyLevelModifier = pgTable("cached_repository_difficulty_level_modifier", {
	createdAt: timestampColumns.createdAt,
	difficultyLevelId: integer("difficulty_level_id").notNull(),
	id: integer("id").primaryKey(),
	team: varchar("team", { length: 25 }).notNull(),
	affectsUnits: varchar("affects_units", { length: 255 }).notNull(),
	effect: varchar("effect", { length: 255 }).notNull(),
	strength: doublePrecision("strength").notNull()
});
var clan = pgTable("clan", {
	...timestampColumns,
	id: integer("id").primaryKey(),
	name: varchar("name", { length: 100 }).notNull(),
	tag: varchar("tag", { length: 4 }).notNull(),
	quote: text("quote"),
	message1: text("message1"),
	message2: text("message2"),
	message3: text("message3"),
	xp: integer("xp").notNull(),
	commendations: integer("commendations").notNull(),
	memberCount: integer("member_count").notNull(),
	submitterId: integer()
}, (table) => [index("clan_commendations_idx").on(table.commendations.desc(), table.id.asc()), index("clan_member_count_idx").on(table.memberCount.desc(), table.id.asc())]);
var player = pgTable("player", {
	...timestampColumns,
	id: integer("id").primaryKey(),
	name: varchar("name", { length: 32 }).notNull(),
	lastOnline: timestamp("last_online", { withTimezone: true }).notNull(),
	lastKnownClass: integer("last_known_class").notNull(),
	clanRole: integer("clan_role").notNull(),
	profilePicture: integer("profile_picture").notNull(),
	clanId: integer("clan_id").notNull(),
	titleId: integer("title_id").notNull(),
	title: varchar("title", { length: 32 }).notNull(),
	description: varchar("description", { length: 64 }),
	joinDate: timestamp("join_date", { withTimezone: true }).notNull(),
	skirmishMatches: integer("skirmish_matches").notNull(),
	allianceMatches: integer("alliance_matches").notNull(),
	matchCompletionRate: real("match_completion_rate").notNull(),
	factionId: integer("faction_id").notNull(),
	ranks: jsonb("ranks").notNull(),
	ranksTotal: integer("ranks_total").generatedAlwaysAs(() => sql`COALESCE((${player.ranks}->>'Pilot')::int, 0) + COALESCE((${player.ranks}->>'Gunner')::int, 0) + COALESCE((${player.ranks}->>'Engineer')::int, 0)`).notNull(),
	playedTime: jsonb("played_time").notNull(),
	playedTimeTotal: integer("played_time_total").generatedAlwaysAs(() => sql`COALESCE((${player.playedTime}->>'Pilot')::int, 0) + COALESCE((${player.playedTime}->>'Gunner')::int, 0) + COALESCE((${player.playedTime}->>'Engineer')::int, 0)`).notNull(),
	badges: jsonb("badges").notNull(),
	achievements: jsonb("achievements").notNull(),
	appearance: jsonb("appearance").notNull(),
	submitterId: integer()
}, (table) => [
	index("nameIndex").on(table.name),
	index("clanIndex").on(table.clanId),
	index("player_played_time_total_idx").on(table.playedTimeTotal.desc(), table.id.asc()),
	index("player_ranks_total_idx").on(table.ranksTotal.desc(), table.id.asc()),
	index("player_last_online_idx").on(table.lastOnline.desc(), table.id.asc())
]);
var factionLeader = pgTable("faction_leader", {
	...timestampColumns,
	id: serial("id").primaryKey(),
	submissionId: integer("submission_id").notNull(),
	factionId: integer("faction_id").notNull(),
	rank: integer("rank").notNull(),
	userId: integer("user_id").notNull(),
	userName: varchar("user_name", { length: 32 }).notNull(),
	efforts: integer("efforts").notNull(),
	submitterId: integer()
}, (table) => [index("fl_submission_faction_rank_idx").on(table.submissionId.desc(), table.factionId.asc(), table.rank.asc()), index("fl_user_created_idx").on(table.userId.asc(), table.createdAt.desc())]);
var territoryState = pgTable("territory_state", {
	...timestampColumns,
	id: serial().primaryKey(),
	submissionId: integer().notNull(),
	territoryId: integer().notNull(),
	factionId: integer().notNull(),
	allianceId: integer().notNull(),
	submitterId: integer()
}, (table) => [index("ts_submission_idx").on(table.submissionId.desc()), index("ts_created_at_idx").on(table.createdAt.asc())]);
var territoryConflict = pgTable("territory_conflict", {
	...timestampColumns,
	id: serial().primaryKey(),
	submissionId: integer().notNull(),
	territoryId: integer().notNull(),
	factionId: integer().notNull(),
	isDefender: boolean().notNull(),
	efforts: integer().notNull(),
	goal: integer().notNull(),
	additionalGoal: integer().notNull(),
	wall: integer().notNull(),
	leadersDeployedCount: integer().notNull(),
	submitterId: integer()
}, (table) => [index("tc_submission_idx").on(table.submissionId.desc())]);
var territoryConflictModifier = pgTable("territory_conflict_modifier", {
	...timestampColumns,
	id: serial().primaryKey(),
	modifier: varchar({ length: 64 }).notNull(),
	amount: real().notNull(),
	additionalInfo: varchar({ length: 64 }),
	submitterId: integer()
});
var territoryConflictModifierPair = pgTable("territory_conflict_modifier_pair", {
	conflictId: integer().notNull(),
	modifierId: integer().notNull()
}, (table) => [
	primaryKey({ columns: [table.conflictId, table.modifierId] }),
	foreignKey({
		columns: [table.conflictId],
		foreignColumns: [territoryConflict.id],
		name: "conflict_id_fk"
	}),
	foreignKey({
		columns: [table.modifierId],
		foreignColumns: [territoryConflictModifier.id],
		name: "conflict_modifier_id_fk"
	})
]);
var territoryConflictLog = pgTable("territory_conflict_log", {
	...timestampColumns,
	submissionId: integer().notNull(),
	factionId: integer().notNull(),
	targetFactionId: integer().notNull(),
	territoryId: integer().notNull(),
	type: varchar({ length: 32 }).notNull(),
	time: timestamp({ withTimezone: true }).notNull(),
	submitterId: integer().notNull()
}, (table) => [primaryKey({
	columns: [
		table.factionId,
		table.targetFactionId,
		table.territoryId,
		table.type,
		table.time
	],
	name: "territory_conflict_log_pkey"
}), index("tcl_time_type_idx").on(table.time.desc(), table.type.asc())]);
var worldEvent = pgTable("world_event", {
	...timestampColumns,
	id: integer().primaryKey().notNull(),
	name: varchar({ length: 255 }).notNull(),
	type: varchar({ length: 128 }).notNull(),
	rawObjectives: jsonb().$type().notNull(),
	objectives: text().notNull(),
	description: text(),
	imageId: integer().notNull(),
	startTime: timestamp({ withTimezone: true }).notNull(),
	endTime: timestamp({ withTimezone: true }).notNull(),
	originalStartTime: timestamp({ withTimezone: true }),
	originalEndTime: timestamp({ withTimezone: true }),
	completeTime: timestamp({ withTimezone: true }),
	completedFactions: jsonb().$type().default([]).notNull(),
	progress: jsonb().$type().default([]).notNull(),
	resourceProgress: jsonb().$type().default([]).notNull(),
	progressHistory: jsonb().$type().default([]).notNull(),
	rewards: jsonb().$type().default([]),
	rewardBuff: varchar({ length: 128 }).notNull(),
	rewardBuffAmount: real().notNull(),
	rewardBuffHours: real().notNull(),
	rewardModifier: integer().default(0).notNull(),
	rewardMultiplier: real().notNull(),
	durationModifier: real().notNull(),
	originalDurationSeconds: integer().notNull(),
	logs: jsonb().$type().default([]).notNull(),
	eventType: varchar({ length: 64 }).notNull(),
	allianceId: integer().notNull(),
	submitterId: integer()
}, (table) => [index("we_complete_start_idx").on(sql`${table.completeTime} DESC NULLS FIRST`, table.startTime.desc())]);
var serverConfigVersion = pgTable("server_config_version", {
	id: serial().primaryKey(),
	contentHash: varchar({ length: 64 }).notNull(),
	rawHashes: jsonb().$type().default([]).notNull(),
	dataSetId: varchar({ length: 128 }),
	label: text(),
	isHidden: boolean().default(false).notNull(),
	firstSeenAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
	lastSeenAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
	submitterId: integer(),
	entityCounts: jsonb().$type().default({}).notNull(),
	changeSummary: jsonb().$type().default({}).notNull()
}, (table) => [index("scv_content_hash_idx").on(table.contentHash)]);
var serverConfigEntity = pgTable("server_config_entity", {
	id: serial().primaryKey(),
	entityType: varchar({ length: 64 }).notNull(),
	entityKey: varchar({ length: 255 }).notNull(),
	data: jsonb().notNull(),
	dataHash: varchar({ length: 64 }).notNull(),
	validFromVersion: integer().notNull().references(() => serverConfigVersion.id),
	validToVersion: integer().references(() => serverConfigVersion.id)
}, (table) => [
	index("sce_type_versions_idx").on(table.entityType, table.validFromVersion, table.validToVersion),
	index("sce_type_key_from_idx").on(table.entityType, table.entityKey, table.validFromVersion),
	index("sce_active_type_key_idx").on(table.entityType, table.entityKey).where(sql`valid_to_version IS NULL`),
	index("sce_type_data_type_idx").on(table.entityType, sql`(${table.data}->>'Type')`),
	index("sce_type_decoration_type_idx").on(table.entityType, sql`(${table.data}->>'DecorationType')`)
]);
var serverConfigChange = pgTable("server_config_change", {
	id: serial().primaryKey(),
	versionId: integer().notNull().references(() => serverConfigVersion.id),
	entityType: varchar({ length: 64 }).notNull(),
	entityKey: varchar({ length: 255 }).notNull(),
	changeType: varchar({ length: 16 }).notNull(),
	oldEntityId: integer().references(() => serverConfigEntity.id),
	newEntityId: integer().references(() => serverConfigEntity.id)
}, (table) => [index("scc_version_type_idx").on(table.versionId, table.entityType)]);
var shipBuildLink = pgTable("ship_build_link", {
	code: varchar("code", { length: 12 }).primaryKey(),
	contentHash: varchar("content_hash", { length: 64 }).notNull().unique(),
	encoded: text("encoded").notNull(),
	versionId: integer("version_id"),
	createdAt: timestampColumns.createdAt
});
var customkitModel = pgTable("customkit_model", {
	...timestampColumns,
	modelId: varchar("model_id", { length: 64 }).primaryKey(),
	sha256: varchar("sha256", { length: 64 }).notNull().unique(),
	displayName: varchar("display_name", { length: 128 }).notNull(),
	format: varchar("format", { length: 24 }).notNull(),
	fileSize: integer("file_size").notNull(),
	storageKey: varchar("storage_key", { length: 255 }).notNull(),
	uploaderId: integer("uploader_id").notNull(),
	uploaderSteamId: varchar("uploader_steam_id", { length: 32 }),
	metadata: jsonb("metadata").$type().default({}).notNull(),
	isPublic: boolean("is_public").notNull().default(false),
	isBanned: boolean("is_banned").notNull().default(false),
	lastAccessedAt: timestamp("last_accessed_at", { withTimezone: true }).notNull().defaultNow()
}, (table) => [index("customkit_model_public_idx").on(table.isPublic, table.isBanned), index("customkit_model_last_accessed_idx").on(table.lastAccessedAt)]);
var customkitPlayerLoadout = pgTable("customkit_player_loadout", {
	...timestampColumns,
	userId: integer("user_id").primaryKey(),
	steamId: varchar("steam_id", { length: 32 }),
	authTokenHash: varchar("auth_token_hash", { length: 64 }),
	modelId: varchar("model_id", { length: 64 }),
	metadata: jsonb("metadata").$type().default({}).notNull()
});
var customkitBannedSteam = pgTable("customkit_banned_steam", {
	createdAt: timestampColumns.createdAt,
	steamId: varchar("steam_id", { length: 32 }).primaryKey(),
	reason: varchar("reason", { length: 255 })
});
var schema = {
	cachedRepository,
	cachedRepositoryFloatConstant,
	cachedRepositoryItem,
	cachedRepositorySkillConfig,
	cachedRepositorySkillEffect,
	cachedRepositorySkillEffectDescriptor,
	cachedRepositorySpecialAbility,
	cachedRepositorySpecialAbilityParam,
	cachedRepositorySystemConfiguration,
	cachedRepositoryText,
	cachedRepositoryDifficultyLevel,
	cachedRepositoryDifficultyLevelModifier,
	clan,
	player,
	factionLeader,
	territoryState,
	territoryConflict,
	territoryConflictModifier,
	territoryConflictModifierPair,
	territoryConflictLog,
	worldEvent,
	serverConfigVersion,
	serverConfigEntity,
	serverConfigChange,
	shipBuildLink,
	customkitModel,
	customkitPlayerLoadout,
	customkitBannedSteam
};
// src/lib/server/server-config/versions.ts
async function listServerConfigVersions(options) {
	const includeHidden = options?.includeHidden ?? false;
	const baseQuery = db.select({
		id: serverConfigVersion.id,
		contentHash: serverConfigVersion.contentHash,
		rawHashes: serverConfigVersion.rawHashes,
		dataSetId: serverConfigVersion.dataSetId,
		label: serverConfigVersion.label,
		isHidden: serverConfigVersion.isHidden,
		firstSeenAt: serverConfigVersion.firstSeenAt,
		lastSeenAt: serverConfigVersion.lastSeenAt,
		submitterId: serverConfigVersion.submitterId,
		entityCounts: serverConfigVersion.entityCounts,
		changeSummary: serverConfigVersion.changeSummary
	}).from(serverConfigVersion);
	return await (includeHidden ? baseQuery.orderBy(desc(serverConfigVersion.id)) : baseQuery.where(eq(serverConfigVersion.isHidden, false)).orderBy(desc(serverConfigVersion.id)));
}
async function updateServerConfigVersionMetadata(versionId, updates) {
	return (await db.update(serverConfigVersion).set({
		label: updates.label,
		dataSetId: updates.dataSetId
	}).where(eq(serverConfigVersion.id, versionId)).returning({ id: serverConfigVersion.id })).length > 0;
}
async function setServerConfigVersionsHidden(versionIds, isHidden) {
	if (versionIds.length === 0) return 0;
	return (await db.update(serverConfigVersion).set({ isHidden }).where(inArray(serverConfigVersion.id, versionIds)).returning({ id: serverConfigVersion.id })).length;
}
async function getServerConfigVersionsSummary(options) {
	const includeHidden = options?.includeHidden ?? false;
	const baseQuery = db.select({
		id: serverConfigVersion.id,
		label: serverConfigVersion.label,
		dataSetId: serverConfigVersion.dataSetId,
		firstSeenAt: serverConfigVersion.firstSeenAt,
		lastSeenAt: serverConfigVersion.lastSeenAt
	}).from(serverConfigVersion);
	return await (includeHidden ? baseQuery.orderBy(desc(serverConfigVersion.id)) : baseQuery.where(eq(serverConfigVersion.isHidden, false)).orderBy(desc(serverConfigVersion.id)));
}
async function resolveServerConfigVersion(url) {
	const versions = await getServerConfigVersionsSummary();
	if (versions.length === 0) return {
		versions: [],
		selectedVersion: null,
		latestVersion: null,
		isHistoric: false,
		isInitialVersion: false
	};
	const latestVersion = versions[0];
	const initialVersionId = versions[versions.length - 1].id;
	const vParam = url.searchParams.get("v");
	if (vParam !== null && vParam !== "") {
		if (!/^[1-9]\d*$/.test(vParam)) error(404, "Invalid server config version.");
		const matched = versions.find((v) => v.id === Number(vParam));
		if (!matched) error(404, "Server config version not found.");
		return {
			versions,
			selectedVersion: matched,
			latestVersion,
			isHistoric: matched.id !== latestVersion.id,
			isInitialVersion: matched.id === initialVersionId
		};
	}
	return {
		versions,
		selectedVersion: latestVersion,
		latestVersion,
		isHistoric: false,
		isInitialVersion: latestVersion.id === initialVersionId
	};
}
function setServerConfigCacheHeaders(setHeaders, serverConfig) {
	if (serverConfig.isHistoric) setHeaders({ "cache-control": "public, max-age=3600, stale-while-revalidate=86400" });
	else if (serverConfig.selectedVersion) setHeaders({ "cache-control": "public, max-age=60, stale-while-revalidate=300" });
}
async function getServerConfigEntities(entityType, versionId) {
	return await db.select({
		entityKey: serverConfigEntity.entityKey,
		data: serverConfigEntity.data
	}).from(serverConfigEntity).where(and(eq(serverConfigEntity.entityType, entityType), lte(serverConfigEntity.validFromVersion, versionId), or(isNull(serverConfigEntity.validToVersion), gte(serverConfigEntity.validToVersion, versionId)))).orderBy(asc(serverConfigEntity.entityKey));
}
async function getEntityChangesForVersion(entityType, versionId) {
	const oldEntity = alias(serverConfigEntity, "old_entity");
	return await db.select({
		entityKey: serverConfigChange.entityKey,
		changeType: serverConfigChange.changeType,
		oldData: oldEntity.data
	}).from(serverConfigChange).leftJoin(oldEntity, eq(serverConfigChange.oldEntityId, oldEntity.id)).where(and(eq(serverConfigChange.versionId, versionId), eq(serverConfigChange.entityType, entityType))).orderBy(asc(serverConfigChange.entityKey));
}
async function getEntityChangeSummaryForVersion(entityType, versionId) {
	const oldEntity = alias(serverConfigEntity, "old_entity");
	return await db.select({
		entityKey: serverConfigChange.entityKey,
		changeType: serverConfigChange.changeType,
		oldDisplayName: sql`CASE WHEN ${serverConfigChange.changeType} = 'removed' THEN COALESCE(NULLIF(${oldEntity.data}->'NameText'->>'En', ''), NULLIF(${oldEntity.data}->>'Name', '')) ELSE NULL END`
	}).from(serverConfigChange).leftJoin(oldEntity, eq(serverConfigChange.oldEntityId, oldEntity.id)).where(and(eq(serverConfigChange.versionId, versionId), eq(serverConfigChange.entityType, entityType))).orderBy(asc(serverConfigChange.entityKey));
}
async function getEntityChangeTypesForVersion(entityType, versionId) {
	return await db.select({
		entityKey: serverConfigChange.entityKey,
		changeType: serverConfigChange.changeType
	}).from(serverConfigChange).where(and(eq(serverConfigChange.versionId, versionId), eq(serverConfigChange.entityType, entityType))).orderBy(asc(serverConfigChange.entityKey));
}
// src/lib/server/server-config/game-data.ts
async function getFloatConstantsForVersion(versionId) {
	return (await getServerConfigEntities("FloatConstant", versionId)).map((row) => ({
		key: row.data.Key,
		value: Number(row.data.Value)
	}));
}
async function getSystemConfigurationForVersion(versionId) {
	return (await getServerConfigEntities("SystemConfiguration", versionId)).map((row) => ({
		key: row.data.Key,
		value: row.data.Value === null || row.data.Value === void 0 ? "" : String(row.data.Value)
	}));
}
async function getTextForVersion(versionId) {
	return (await getServerConfigEntities("Text", versionId)).map((row) => ({
		id: Number(row.data.Id),
		key: row.data.Key ?? "",
		en: row.data.En ?? ""
	})).sort((a, b) => a.id - b.id);
}
async function getDifficultyLevelsForVersion(versionId) {
	const rows = await getServerConfigEntities("DifficultyLevel", versionId);
	const difficultyLevels = rows.map((row) => ({
		id: Number(row.data.Id),
		name: row.data.Name,
		public: Boolean(row.data.Public),
		levelLowerBound: Number(row.data.LevelLowerBound),
		levelUpperBound: Number(row.data.LevelUpperBound),
		worldScoreModifier: Number(row.data.WorldScoreModifier),
		enemyBudgetScale: Number(row.data.EnemyBudgetScale)
	})).sort((a, b) => a.worldScoreModifier - b.worldScoreModifier);
	const difficultyLevelsModifiers = [];
	for (const row of rows) {
		const levelId = Number(row.data.Id);
		for (const mod of row.data.HumanTeamModifiers ?? []) difficultyLevelsModifiers.push({
			difficultyLevelId: levelId,
			id: Number(mod.Id),
			team: "Human",
			affectsUnits: mod.AffectsUnits,
			effect: mod.Effect,
			strength: Number(mod.Strength)
		});
		for (const mod of row.data.AITeamModifiers ?? []) difficultyLevelsModifiers.push({
			difficultyLevelId: levelId,
			id: Number(mod.Id),
			team: "AI",
			affectsUnits: mod.AffectsUnits,
			effect: mod.Effect,
			strength: Number(mod.Strength)
		});
	}
	difficultyLevelsModifiers.sort((a, b) => {
		const teamCmp = b.team.localeCompare(a.team);
		if (teamCmp !== 0) return teamCmp;
		const unitsCmp = a.affectsUnits.localeCompare(b.affectsUnits);
		if (unitsCmp !== 0) return unitsCmp;
		return a.effect.localeCompare(b.effect);
	});
	return {
		difficultyLevels,
		difficultyLevelsModifiers
	};
}
async function getSkillsForVersion(versionId) {
	const rows = await getServerConfigEntities("SkillConfig", versionId);
	const skillConfig = rows.map((row) => ({
		activationId: Number(row.data.ActivationId),
		name: row.data.Name,
		cooldownTime: Number(row.data.CooldownTime),
		context: row.data.Context,
		range: row.data.Range,
		type: row.data.Type,
		public: Boolean(row.data.Public),
		coopOnly: Boolean(row.data.CoopOnly),
		defaultUnlocked: Boolean(row.data.DefaultUnlocked),
		goldenAssetId: Number(row.data.GoldenAssetId),
		specialAbilityId: row.data.SpecialAbility != null ? Number(row.data.SpecialAbility.Id) : null,
		nameEn: row.data.NameText?.En ?? "",
		descriptionEn: row.data.DescriptionText?.En ?? ""
	})).sort((a, b) => a.activationId - b.activationId);
	const effects = [];
	const specialAbilities = [];
	const specialAbilitiesParams = [];
	for (const row of rows) {
		for (const eff of row.data.Effects ?? []) effects.push({
			activationId: Number(eff.ActivationId),
			unlockLevel: Number(eff.UnlockLevel),
			type: eff.Type,
			duration: Number(eff.Duration),
			strength: Number(eff.Strength),
			scale: Number(eff.Scale)
		});
		const sa = row.data.SpecialAbility;
		if (sa != null) {
			specialAbilities.push({
				id: Number(sa.Id),
				activationId: Number(sa.ActivationId),
				className: sa.ClassName,
				cooldownTime: Number(sa.CooldownTime),
				duration: Number(sa.Duration),
				shipwideDisplay: Boolean(sa.ShipwideDisplay)
			});
			for (const [k, v] of Object.entries(sa.Params ?? {})) specialAbilitiesParams.push({
				specialAbilityId: Number(sa.Id),
				key: k,
				value: v === null || v === void 0 ? "" : String(v)
			});
		}
	}
	effects.sort((a, b) => a.type.localeCompare(b.type));
	return {
		skillConfig,
		effects,
		specialAbilities,
		specialAbilitiesParams
	};
}
async function getItemsByTypeForVersion(versionId, itemType) {
	return (await db.select({ data: serverConfigEntity.data }).from(serverConfigEntity).where(and(eq(serverConfigEntity.entityType, "Item"), lte(serverConfigEntity.validFromVersion, versionId), or(isNull(serverConfigEntity.validToVersion), gte(serverConfigEntity.validToVersion, versionId)), sql`${serverConfigEntity.data}->>'Type' = ${itemType}`))).map((row) => row.data).sort((a, b) => Number(a.Id) - Number(b.Id));
}
async function getItemsByDecorationTypeForVersion(versionId, decorationType) {
	return (await db.select({ data: serverConfigEntity.data }).from(serverConfigEntity).where(and(eq(serverConfigEntity.entityType, "Item"), lte(serverConfigEntity.validFromVersion, versionId), or(isNull(serverConfigEntity.validToVersion), gte(serverConfigEntity.validToVersion, versionId)), sql`${serverConfigEntity.data}->>'DecorationType' = ${decorationType}`))).map((row) => row.data).sort((a, b) => Number(a.Id) - Number(b.Id));
}
async function getSkillConfigsRawForVersion(versionId) {
	return (await getServerConfigEntities("SkillConfig", versionId)).map((row) => row.data).sort((a, b) => Number(a.ActivationId) - Number(b.ActivationId));
}
async function getAvatarClassSettingsForVersion(versionId) {
	return (await getServerConfigEntities("AvatarClassSetting", versionId)).map((row) => row.data);
}
async function getWorldLocationsForVersion(versionId) {
	const rows = await getServerConfigEntities("WorldLocation", versionId);
	return normalizeWorldLocations(rows.map((row) => row.data));
}
async function getLatestWorldLocations() {
	const [latest] = await db.select({ id: serverConfigVersion.id }).from(serverConfigVersion).orderBy(desc(serverConfigVersion.id)).limit(1);
	if (!latest) return null;
	return (await getServerConfigEntities("WorldLocation", latest.id)).map((row) => row.data);
}
async function getLatestWorldItems() {
	const result = /* @__PURE__ */ new Map();
	const [latest] = await db.select({ id: serverConfigVersion.id }).from(serverConfigVersion).orderBy(desc(serverConfigVersion.id)).limit(1);
	if (!latest) return result;
	const rows = await getServerConfigEntities("WorldItem", latest.id);
	for (const row of rows) {
		const id = Number(row.data.Id);
		if (Number.isInteger(id)) result.set(id, row.data);
	}
	return result;
}
var NON_STANDARD_GUN_IDS = /* @__PURE__ */ new Set([
	207,
	227,
	229,
	914,
	1330,
	1358,
	1360,
	1453,
	1658
]);
var GUN_SIZE_SORT_RANK = {
	SMALL: 0,
	MEDIUM: 1
};
function parseFiniteParam(params, key) {
	const raw = params?.[key];
	if (raw === void 0 || raw === null || raw === "") return 0;
	const num = Number(raw);
	return Number.isFinite(num) ? num : 0;
}
function resolveGunProjectiles(params) {
	const rays = Number(params?.iRaysPerShot ?? 0);
	const sim = Number(params?.iSimultaneousProjectiles ?? 0);
	const baby = Number(params?.iBabyShellCount ?? 0);
	if (Number.isFinite(rays) && rays > 1) return {
		projectilesPerShot: rays,
		projectileNote: `${rays} rays/pellets per shot`
	};
	if (Number.isFinite(baby) && baby > 0) {
		const main = Number.isFinite(sim) && sim > 0 ? sim : 1;
		return {
			projectilesPerShot: main + baby,
			projectileNote: `${main} + ${baby} submunitions per shot`
		};
	}
	if (Number.isFinite(sim) && sim > 1) return {
		projectilesPerShot: sim,
		projectileNote: `${sim} projectiles per shot`
	};
	return {
		projectilesPerShot: 1,
		projectileNote: null
	};
}
var DAMAGE_CALCULATOR_CACHE_MAX = 10;
var damageCalculatorVersionCache = /* @__PURE__ */ new Map();
var damageCalculatorInFlight = /* @__PURE__ */ new Map();
async function getDamageCalculatorDataForVersion(versionId, isLatestVersion = false) {
	const cached = damageCalculatorVersionCache.get(versionId);
	if (cached) return cached;
	const existingInFlight = damageCalculatorInFlight.get(versionId);
	if (existingInFlight) return existingInFlight;
	const promise = (async () => {
		const versionCondition = isLatestVersion ? isNull(serverConfigEntity.validToVersion) : and(lte(serverConfigEntity.validFromVersion, versionId), or(isNull(serverConfigEntity.validToVersion), gte(serverConfigEntity.validToVersion, versionId)));
		const t0 = performance.now();
		const [gunRows, skillRows] = await Promise.all([db.select({ data: sql`jsonb_build_object(
						'Id', ${serverConfigEntity.data}->'Id',
						'Name', ${serverConfigEntity.data}->'Name',
						'NameText', ${serverConfigEntity.data}->'NameText',
						'DescriptionText', ${serverConfigEntity.data}->'DescriptionText',
						'Size', ${serverConfigEntity.data}->'Size',
						'GameType', ${serverConfigEntity.data}->'GameType',
						'MaxAmmunition', ${serverConfigEntity.data}->'MaxAmmunition',
						'CooldownTime', ${serverConfigEntity.data}->'CooldownTime',
						'ReloadTime', ${serverConfigEntity.data}->'ReloadTime',
						'Range', ${serverConfigEntity.data}->'Range',
						'DefaultAmmunition', ${serverConfigEntity.data}->'DefaultAmmunition',
						'Params', ${serverConfigEntity.data}->'Params'
					)` }).from(serverConfigEntity).where(and(eq(serverConfigEntity.entityType, "Item"), sql`${serverConfigEntity.data}->>'Type' = 'GUN'`, versionCondition)), db.select({ data: serverConfigEntity.data }).from(serverConfigEntity).where(and(eq(serverConfigEntity.entityType, "SkillConfig"), sql`${serverConfigEntity.data}->>'Type' = 'Gun'`, versionCondition))]);
		const queryMs = Math.round(performance.now() - t0);
		const tTransform = performance.now();
		const guns = gunRows.map((row) => {
			const item = row.data;
			const id = Number(item.Id);
			const name = item.Name ?? `Gun #${id}`;
			const nameEn = item.NameText?.En ?? "";
			const size = item.Size ?? "";
			const directAmountPerProjectile = Number(item.DefaultAmmunition?.DirectHit?.Amount ?? 0);
			const burstAmountPerProjectile = Number(item.DefaultAmmunition?.BurstHit?.Amount ?? 0);
			const { projectilesPerShot, projectileNote } = resolveGunProjectiles(item.Params);
			const isPlayerGun = (size === "SMALL" || size === "MEDIUM") && Boolean(nameEn) && !NON_STANDARD_GUN_IDS.has(id) && (directAmountPerProjectile > 0 || burstAmountPerProjectile > 0);
			return {
				id,
				name,
				nameEn,
				descriptionEn: item.DescriptionText?.En ?? "",
				size,
				gameType: item.GameType ?? "",
				isPlayerGun,
				clipSize: Number(item.MaxAmmunition ?? 0),
				cooldownTime: Number(item.CooldownTime ?? 0),
				reloadTime: Number(item.ReloadTime ?? 0),
				range: Number(item.Range ?? 0),
				projectilesPerShot,
				projectileNote,
				directType: normalizeDamageType(item.DefaultAmmunition?.DirectHit?.Type),
				directAmountPerProjectile,
				burstType: normalizeDamageType(item.DefaultAmmunition?.BurstHit?.Type),
				burstAmountPerProjectile,
				muzzleSpeed: parseFiniteParam(item.Params, "fMuzzleSpeed"),
				armingDelay: parseFiniteParam(item.Params, "fArmingDelay"),
				aoeRadius: parseFiniteParam(item.Params, "fShellBurstSize"),
				chargeUpTime: parseFiniteParam(item.Params, "fChargeUpTime"),
				damageFalloffStart: parseFiniteParam(item.Params, "fDamageFalloffStart"),
				damageFalloff: parseFiniteParam(item.Params, "fDamageFalloff"),
				damageAcceleration: parseFiniteParam(item.Params, "fDamageAcceleration"),
				maxDamageModifier: parseFiniteParam(item.Params, "fMaxDamageModifier")
			};
		}).sort((a, b) => {
			const playerDiff = Number(b.isPlayerGun) - Number(a.isPlayerGun);
			if (playerDiff !== 0) return playerDiff;
			const sizeA = GUN_SIZE_SORT_RANK[a.size] ?? 2;
			const sizeB = GUN_SIZE_SORT_RANK[b.size] ?? 2;
			if (sizeA !== sizeB) return sizeA - sizeB;
			return (a.nameEn || a.name).localeCompare(b.nameEn || b.name);
		});
		const ammoTypes = skillRows.map((row) => row.data).filter((s) => Boolean(s.Public) && !s.Name.startsWith("ai") && !s.Name.startsWith("coop")).map((s) => {
			let modifyDamage = 0;
			let modifyPrimaryDamage = 0;
			let modifySecondaryDamage = 0;
			let modifyAmmoCount = 0;
			let modifyRateOfFire = 0;
			let modifyReloadTime = 0;
			let modifyProjectileSpeed = 0;
			let modifyLifetime = 0;
			let modifyArmingTime = 0;
			let modifyAreaOfEffect = 0;
			const extraEffects = [];
			for (const eff of s.Effects ?? []) {
				if (eff.UnlockLevel !== 0) continue;
				const strength = Number(eff.Strength ?? 0);
				switch (eff.Type) {
					case "ModifyDamage":
						modifyDamage += strength;
						break;
					case "ModifyPrimaryDamage":
						modifyPrimaryDamage += strength;
						break;
					case "ModifySecondaryDamage":
						modifySecondaryDamage += strength;
						break;
					case "ModifyAmmoCount":
						modifyAmmoCount += strength;
						break;
					case "ModifyRateOfFire":
						modifyRateOfFire += strength;
						break;
					case "ModifyReloadTime":
						modifyReloadTime += strength;
						break;
					case "ModifyProjectileSpeed":
						modifyProjectileSpeed += strength;
						break;
					case "ModifyLifetime":
						modifyLifetime += strength;
						break;
					case "ModifyArmingTime":
						modifyArmingTime += strength;
						break;
					case "ModifyAreaOfEffect":
						modifyAreaOfEffect += strength;
						break;
					default: extraEffects.push({
						type: eff.Type,
						strength
					});
				}
			}
			return {
				activationId: Number(s.ActivationId),
				name: s.Name,
				nameEn: s.NameText?.En ?? "",
				descriptionEn: s.DescriptionText?.En ?? "",
				modifyDamage,
				modifyPrimaryDamage,
				modifySecondaryDamage,
				modifyAmmoCount,
				modifyRateOfFire,
				modifyReloadTime,
				modifyProjectileSpeed,
				modifyLifetime,
				modifyArmingTime,
				modifyAreaOfEffect,
				extraEffects
			};
		}).sort((a, b) => (a.nameEn || a.name).localeCompare(b.nameEn || b.name));
		const transformMs = Math.round(performance.now() - tTransform);
		console.log(`[getDamageCalculatorDataForVersion v${versionId}] query=${queryMs}ms (guns=${gunRows.length}, skills=${skillRows.length}), transform=${transformMs}ms`);
		const result = {
			guns,
			ammoTypes
		};
		if (damageCalculatorVersionCache.size >= DAMAGE_CALCULATOR_CACHE_MAX) {
			const oldestKey = damageCalculatorVersionCache.keys().next().value;
			if (oldestKey !== void 0) damageCalculatorVersionCache.delete(oldestKey);
		}
		damageCalculatorVersionCache.set(versionId, result);
		return result;
	})().finally(() => {
		damageCalculatorInFlight.delete(versionId);
	});
	damageCalculatorInFlight.set(versionId, promise);
	return promise;
}
export { serverConfigChange as A, clan as C, factionLeader as D, customkitPlayerLoadout as E, territoryConflictModifier as F, territoryConflictModifierPair as I, territoryState as L, serverConfigVersion as M, shipBuildLink as N, player as O, territoryConflict as P, updateServerConfigVersionMetadata as S, customkitModel as T, getServerConfigVersionsSummary as _, getItemsByDecorationTypeForVersion as a, setServerConfigCacheHeaders as b, getLatestWorldLocations as c, getSystemConfigurationForVersion as d, getTextForVersion as f, getEntityChangesForVersion as g, getEntityChangeTypesForVersion as h, getFloatConstantsForVersion as i, serverConfigEntity as j, schema as k, getSkillConfigsRawForVersion as l, getEntityChangeSummaryForVersion as m, getDamageCalculatorDataForVersion as n, getItemsByTypeForVersion as o, getWorldLocationsForVersion as p, getDifficultyLevelsForVersion as r, getLatestWorldItems as s, getAvatarClassSettingsForVersion as t, getSkillsForVersion as u, listServerConfigVersions as v, customkitBannedSteam as w, setServerConfigVersionsHidden as x, resolveServerConfigVersion as y };

//# sourceMappingURL=game-data.js.map