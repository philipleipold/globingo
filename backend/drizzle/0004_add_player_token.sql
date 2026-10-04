ALTER TABLE "players" ADD COLUMN "token" uuid DEFAULT gen_random_uuid() NOT NULL;--> statement-breakpoint
ALTER TABLE "players" ADD CONSTRAINT "players_token_unique" UNIQUE("token");