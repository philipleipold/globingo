-- Existing rows get a value first, so NOT NULL also works on a filled database.
ALTER TABLE "games" ADD COLUMN "code" varchar(5);--> statement-breakpoint
UPDATE "games" SET "code" = upper(substr(md5("id"::text), 1, 5));--> statement-breakpoint
ALTER TABLE "games" ALTER COLUMN "code" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "players" ADD COLUMN "name" varchar(20);--> statement-breakpoint
UPDATE "players" SET "name" = 'Player';--> statement-breakpoint
ALTER TABLE "players" ALTER COLUMN "name" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "games" ADD CONSTRAINT "games_code_unique" UNIQUE("code");
