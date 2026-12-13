import { createApp } from "../src/app";
import type { AppConfig } from "../src/config";
import { openDatabase } from "../src/db/database";

/** The moment every test starts at, unless it moves the clock itself. */
export const NOW = new Date("2030-06-01T10:00:00.000Z");

export const TEST_CONFIG: AppConfig = {
  port: 0,
  databaseFile: ":memory:",
  jwtSecret: "test-secret",
  jwtExpiresIn: "1h",
  // The minimum bcrypt cost keeps the suite fast; production uses a higher one.
  passwordHashRounds: 4,
  corsOrigin: "*",
};

/**
 * Builds an app on a fresh in-memory database with a clock the test controls,
 * so time-dependent rules (past events, cancellations) are deterministic.
 */
export function createTestContext(configOverrides: Partial<AppConfig> = {}) {
  const db = openDatabase(":memory:");
  let now = NOW;
  const app = createApp({
    db,
    clock: () => now,
    config: { ...TEST_CONFIG, ...configOverrides },
  });

  return {
    app,
    db,
    setNow(date: Date) {
      now = date;
    },
  };
}

export type TestContext = ReturnType<typeof createTestContext>;
