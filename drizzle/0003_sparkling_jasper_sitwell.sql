CREATE INDEX "clan_commendations_idx" ON "clan" USING btree ("commendations" DESC NULLS LAST,"id");--> statement-breakpoint
CREATE INDEX "clan_member_count_idx" ON "clan" USING btree ("member_count" DESC NULLS LAST,"id");--> statement-breakpoint
CREATE INDEX "fl_submission_faction_rank_idx" ON "faction_leader" USING btree ("submission_id" DESC NULLS LAST,"faction_id","rank");--> statement-breakpoint
CREATE INDEX "fl_user_created_idx" ON "faction_leader" USING btree ("user_id","created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "player_played_time_total_idx" ON "player" USING btree ("played_time_total" DESC NULLS LAST,"id");--> statement-breakpoint
CREATE INDEX "player_ranks_total_idx" ON "player" USING btree ("ranks_total" DESC NULLS LAST,"id");--> statement-breakpoint
CREATE INDEX "player_last_online_idx" ON "player" USING btree ("last_online" DESC NULLS LAST,"id");--> statement-breakpoint
CREATE INDEX "sce_type_decoration_type_idx" ON "server_config_entity" USING btree ("entity_type",("data"->>'DecorationType'));--> statement-breakpoint
CREATE INDEX "tc_submission_idx" ON "territory_conflict" USING btree ("submission_id" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "tcl_time_type_idx" ON "territory_conflict_log" USING btree ("time" DESC NULLS LAST,"type");--> statement-breakpoint
CREATE INDEX "ts_submission_idx" ON "territory_state" USING btree ("submission_id" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "ts_created_at_idx" ON "territory_state" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "we_complete_start_idx" ON "world_event" USING btree ("complete_time" DESC NULLS FIRST,"start_time" DESC NULLS LAST);