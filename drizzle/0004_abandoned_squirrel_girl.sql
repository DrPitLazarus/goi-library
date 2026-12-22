CREATE TABLE "ship_build_link" (
	"code" varchar(12) PRIMARY KEY NOT NULL,
	"content_hash" varchar(64) NOT NULL,
	"encoded" text NOT NULL,
	"version_id" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ship_build_link_content_hash_unique" UNIQUE("content_hash")
);
