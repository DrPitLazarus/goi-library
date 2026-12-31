CREATE TABLE "customkit_banned_steam" (
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"steam_id" varchar(32) PRIMARY KEY NOT NULL,
	"reason" varchar(255)
);
--> statement-breakpoint
CREATE TABLE "customkit_model" (
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"model_id" varchar(64) PRIMARY KEY NOT NULL,
	"sha256" varchar(64) NOT NULL,
	"display_name" varchar(128) NOT NULL,
	"format" varchar(24) NOT NULL,
	"file_size" integer NOT NULL,
	"storage_key" varchar(255) NOT NULL,
	"uploader_id" integer NOT NULL,
	"uploader_steam_id" varchar(32),
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"is_public" boolean DEFAULT false NOT NULL,
	"is_banned" boolean DEFAULT false NOT NULL,
	"last_accessed_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "customkit_model_sha256_unique" UNIQUE("sha256")
);
--> statement-breakpoint
CREATE TABLE "customkit_player_loadout" (
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"user_id" integer PRIMARY KEY NOT NULL,
	"steam_id" varchar(32),
	"model_id" varchar(64),
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL
);
--> statement-breakpoint
CREATE INDEX "customkit_model_public_idx" ON "customkit_model" USING btree ("is_public","is_banned");--> statement-breakpoint
CREATE INDEX "customkit_model_last_accessed_idx" ON "customkit_model" USING btree ("last_accessed_at");