import { sql } from "drizzle-orm";
import {
  type AnyPgColumn,
  boolean,
  check,
  pgEnum,
  pgTable,
  real,
  smallint,
  timestamp,
  unique,
  text,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

export const gameStatus = pgEnum("game_status", [
  "LOBBY",
  "PLAYING",
  "REVIEW",
  "FINISHED",
]);

export const games = pgTable(
  "games",
  {
    id: uuid().primaryKey().defaultRandom(),
    // Short code others type in to join.
    code: varchar({ length: 5 }).notNull().unique(),
    status: gameStatus().notNull().default("LOBBY"),
    // Nullable because the game row is inserted before its first player.
    hostPlayerId: uuid().references((): AnyPgColumn => players.id),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    startedAt: timestamp({ withTimezone: true }),
    // Null for rounds without a timer; the round ends at startedAt + roundMinutes.
    roundMinutes: smallint(),
    // Index of the view everyone sees in the review (per item, one per player); only the host moves it.
    reviewStep: smallint().notNull().default(0),
  },
  (table) => [
    check(
      "games_round_minutes_range",
      sql`${table.roundMinutes} between 1 and 120`,
    ),
    check("games_review_step_not_negative", sql`${table.reviewStep} >= 0`),
  ],
);

export const players = pgTable("players", {
  id: uuid().primaryKey().defaultRandom(),
  gameId: uuid()
    .notNull()
    .references(() => games.id, { onDelete: "cascade" }),
  // Secret credential of the player; the id is public and shown to others.
  token: uuid().notNull().unique().defaultRandom(),
  name: varchar({ length: 20 }).notNull(),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

export const bingoItems = pgTable(
  "bingo_items",
  {
    id: uuid().primaryKey().defaultRandom(),
    gameId: uuid()
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    text: varchar({ length: 60 }).notNull(),
    position: smallint().notNull(),
  },
  (table) => [
    unique().on(table.gameId, table.position),
    check("bingo_items_position_positive", sql`${table.position} >= 1`),
  ],
);

// Only the panorama ID and the player's camera are stored: the Google Maps terms
// allow caching pano IDs, but not coordinates or imagery from the JavaScript API.
export const findings = pgTable(
  "findings",
  {
    id: uuid().primaryKey().defaultRandom(),
    playerId: uuid()
      .notNull()
      .references(() => players.id, { onDelete: "cascade" }),
    bingoItemId: uuid()
      .notNull()
      .references(() => bingoItems.id, { onDelete: "cascade" }),
    panoId: text().notNull(),
    heading: real().notNull(),
    pitch: real().notNull(),
    zoom: real().notNull(),
    submittedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [unique().on(table.playerId, table.bingoItemId)],
);

// One vote per player and finding; the service keeps players from voting on their own.
export const votes = pgTable(
  "votes",
  {
    id: uuid().primaryKey().defaultRandom(),
    findingId: uuid()
      .notNull()
      .references(() => findings.id, { onDelete: "cascade" }),
    voterPlayerId: uuid()
      .notNull()
      .references(() => players.id, { onDelete: "cascade" }),
    accepted: boolean().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [unique().on(table.findingId, table.voterPlayerId)],
);
