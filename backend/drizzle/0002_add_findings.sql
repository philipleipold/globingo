CREATE TABLE "findings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"player_id" uuid NOT NULL,
	"bingo_item_id" uuid NOT NULL,
	"pano_id" text NOT NULL,
	"heading" real NOT NULL,
	"pitch" real NOT NULL,
	"zoom" real NOT NULL,
	"submitted_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "findings_playerId_bingoItemId_unique" UNIQUE("player_id","bingo_item_id")
);
--> statement-breakpoint
ALTER TABLE "findings" ADD CONSTRAINT "findings_player_id_players_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."players"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "findings" ADD CONSTRAINT "findings_bingo_item_id_bingo_items_id_fk" FOREIGN KEY ("bingo_item_id") REFERENCES "public"."bingo_items"("id") ON DELETE cascade ON UPDATE no action;