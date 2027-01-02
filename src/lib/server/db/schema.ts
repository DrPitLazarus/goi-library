import { type SQL, sql } from 'drizzle-orm';
import {
	integer,
	serial,
	text,
	pgTable,
	jsonb,
	timestamp,
	doublePrecision,
	varchar,
	index,
	boolean,
	real,
	primaryKey,
	foreignKey,
} from 'drizzle-orm/pg-core';
import type { WorldEventResourceProgressGroup } from '#lib/world-event-resources.ts';
import type { WorldEventItemLog } from '#lib/world-event-timing.ts';

export const timestampColumns = {
	createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
	updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
};

/**
 * @deprecated Legacy unversioned cached_repository* tables. Retained temporarily
 * to keep migrations non-destructive while server_config_* serves all config data.
 */
export const cachedRepository = pgTable(
	'cached_repository',
	{
		createdAt: timestampColumns.createdAt,
		id: serial().primaryKey(),
		json: jsonb().default({}),
		submitterId: integer().notNull(),
	},
	(table) => [index('created_at_index').on(table.createdAt)],
);

export const cachedRepositoryFloatConstant = pgTable('cached_repository_float_constant', {
	createdAt: timestampColumns.createdAt,
	key: varchar('key', { length: 255 }).primaryKey(),
	value: doublePrecision('value').notNull(),
});

export const cachedRepositorySystemConfiguration = pgTable(
	'cached_repository_system_configuration',
	{
		createdAt: timestampColumns.createdAt,
		key: varchar('key', { length: 255 }).primaryKey(),
		value: text('value').notNull(),
	},
);

// Not very much in here, but noticed NameText, DescriptionText, TitleText, Description,
// FullDescriptionText have the same 3 fields. Reminder: Going to dump those entries in here.
export const cachedRepositoryText = pgTable('cached_repository_text', {
	createdAt: timestampColumns.createdAt,
	id: integer('id').primaryKey(),
	key: varchar('key', { length: 255 }).notNull(),
	en: text('en').notNull(),
});

export const cachedRepositorySkillConfig = pgTable(
	'cached_repository_skill_config',
	{
		createdAt: timestampColumns.createdAt,
		activationId: integer('activation_id').primaryKey(),
		name: varchar('name', { length: 255 }).notNull(),
		nameTextId: integer('name_text_id').notNull(),
		cooldownTime: doublePrecision('cooldown_time').notNull(),
		context: varchar('context', { length: 255 }).notNull(),
		range: varchar('range', { length: 255 }).notNull(),
		type: varchar('type', { length: 255 }).notNull(),
		descriptionTextId: integer('description_text_id').notNull(),
		public: boolean('public').notNull(),
		coopOnly: boolean('coop_only').notNull(),
		defaultUnlocked: boolean('default_unlocked').notNull(),
		goldenAssetId: integer('golden_asset_id').notNull(),
		specialAbilityId: integer('special_ability_id'),
	},
	// , (table => {
	//   return {
	//     nameTextFk: foreignKey({
	//       name: "skill_config_name_text_fk",
	//       columns: [table.nameText],
	//       foreignColumns: [cachedRepositoryText.id]
	//     }),
	//     descriptionTextFk: foreignKey({
	//       name: "skill_config_description_text_fk",
	//       columns: [table.descriptionText],
	//       foreignColumns: [cachedRepositoryText.id]
	//     }),
	//     specialAbilityFk: foreignKey({
	//       name: "skill_config_special_ability_fk",
	//       columns: [table.specialAbility],
	//       foreignColumns: [cachedRepositorySpecialAbility.id]
	//     }),
	//   }
	// })
);
export type SkillConfig = typeof cachedRepositorySkillConfig.$inferSelect;

