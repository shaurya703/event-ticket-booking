import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { createBcryptHasher } from "../../src/auth/passwordHasher";
import { seedDatabase } from "../../src/db/seedData";
import { bearer, createEvent, createTestContext, NOW, type TestContext } from "../helpers";

describe("seedDatabase", () => {
  let ctx: TestContext;
  const seed = () =>
    seedDatabase({
      db: ctx.db,
      hasher: createBcryptHasher(4),
      clock: () => NOW,
      admin: { name: "Admin", email: "admin@example.com", password: "Admin@12345" },
      demoUser: { name: "Demo User", email: "user@example.com", password: "User@12345" },
    });
  const login = (email: string, password: string) =>
    request(ctx.app).post("/api/auth/login").send({ email, password });
  const count = (table: "users" | "events") =>
    (ctx.db.prepare(`SELECT COUNT(*) AS count FROM ${table}`).get() as { count: number }).count;

  beforeEach(() => {
    ctx = createTestContext();
  });

  it("creates an admin who can sign in", async () => {
    await seed();

    const response = await login("admin@example.com", "Admin@12345");

    expect(response.status).toBe(200);
    expect(response.body.user.role).toBe("admin");
  });

  it("creates an ordinary demo user who can sign in", async () => {
    await seed();

    const response = await login("user@example.com", "User@12345");

    expect(response.status).toBe(200);
    expect(response.body.user.role).toBe("user");
  });

  it("creates sample events that are all upcoming and cover several categories", async () => {
    const summary = await seed();

    const session = (await login("user@example.com", "User@12345")).body;
    const response = await request(ctx.app)
      .get("/api/events")
      .set("Authorization", bearer(session));

    expect(summary.eventsCreated).toBeGreaterThanOrEqual(8);
    expect(response.body).toHaveLength(summary.eventsCreated);
    const categories = new Set(response.body.map((e: { category: string }) => e.category));
    expect(categories.size).toBeGreaterThanOrEqual(4);
  });

  it("includes a sold-out event so that state can be seen in the UI", async () => {
    await seed();

    const soldOut = ctx.db
      .prepare("SELECT COUNT(*) AS count FROM events WHERE seats_available = 0")
      .get() as { count: number };
    expect(soldOut.count).toBeGreaterThanOrEqual(1);
  });

  it("changes nothing when run a second time", async () => {
    await seed();
    const users = count("users");
    const events = count("events");

    const summary = await seed();

    expect(summary).toEqual({ usersCreated: 0, eventsCreated: 0 });
    expect(count("users")).toBe(users);
    expect(count("events")).toBe(events);
  });

  it("does not add sample events to a catalogue that already has events", async () => {
    await seed();
    ctx.db.prepare("DELETE FROM events").run();
    const admin = (await login("admin@example.com", "Admin@12345")).body;
    await createEvent(ctx, admin, { code: "REAL-1" });

    const summary = await seed();

    expect(summary.eventsCreated).toBe(0);
    expect(count("events")).toBe(1);
  });
});
