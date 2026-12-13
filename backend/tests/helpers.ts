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

export interface EventBody {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: string;
  startsAt: string;
  ticketPrice: number;
  seatsAvailable: number;
}

/** A valid event payload starting one month after NOW. Override what a test cares about. */
export const eventPayload = (overrides: Record<string, unknown> = {}) => ({
  code: "ROCK-001",
  name: "Monsoon Rock Night",
  venue: "Phoenix Arena, Mumbai",
  category: "concert",
  startsAt: "2030-07-01T18:30:00.000Z",
  ticketPrice: 1499.5,
  seatsAvailable: 100,
  ...overrides,
});

/** Creates an event through the API as the given admin. */
export async function createEvent(
  ctx: TestContext,
  admin: Session,
  overrides: Record<string, unknown> = {},
): Promise<EventBody> {
  const response = await request(ctx.app)
    .post("/api/events")
    .set("Authorization", bearer(admin))
    .send(eventPayload(overrides));
  if (response.status !== 201) {
    throw new Error(`Could not create test event: ${JSON.stringify(response.body)}`);
  }
  return response.body as EventBody;
}

/** Books tickets through the API and returns the raw response. */
export const bookTickets = (
  ctx: TestContext,
  session: Session,
  eventId: number | string,
  body: unknown = { tickets: 1 },
) =>
  request(ctx.app)
    .post(`/api/events/${eventId}/book`)
    .set("Authorization", bearer(session))
    .send(body as object);

/** Seats currently available for an event, read straight from the database. */
export const seatsAvailable = (ctx: TestContext, eventId: number): number =>
  (
    ctx.db.prepare("SELECT seats_available FROM events WHERE id = ?").get(eventId) as {
      seats_available: number;
    }
  ).seats_available;

export const countBookings = (ctx: TestContext): number =>
  (ctx.db.prepare("SELECT COUNT(*) AS count FROM bookings").get() as { count: number }).count;