// Made Effects its own table. Created because of skillConfig table.
export const cachedRepositorySkillEffect = pgTable(
	'cached_repository_skill_effect',
	{
		createdAt: timestampColumns.createdAt,
		id: integer('id').primaryKey(),
		activationId: integer('activation_id').notNull(),
		unlockLevel: integer('unlock_level').notNull(),
		type: varchar('type', { length: 255 }).notNull(),
		duration: doublePrecision('duration').notNull(),
		strength: doublePrecision('strength').notNull(),
		scale: doublePrecision('scale').notNull(),
	},
	// , table => {
	//   return {
	//     activationIdFk: foreignKey({
	//       name: "skill_effect_activation_id_fk",
	//       columns: [table.activationId],
	//       foreignColumns: [cachedRepositorySkillConfig.activationId]
	//     }),
	//   }
	// }
);

export const cachedRepositorySkillEffectDescriptor = pgTable(
	'cached_repository_skill_effect_descriptor',
	{
		createdAt: timestampColumns.createdAt,
		id: integer('id').primaryKey(),
		type: varchar('type', { length: 255 }).notNull(),
		context: text('context').notNull(),
		mixedFormatString: text('mixed_format_string').notNull(),
		durationFormatString: text('duration_format_string').notNull(),
		strengthFormatString: text('strength_format_string').notNull(),
	},
);

export const cachedRepositorySpecialAbility = pgTable(
	'cached_repository_special_ability',
	{
		createdAt: timestampColumns.createdAt,
		id: integer('id').primaryKey(),
		activationId: integer('activation_id').notNull(),
		className: varchar('class_name', { length: 255 }).notNull(),
		cooldownTime: integer('cooldown_time').notNull(),
		duration: integer('duration').notNull(),
		shipwideDisplay: boolean('shipwide_display').notNull(),
	},
	// , table => {
	// return {
	//   activationIdFk: foreignKey({
	//     name: "special_ability_activation_id_fk",
	//     columns: [table.activationId],
	//     foreignColumns: [cachedRepositorySkillConfig.activationId]
	//   }),
	// }
	// }
);

// Reminder: Convert the object to an array!
export const cachedRepositorySpecialAbilityParam = pgTable(
	'cached_repository_special_ability_param',
	{
		createdAt: timestampColumns.createdAt,
		id: serial('id').primaryKey(),
		specialAbilityId: integer('special_ability_id').notNull(),
		key: varchar('key', { length: 255 }).notNull(),
		value: varchar('value', { length: 255 }).notNull(),
	},
	// , table => {
	//   return {
	//     specialAbilityIdFk: foreignKey({
	//       name: "special_ability_param_special_ability_id_fk",
	//       columns: [table.specialAbilityId],
	//       foreignColumns: [cachedRepositorySpecialAbility.id]
	//     }),
	//   }
	// }
);

export const cachedRepositoryItem = pgTable('cached_repository_item', {
	createdAt: timestampColumns.createdAt,
	id: integer('id').primaryKey(),
});

export const cachedRepositoryDifficultyLevel = pgTable('cached_repository_difficulty_level', {
	createdAt: timestampColumns.createdAt,
	id: integer('id').primaryKey(),
	name: varchar('name', { length: 255 }).notNull(),
	public: boolean('public').notNull(),
	levelLowerBound: integer('level_lower_bound').notNull(),
	levelUpperBound: integer('level_upper_bound').notNull(),
	worldScoreModifier: doublePrecision('world_score_modifier').notNull(),
	enemyBudgetScale: doublePrecision('enemy_budge_scale').notNull(),
});

export const cachedRepositoryDifficultyLevelModifier = pgTable(
	'cached_repository_difficulty_level_modifier',
	{
		createdAt: timestampColumns.createdAt,
		difficultyLevelId: integer('difficulty_level_id').notNull(),
		id: integer('id').primaryKey(),
		team: varchar('team', { length: 25 }).notNull(),
		affectsUnits: varchar('affects_units', { length: 255 }).notNull(),
		effect: varchar('effect', { length: 255 }).notNull(),
		strength: doublePrecision('strength').notNull(),
	},
);

export const clan = pgTable(
	'clan',
	{
		...timestampColumns,
		id: integer('id').primaryKey(),
		name: varchar('name', { length: 100 }).notNull(),
		tag: varchar('tag', { length: 4 }).notNull(),
		quote: text('quote'),
		message1: text('message1'),
		message2: text('message2'),
		message3: text('message3'),
		xp: integer('xp').notNull(),
		commendations: integer('commendations').notNull(),
		memberCount: integer('member_count').notNull(),
		submitterId: integer(),
	},
	(table) => [
		index('clan_commendations_idx').on(table.commendations.desc(), table.id.asc()),
		index('clan_member_count_idx').on(table.memberCount.desc(), table.id.asc()),
	],
);

