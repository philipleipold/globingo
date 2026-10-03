import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema.js";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error("DATABASE_URL is not set");
}

export const sql = postgres(databaseUrl);
export const db = drizzle(sql, { schema, casing: "snake_case" });

// Query functions take this so they work with and without a transaction.
export type Executor =
  | typeof db
  | Parameters<Parameters<typeof db.transaction>[0]>[0];
