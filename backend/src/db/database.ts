import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import Database from "better-sqlite3";
import { SCHEMA } from "./schema";

export type Db = Database.Database;

const IN_MEMORY = ":memory:";

/**
 * Opens (creating if needed) the SQLite database at `file` and makes sure the
 * schema exists. Pass ":memory:" for a throwaway database in tests.
 */
export function openDatabase(file: string): Db {
  if (file !== IN_MEMORY) {
    mkdirSync(dirname(file), { recursive: true });
  }

  const db = new Database(file);
  // SQLite leaves foreign keys off by default, per connection.
  db.pragma("foreign_keys = ON");
  if (file !== IN_MEMORY) {
    // Write-ahead logging lets readers proceed while a booking is written.
    db.pragma("journal_mode = WAL");
  }
  db.exec(SCHEMA);
  return db;
}