export const player = pgTable(
	'player',
	{
		...timestampColumns,
		id: integer('id').primaryKey(),
		name: varchar('name', { length: 32 }).notNull(),
		lastOnline: timestamp('last_online', { withTimezone: true }).notNull(),
		lastKnownClass: integer('last_known_class').notNull(),
		clanRole: integer('clan_role').notNull(),
		profilePicture: integer('profile_picture').notNull(),
		clanId: integer('clan_id').notNull(),
		titleId: integer('title_id').notNull(),
		title: varchar('title', { length: 32 }).notNull(),
		description: varchar('description', { length: 64 }),
		joinDate: timestamp('join_date', { withTimezone: true }).notNull(),
		skirmishMatches: integer('skirmish_matches').notNull(),
		allianceMatches: integer('alliance_matches').notNull(),
		matchCompletionRate: real('match_completion_rate').notNull(),
		factionId: integer('faction_id').notNull(),
		ranks: jsonb('ranks').notNull(),
		ranksTotal: integer('ranks_total')
			.generatedAlwaysAs(
				(): SQL =>
					sql`COALESCE((${player.ranks}->>'Pilot')::int, 0) + COALESCE((${player.ranks}->>'Gunner')::int, 0) + COALESCE((${player.ranks}->>'Engineer')::int, 0)`,
			)
			.notNull(),
		playedTime: jsonb('played_time').notNull(),
		playedTimeTotal: integer('played_time_total')
			.generatedAlwaysAs(
				(): SQL =>
					sql`COALESCE((${player.playedTime}->>'Pilot')::int, 0) + COALESCE((${player.playedTime}->>'Gunner')::int, 0) + COALESCE((${player.playedTime}->>'Engineer')::int, 0)`,
			)
			.notNull(),
		badges: jsonb('badges').notNull(),
		achievements: jsonb('achievements').notNull(),
		appearance: jsonb('appearance').notNull(),
		submitterId: integer(),
	},
	(table) => [
		index('nameIndex').on(table.name),
		index('clanIndex').on(table.clanId),
		index('player_played_time_total_idx').on(table.playedTimeTotal.desc(), table.id.asc()),
		index('player_ranks_total_idx').on(table.ranksTotal.desc(), table.id.asc()),
		index('player_last_online_idx').on(table.lastOnline.desc(), table.id.asc()),
	],
);

export const factionLeader = pgTable(
	'faction_leader',
	{
		...timestampColumns,
		id: serial('id').primaryKey(),
		submissionId: integer('submission_id').notNull(),
		factionId: integer('faction_id').notNull(),
		rank: integer('rank').notNull(),
		userId: integer('user_id').notNull(),
		userName: varchar('user_name', { length: 32 }).notNull(),
		efforts: integer('efforts').notNull(),
		submitterId: integer(),
	},
	(table) => [
		index('fl_submission_faction_rank_idx').on(
			table.submissionId.desc(),
			table.factionId.asc(),
			table.rank.asc(),
		),
		index('fl_user_created_idx').on(table.userId.asc(), table.createdAt.desc()),
	],
);

export const territoryState = pgTable(
	'territory_state',
	{
		...timestampColumns,
		id: serial().primaryKey(),
		submissionId: integer().notNull(),
		territoryId: integer().notNull(),
		factionId: integer().notNull(),
		allianceId: integer().notNull(),
		submitterId: integer(),
	},
	(table) => [
		index('ts_submission_idx').on(table.submissionId.desc()),
		index('ts_created_at_idx').on(table.createdAt.asc()),
	],
);

export const territoryConflict = pgTable(
	'territory_conflict',
	{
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
		submitterId: integer(),
	},
	(table) => [index('tc_submission_idx').on(table.submissionId.desc())],
);

