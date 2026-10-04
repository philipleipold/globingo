ALTER TABLE "games" ADD COLUMN "round_minutes" smallint;--> statement-breakpoint
ALTER TABLE "games" ADD CONSTRAINT "games_round_minutes_range" CHECK ("games"."round_minutes" between 1 and 120);