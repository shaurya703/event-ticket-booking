import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { openDatabase } from "../../src/db/database";

const tableNames = (db: ReturnType<typeof openDatabase>): string[] =>
  db
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name")
    .all()
    .map((row) => (row as { name: string }).name);

describe("openDatabase", () => {
  let tempDir: string | undefined;

  afterEach(() => {
    if (tempDir) rmSync(tempDir, { recursive: true, force: true });
    tempDir = undefined;
  });

  it("creates the users, events and bookings tables", () => {
    const db = openDatabase(":memory:");

    expect(tableNames(db)).toEqual(
      expect.arrayContaining(["users", "events", "bookings"]),
    );
  });

  it("enforces foreign keys", () => {
    const db = openDatabase(":memory:");

    const insertOrphanBooking = () =>
      db
        .prepare(
          `INSERT INTO bookings (user_id, event_id, tickets, total_price_cents, status, booked_at)
           VALUES (999, 999, 1, 100, 'confirmed', '2030-01-01T00:00:00.000Z')`,
        )
        .run();

    expect(insertOrphanBooking).toThrow(/FOREIGN KEY/);
  });

  it("rejects a second event with the same code, ignoring case", () => {
    const db = openDatabase(":memory:");
    const insertEvent = (code: string) =>
      db
        .prepare(
          `INSERT INTO events (code, name, venue, category, starts_at, ticket_price_cents, seats_available, created_at, updated_at)
           VALUES (?, 'Name', 'Venue', 'concert', '2030-01-01T00:00:00.000Z', 1000, 10, '2029-01-01T00:00:00.000Z', '2029-01-01T00:00:00.000Z')`,
        )
        .run(code);

    insertEvent("ROCK-001");

    expect(() => insertEvent("rock-001")).toThrow(/UNIQUE/);
  });

  it("keeps data on disk between connections", () => {
    tempDir = mkdtempSync(join(tmpdir(), "tickets-db-"));
    const file = join(tempDir, "nested", "tickets.db");

    const first = openDatabase(file);
    first
      .prepare(
        "INSERT INTO users (name, email, password_hash, role, created_at) VALUES ('Asha', 'asha@example.com', 'hash', 'user', '2030-01-01T00:00:00.000Z')",
      )
      .run();
    first.close();

    const second = openDatabase(file);
    const row = second.prepare("SELECT name FROM users WHERE email = 'asha@example.com'").get();
    second.close();

    expect(row).toEqual({ name: "Asha" });
  });
});
