ALTER TABLE "world_event" ADD COLUMN "original_start_time" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "world_event" ADD COLUMN "original_end_time" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "world_event" ADD COLUMN "reward_modifier" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "world_event" ADD COLUMN "logs" jsonb DEFAULT '[]'::jsonb NOT NULL;