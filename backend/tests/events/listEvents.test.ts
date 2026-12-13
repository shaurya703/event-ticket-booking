import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import {
  bearer,
  createEvent,
  createTestContext,
  type EventBody,
  registerAdmin,
  registerUser,
  type Session,
  type TestContext,
} from "../helpers";

describe("GET /api/events", () => {
  let ctx: TestContext;
  let admin: Session;
  const listEvents = (session: Session) =>
    request(ctx.app).get("/api/events").set("Authorization", bearer(session));
  const codes = (body: EventBody[]) => body.map((event) => event.code);

  beforeEach(async () => {
    ctx = createTestContext();
    admin = await registerAdmin(ctx);
  });

  it("lists events for any signed-in user, soonest first", async () => {
    await createEvent(ctx, admin, { code: "LATER", startsAt: "2030-09-01T10:00:00.000Z" });
    await createEvent(ctx, admin, { code: "SOONER", startsAt: "2030-07-01T10:00:00.000Z" });
    await createEvent(ctx, admin, { code: "MIDDLE", startsAt: "2030-08-01T10:00:00.000Z" });
    const user = await registerUser(ctx);

    const response = await listEvents(user);

    expect(response.status).toBe(200);
    expect(codes(response.body)).toEqual(["SOONER", "MIDDLE", "LATER"]);
    expect(response.body[0]).toEqual({
      id: expect.any(Number),
      code: "SOONER",
      name: "Monsoon Rock Night",
      venue: "Phoenix Arena, Mumbai",
      category: "concert",
      startsAt: "2030-07-01T10:00:00.000Z",
      ticketPrice: 1499.5,
      seatsAvailable: 100,
    });
  });

  it("leaves out events that have already started", async () => {
    await createEvent(ctx, admin, { code: "PAST", startsAt: "2030-07-01T10:00:00.000Z" });
    await createEvent(ctx, admin, { code: "UPCOMING", startsAt: "2030-08-01T10:00:00.000Z" });

    ctx.setNow(new Date("2030-07-15T00:00:00.000Z"));
    const response = await listEvents(admin);

    expect(codes(response.body)).toEqual(["UPCOMING"]);
  });

  it("treats an event starting this very instant as started", async () => {
    await createEvent(ctx, admin, { code: "NOW", startsAt: "2030-07-01T10:00:00.000Z" });

    ctx.setNow(new Date("2030-07-01T10:00:00.000Z"));
    const response = await listEvents(admin);

    expect(response.body).toEqual([]);
  });

  it("still lists sold-out events so they can be shown as sold out", async () => {
    await createEvent(ctx, admin, { code: "FULL", seatsAvailable: 0 });

    const response = await listEvents(admin);

    expect(codes(response.body)).toEqual(["FULL"]);
  });
});
