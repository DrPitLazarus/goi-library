CREATE TABLE "cached_repository" (
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"id" serial PRIMARY KEY NOT NULL,
	"json" jsonb DEFAULT '{}'::jsonb,
	"submitter_id" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cached_repository_difficulty_level" (
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"id" integer PRIMARY KEY NOT NULL,
	"name" varchar(255) NOT NULL,
	"public" boolean NOT NULL,
	"level_lower_bound" integer NOT NULL,
	"level_upper_bound" integer NOT NULL,
	"world_score_modifier" double precision NOT NULL,
	"enemy_budge_scale" double precision NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cached_repository_difficulty_level_modifier" (
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"difficulty_level_id" integer NOT NULL,
	"id" integer PRIMARY KEY NOT NULL,
	"team" varchar(25) NOT NULL,
	"affects_units" varchar(255) NOT NULL,
	"effect" varchar(255) NOT NULL,
	"strength" double precision NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cached_repository_float_constant" (
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"key" varchar(255) PRIMARY KEY NOT NULL,
	"value" double precision NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cached_repository_item" (
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"id" integer PRIMARY KEY NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cached_repository_skill_config" (
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"activation_id" integer PRIMARY KEY NOT NULL,
	"name" varchar(255) NOT NULL,
	"name_text_id" integer NOT NULL,
	"cooldown_time" double precision NOT NULL,
	"context" varchar(255) NOT NULL,
	"range" varchar(255) NOT NULL,
	"type" varchar(255) NOT NULL,
	"description_text_id" integer NOT NULL,
	"public" boolean NOT NULL,
	"coop_only" boolean NOT NULL,
	"default_unlocked" boolean NOT NULL,
	"golden_asset_id" integer NOT NULL,
	"special_ability_id" integer
);
--> statement-breakpoint
CREATE TABLE "cached_repository_skill_effect" (
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"id" integer PRIMARY KEY NOT NULL,
	"activation_id" integer NOT NULL,
	"unlock_level" integer NOT NULL,
	"type" varchar(255) NOT NULL,
	"duration" double precision NOT NULL,
	"strength" double precision NOT NULL,
	"scale" double precision NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cached_repository_skill_effect_descriptor" (
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"id" integer PRIMARY KEY NOT NULL,
	"type" varchar(255) NOT NULL,
	"context" text NOT NULL,
	"mixed_format_string" text NOT NULL,
	"duration_format_string" text NOT NULL,
	"strength_format_string" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cached_repository_special_ability" (
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"id" integer PRIMARY KEY NOT NULL,
	"activation_id" integer NOT NULL,
	"class_name" varchar(255) NOT NULL,
	"cooldown_time" integer NOT NULL,
	"duration" integer NOT NULL,
	"shipwide_display" boolean NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cached_repository_special_ability_param" (
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"id" serial PRIMARY KEY NOT NULL,
	"special_ability_id" integer NOT NULL,
	"key" varchar(255) NOT NULL,
	"value" varchar(255) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cached_repository_system_configuration" (
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"key" varchar(255) PRIMARY KEY NOT NULL,
	"value" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cached_repository_text" (
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"id" integer PRIMARY KEY NOT NULL,
	"key" varchar(255) NOT NULL,
	"en" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "clan" (
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"id" integer PRIMARY KEY NOT NULL,
	"name" varchar(100) NOT NULL,
	"tag" varchar(4) NOT NULL,
	"quote" text,
	"message1" text,
	"message2" text,
	"message3" text,
	"xp" integer NOT NULL,
	"commendations" integer NOT NULL,
	"member_count" integer NOT NULL,
	"submitter_id" integer
);
--> statement-breakpoint
CREATE TABLE "faction_leader" (
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"id" serial PRIMARY KEY NOT NULL,
	"submission_id" integer NOT NULL,
	"faction_id" integer NOT NULL,
	"rank" integer NOT NULL,
	"user_id" integer NOT NULL,
	"user_name" varchar(32) NOT NULL,
	"efforts" integer NOT NULL,
	"submitter_id" integer
);
--> statement-breakpoint
CREATE TABLE "player" (
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"id" integer PRIMARY KEY NOT NULL,
	"name" varchar(32) NOT NULL,
	"last_online" timestamp with time zone NOT NULL,
	"last_known_class" integer NOT NULL,
	"clan_role" integer NOT NULL,
	"profile_picture" integer NOT NULL,
	"clan_id" integer NOT NULL,
	"title_id" integer NOT NULL,
	"title" varchar(32) NOT NULL,
	"description" varchar(64),
	"join_date" timestamp with time zone NOT NULL,
	"skirmish_matches" integer NOT NULL,
	"alliance_matches" integer NOT NULL,
	"match_completion_rate" real NOT NULL,
	"faction_id" integer NOT NULL,
	"ranks" jsonb NOT NULL,
	"ranks_total" integer GENERATED ALWAYS AS (COALESCE(("player"."ranks"->>'Pilot')::int, 0) + COALESCE(("player"."ranks"->>'Gunner')::int, 0) + COALESCE(("player"."ranks"->>'Engineer')::int, 0)) STORED NOT NULL,
	"played_time" jsonb NOT NULL,
	"played_time_total" integer GENERATED ALWAYS AS (COALESCE(("player"."played_time"->>'Pilot')::int, 0) + COALESCE(("player"."played_time"->>'Gunner')::int, 0) + COALESCE(("player"."played_time"->>'Engineer')::int, 0)) STORED NOT NULL,
	"badges" jsonb NOT NULL,
	"achievements" jsonb NOT NULL,
	"appearance" jsonb NOT NULL,
	"submitter_id" integer
);
--> statement-breakpoint
CREATE TABLE "territory_conflict" (
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"id" serial PRIMARY KEY NOT NULL,
	"submission_id" integer NOT NULL,
	"territory_id" integer NOT NULL,
	"faction_id" integer NOT NULL,
	"is_defender" boolean NOT NULL,
	"efforts" integer NOT NULL,
	"goal" integer NOT NULL,
	"additional_goal" integer NOT NULL,
	"wall" integer NOT NULL,
	"leaders_deployed_count" integer NOT NULL,
	"submitter_id" integer
);
--> statement-breakpoint
CREATE TABLE "territory_conflict_log" (
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"submission_id" integer NOT NULL,
	"faction_id" integer NOT NULL,
	"target_faction_id" integer NOT NULL,
	"territory_id" integer NOT NULL,
	"type" varchar(32) NOT NULL,
	"time" timestamp with time zone NOT NULL,
	"submitter_id" integer NOT NULL,
	CONSTRAINT "territory_conflict_log_pkey" PRIMARY KEY("faction_id","target_faction_id","territory_id","type","time")
);
--> statement-breakpoint
CREATE TABLE "territory_conflict_modifier" (
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"id" serial PRIMARY KEY NOT NULL,
	"modifier" varchar(64) NOT NULL,
	"amount" real NOT NULL,
	"additional_info" varchar(64),
	"submitter_id" integer
);
--> statement-breakpoint
CREATE TABLE "territory_conflict_modifier_pair" (
	"conflict_id" integer NOT NULL,
	"modifier_id" integer NOT NULL,
	CONSTRAINT "territory_conflict_modifier_pair_conflict_id_modifier_id_pk" PRIMARY KEY("conflict_id","modifier_id")
);
--> statement-breakpoint
CREATE TABLE "territory_state" (
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"id" serial PRIMARY KEY NOT NULL,
	"submission_id" integer NOT NULL,
	"territory_id" integer NOT NULL,
	"faction_id" integer NOT NULL,
	"alliance_id" integer NOT NULL,
	"submitter_id" integer
);
--> statement-breakpoint
CREATE TABLE "world_event" (
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"id" integer PRIMARY KEY NOT NULL,
	"name" varchar(255) NOT NULL,
	"type" varchar(128) NOT NULL,
	"raw_objectives" jsonb NOT NULL,
	"objectives" text NOT NULL,
	"description" text,
	"image_id" integer NOT NULL,
	"start_time" timestamp with time zone NOT NULL,
	"end_time" timestamp with time zone NOT NULL,
	"complete_time" timestamp with time zone,
	"completed_factions" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"progress" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"progress_history" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"rewards" jsonb DEFAULT '[]'::jsonb,
	"reward_buff" varchar(128) NOT NULL,
	"reward_buff_amount" real NOT NULL,
	"reward_buff_hours" real NOT NULL,
	"reward_multiplier" real NOT NULL,
	"duration_modifier" real NOT NULL,
	"original_duration_seconds" integer NOT NULL,
	"event_type" varchar(64) NOT NULL,
	"alliance_id" integer NOT NULL,
	"submitter_id" integer
);
--> statement-breakpoint
ALTER TABLE "territory_conflict_modifier_pair" ADD CONSTRAINT "conflict_id_fk" FOREIGN KEY ("conflict_id") REFERENCES "public"."territory_conflict"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "territory_conflict_modifier_pair" ADD CONSTRAINT "conflict_modifier_id_fk" FOREIGN KEY ("modifier_id") REFERENCES "public"."territory_conflict_modifier"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "created_at_index" ON "cached_repository" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "nameIndex" ON "player" USING btree ("name");--> statement-breakpoint
CREATE INDEX "clanIndex" ON "player" USING btree ("clan_id");