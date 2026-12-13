import request from "supertest";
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

export interface Session {
  token: string;
  user: { id: number; name: string; email: string; role: "user" | "admin" };
}

let userCounter = 0;

/** Registers a fresh user through the API and returns their session. */
export async function registerUser(
  ctx: TestContext,
  overrides: Partial<{ name: string; email: string; password: string }> = {},
): Promise<Session> {
  userCounter += 1;
  const response = await request(ctx.app)
    .post("/api/auth/register")
    .send({
      name: `User ${userCounter}`,
      email: `user${userCounter}@example.com`,
      password: "correct-horse-9",
      ...overrides,
    });
  if (response.status !== 201) {
    throw new Error(`Could not register test user: ${JSON.stringify(response.body)}`);
  }
  return response.body as Session;
}

/**
 * Registers a user and promotes them to admin directly in the database,
 * which is how admins come to exist (there is no API to grant the role).
 */
export async function registerAdmin(ctx: TestContext): Promise<Session> {
  const session = await registerUser(ctx);
  ctx.db.prepare("UPDATE users SET role = 'admin' WHERE id = ?").run(session.user.id);
  return { ...session, user: { ...session.user, role: "admin" } };
}

/** `Authorization` header value for a session. */
export const bearer = (session: Pick<Session, "token">): string => `Bearer ${session.token}`;
