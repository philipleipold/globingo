import { sql } from "drizzle-orm";
import {
  check,
  pgEnum,
  pgTable,
  smallint,
  timestamp,
  unique,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

export const gameStatus = pgEnum("game_status", [
  "LOBBY",
  "PLAYING",
  "REVIEW",
  "FINISHED",
]);

export const games = pgTable("games", {
  id: uuid().primaryKey().defaultRandom(),
  status: gameStatus().notNull().default("LOBBY"),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  startedAt: timestamp({ withTimezone: true }),
});

export const players = pgTable("players", {
  id: uuid().primaryKey().defaultRandom(),
  gameId: uuid()
    .notNull()
    .references(() => games.id, { onDelete: "cascade" }),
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
