CREATE TABLE "server_config_change" (
	"id" serial PRIMARY KEY NOT NULL,
	"version_id" integer NOT NULL,
	"entity_type" varchar(64) NOT NULL,
	"entity_key" varchar(255) NOT NULL,
	"change_type" varchar(16) NOT NULL,
	"old_entity_id" integer,
	"new_entity_id" integer
);
--> statement-breakpoint
CREATE TABLE "server_config_entity" (
	"id" serial PRIMARY KEY NOT NULL,
	"entity_type" varchar(64) NOT NULL,
	"entity_key" varchar(255) NOT NULL,
	"data" jsonb NOT NULL,
	"data_hash" varchar(64) NOT NULL,
	"valid_from_version" integer NOT NULL,
	"valid_to_version" integer
);
--> statement-breakpoint
CREATE TABLE "server_config_version" (
	"id" serial PRIMARY KEY NOT NULL,
	"content_hash" varchar(64) NOT NULL,
	"raw_hashes" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"data_set_id" varchar(128),
	"label" text,
	"first_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	"submitter_id" integer,
	"entity_counts" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"change_summary" jsonb DEFAULT '{}'::jsonb NOT NULL
);
--> statement-breakpoint
ALTER TABLE "server_config_change" ADD CONSTRAINT "server_config_change_version_id_server_config_version_id_fk" FOREIGN KEY ("version_id") REFERENCES "public"."server_config_version"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "server_config_change" ADD CONSTRAINT "server_config_change_old_entity_id_server_config_entity_id_fk" FOREIGN KEY ("old_entity_id") REFERENCES "public"."server_config_entity"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "server_config_change" ADD CONSTRAINT "server_config_change_new_entity_id_server_config_entity_id_fk" FOREIGN KEY ("new_entity_id") REFERENCES "public"."server_config_entity"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "server_config_entity" ADD CONSTRAINT "server_config_entity_valid_from_version_server_config_version_id_fk" FOREIGN KEY ("valid_from_version") REFERENCES "public"."server_config_version"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "server_config_entity" ADD CONSTRAINT "server_config_entity_valid_to_version_server_config_version_id_fk" FOREIGN KEY ("valid_to_version") REFERENCES "public"."server_config_version"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "scc_version_type_idx" ON "server_config_change" USING btree ("version_id","entity_type");--> statement-breakpoint
CREATE INDEX "sce_type_versions_idx" ON "server_config_entity" USING btree ("entity_type","valid_from_version","valid_to_version");--> statement-breakpoint
CREATE INDEX "sce_type_key_from_idx" ON "server_config_entity" USING btree ("entity_type","entity_key","valid_from_version");--> statement-breakpoint
CREATE INDEX "sce_active_type_key_idx" ON "server_config_entity" USING btree ("entity_type","entity_key") WHERE valid_to_version IS NULL;--> statement-breakpoint
CREATE INDEX "scv_content_hash_idx" ON "server_config_version" USING btree ("content_hash");