export const territoryConflictModifier = pgTable('territory_conflict_modifier', {
	...timestampColumns,
	id: serial().primaryKey(),
	modifier: varchar({ length: 64 }).notNull(),
	amount: real().notNull(),
	additionalInfo: varchar({ length: 64 }),
	submitterId: integer(),
});

export const territoryConflictModifierPair = pgTable(
	'territory_conflict_modifier_pair',
	{
		conflictId: integer().notNull(),
		modifierId: integer().notNull(),
	},
	(table) => [
		primaryKey({ columns: [table.conflictId, table.modifierId] }),
		foreignKey({
			columns: [table.conflictId],
			foreignColumns: [territoryConflict.id],
			name: 'conflict_id_fk',
		}),
		foreignKey({
			columns: [table.modifierId],
			foreignColumns: [territoryConflictModifier.id],
			name: 'conflict_modifier_id_fk',
		}),
	],
);

export const territoryConflictLog = pgTable(
	'territory_conflict_log',
	{
		...timestampColumns,
		submissionId: integer().notNull(),
		factionId: integer().notNull(),
		targetFactionId: integer().notNull(),
		territoryId: integer().notNull(),
		type: varchar({ length: 32 }).notNull(),
		time: timestamp({ withTimezone: true }).notNull(),
		submitterId: integer().notNull(),
	},
	(table) => [
		primaryKey({
			columns: [table.factionId, table.targetFactionId, table.territoryId, table.type, table.time],
			name: 'territory_conflict_log_pkey',
		}),
		index('tcl_time_type_idx').on(table.time.desc(), table.type.asc()),
	],
);

export const worldEvent = pgTable(
	'world_event',
	{
		...timestampColumns,
		id: integer().primaryKey().notNull(),
		name: varchar({ length: 255 }).notNull(),
		type: varchar({ length: 128 }).notNull(),
		rawObjectives: jsonb().$type<any[]>().notNull(),
		objectives: text().notNull(),
		description: text(),
		imageId: integer().notNull(),
		startTime: timestamp({ withTimezone: true }).notNull(),
		endTime: timestamp({ withTimezone: true }).notNull(),
		originalStartTime: timestamp({ withTimezone: true }),
		originalEndTime: timestamp({ withTimezone: true }),
		completeTime: timestamp({ withTimezone: true }),
		completedFactions: jsonb().$type<number[]>().default([]).notNull(),
		progress: jsonb().$type<any[]>().default([]).notNull(),
		resourceProgress: jsonb().$type<WorldEventResourceProgressGroup[]>().default([]).notNull(),
		progressHistory: jsonb()
			.$type<
				Array<{
					date: string;
					submitterId: number;
					progress: any[];
					resourceProgress?: WorldEventResourceProgressGroup[];
				}>
			>()
			.default([])
			.notNull(),
		rewards: jsonb().$type<any[]>().default([]),
		rewardBuff: varchar({ length: 128 }).notNull(),
		rewardBuffAmount: real().notNull(),
		rewardBuffHours: real().notNull(),
		rewardModifier: integer().default(0).notNull(),
		rewardMultiplier: real().notNull(),
		durationModifier: real().notNull(),
		originalDurationSeconds: integer().notNull(),
		logs: jsonb().$type<WorldEventItemLog[]>().default([]).notNull(),
		eventType: varchar({ length: 64 }).notNull(),
		allianceId: integer().notNull(),
		submitterId: integer(),
	},
	(table) => [
		index('we_complete_start_idx').on(
			sql`${table.completeTime} DESC NULLS FIRST`,
			table.startTime.desc(),
		),
	],
);

export const serverConfigVersion = pgTable(
	'server_config_version',
	{
		id: serial().primaryKey(),
		contentHash: varchar({ length: 64 }).notNull(),
		rawHashes: jsonb().$type<string[]>().default([]).notNull(),
		dataSetId: varchar({ length: 128 }),
		label: text(),
		isHidden: boolean().default(false).notNull(),
		firstSeenAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
		lastSeenAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
		submitterId: integer(),
		entityCounts: jsonb().$type<Record<string, number>>().default({}).notNull(),
		changeSummary: jsonb()
			.$type<Record<string, { added: number; modified: number; removed: number }>>()
			.default({})
			.notNull(),
	},
	(table) => [index('scv_content_hash_idx').on(table.contentHash)],
);

export const serverConfigEntity = pgTable(
	'server_config_entity',
	{
		id: serial().primaryKey(),
		entityType: varchar({ length: 64 }).notNull(),
		entityKey: varchar({ length: 255 }).notNull(),
		data: jsonb().notNull(),
		dataHash: varchar({ length: 64 }).notNull(),
		validFromVersion: integer()
			.notNull()
			.references(() => serverConfigVersion.id),
		validToVersion: integer().references(() => serverConfigVersion.id),
	},
	(table) => [
		index('sce_type_versions_idx').on(
			table.entityType,
			table.validFromVersion,
			table.validToVersion,
		),
		index('sce_type_key_from_idx').on(table.entityType, table.entityKey, table.validFromVersion),
		index('sce_active_type_key_idx')
			.on(table.entityType, table.entityKey)
			.where(sql`valid_to_version IS NULL`),
		index('sce_type_data_type_idx').on(table.entityType, sql`(${table.data}->>'Type')`),
		index('sce_type_decoration_type_idx').on(
			table.entityType,
			sql`(${table.data}->>'DecorationType')`,
		),
	],
);

export const serverConfigChange = pgTable(
	'server_config_change',
	{
		id: serial().primaryKey(),
		versionId: integer()
			.notNull()
			.references(() => serverConfigVersion.id),
		entityType: varchar({ length: 64 }).notNull(),
		entityKey: varchar({ length: 255 }).notNull(),
		changeType: varchar({ length: 16 }).notNull(),
		oldEntityId: integer().references(() => serverConfigEntity.id),
		newEntityId: integer().references(() => serverConfigEntity.id),
	},
	(table) => [index('scc_version_type_idx').on(table.versionId, table.entityType)],
);

export const shipBuildLink = pgTable('ship_build_link', {
	code: varchar('code', { length: 12 }).primaryKey(),
	contentHash: varchar('content_hash', { length: 64 }).notNull().unique(),
	encoded: text('encoded').notNull(),
	versionId: integer('version_id'),
	createdAt: timestampColumns.createdAt,
});

export const customkitModel = pgTable(
	'customkit_model',
	{
		...timestampColumns,
		modelId: varchar('model_id', { length: 64 }).primaryKey(),
		sha256: varchar('sha256', { length: 64 }).notNull().unique(),
		displayName: varchar('display_name', { length: 128 }).notNull(),
		format: varchar('format', { length: 24 }).notNull(),
		fileSize: integer('file_size').notNull(),
		storageKey: varchar('storage_key', { length: 255 }).notNull(),
		uploaderId: integer('uploader_id').notNull(),
		uploaderSteamId: varchar('uploader_steam_id', { length: 32 }),
		metadata: jsonb('metadata').$type<Record<string, unknown>>().default({}).notNull(),
		isPublic: boolean('is_public').notNull().default(false),
		isBanned: boolean('is_banned').notNull().default(false),
		lastAccessedAt: timestamp('last_accessed_at', { withTimezone: true }).notNull().defaultNow(),
	},
	(table) => [
		index('customkit_model_public_idx').on(table.isPublic, table.isBanned),
		index('customkit_model_last_accessed_idx').on(table.lastAccessedAt),
	],
);

export const customkitPlayerLoadout = pgTable('customkit_player_loadout', {
	...timestampColumns,
	userId: integer('user_id').primaryKey(),
	steamId: varchar('steam_id', { length: 32 }),
	authTokenHash: varchar('auth_token_hash', { length: 64 }),
	modelId: varchar('model_id', { length: 64 }),
	metadata: jsonb('metadata').$type<Record<string, unknown>>().default({}).notNull(),
});

export const customkitBannedSteam = pgTable('customkit_banned_steam', {
	createdAt: timestampColumns.createdAt,
	steamId: varchar('steam_id', { length: 32 }).primaryKey(),
	reason: varchar('reason', { length: 255 }),
});

export const schema = {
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
	customkitBannedSteam,
};
