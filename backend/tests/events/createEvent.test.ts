import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import {
  bearer,
  createTestContext,
  eventPayload,
  registerAdmin,
  registerUser,
  type Session,
  type TestContext,
} from "../helpers";

describe("POST /api/events", () => {
  let ctx: TestContext;
  let admin: Session;
  const postEvent = (body: unknown, session: Session = admin) =>
    request(ctx.app)
      .post("/api/events")
      .set("Authorization", bearer(session))
      .send(body as object);
  const countEvents = () =>
    (ctx.db.prepare("SELECT COUNT(*) AS count FROM events").get() as { count: number }).count;

  beforeEach(async () => {
    ctx = createTestContext();
    admin = await registerAdmin(ctx);
  });

  it("creates an event and returns it with a unique id", async () => {
    const response = await postEvent(eventPayload());

    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      id: expect.any(Number),
      code: "ROCK-001",
      name: "Monsoon Rock Night",
      venue: "Phoenix Arena, Mumbai",
      category: "concert",
      startsAt: "2030-07-01T18:30:00.000Z",
      ticketPrice: 1499.5,
      seatsAvailable: 100,
    });
  });

  it("gives every event a different id", async () => {
    const first = await postEvent(eventPayload({ code: "ROCK-001" }));
    const second = await postEvent(eventPayload({ code: "ROCK-002" }));

    expect(second.body.id).not.toBe(first.body.id);
  });

  it("normalises the code to upper case and the date to UTC", async () => {
    const response = await postEvent(
      eventPayload({ code: " rock-7 ", startsAt: "2030-07-02T00:00:00+05:30" }),
    );

    expect(response.status).toBe(201);
    expect(response.body.code).toBe("ROCK-7");
    expect(response.body.startsAt).toBe("2030-07-01T18:30:00.000Z");
  });

  it("allows a free event", async () => {
    const response = await postEvent(eventPayload({ ticketPrice: 0 }));

    expect(response.status).toBe(201);
    expect(response.body.ticketPrice).toBe(0);
  });

  it("is forbidden for users who are not admins", async () => {
    const user = await registerUser(ctx);

    const response = await postEvent(eventPayload(), user);

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe("FORBIDDEN");
    expect(countEvents()).toBe(0);
  });

  it("requires authentication", async () => {
    const response = await request(ctx.app).post("/api/events").send(eventPayload());

    expect(response.status).toBe(401);
  });

  describe("unique event code", () => {
    it("rejects a code that another event already uses", async () => {
      await postEvent(eventPayload({ code: "ROCK-001" }));

      const response = await postEvent(eventPayload({ code: "ROCK-001", name: "Another" }));

      expect(response.status).toBe(409);
      expect(response.body.error).toEqual({
        code: "EVENT_CODE_TAKEN",
        message: 'Another event already uses the code "ROCK-001".',
      });
      expect(countEvents()).toBe(1);
    });

    it("treats codes that differ only by case as the same", async () => {
      await postEvent(eventPayload({ code: "ROCK-001" }));

      const response = await postEvent(eventPayload({ code: "rock-001" }));

      expect(response.status).toBe(409);
      expect(response.body.error.code).toBe("EVENT_CODE_TAKEN");
    });
  });

  describe("validation", () => {
    it.each([
      ["code", { code: "" }],
      ["code", { code: "has spaces!" }],
      ["name", { name: "  " }],
      ["venue", { venue: "" }],
      ["category", { category: "rave" }],
      ["startsAt", { startsAt: "next friday" }],
      ["startsAt", { startsAt: "2030-07-01" }],
      ["ticketPrice", { ticketPrice: -1 }],
      ["ticketPrice", { ticketPrice: 10.999 }],
      ["ticketPrice", { ticketPrice: "100" }],
      ["seatsAvailable", { seatsAvailable: -5 }],
      ["seatsAvailable", { seatsAvailable: 10.5 }],
    ])("rejects an invalid %s (%j)", async (field, overrides) => {
      const response = await postEvent(eventPayload(overrides));

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe("VALIDATION_ERROR");
      expect(response.body.error.details).toEqual([{ field, message: expect.any(String) }]);
      expect(countEvents()).toBe(0);
    });

    it("rejects an event that would start in the past", async () => {
      const response = await postEvent(eventPayload({ startsAt: "2030-05-31T10:00:00.000Z" }));

      expect(response.status).toBe(400);
      expect(response.body.error.details).toEqual([
        { field: "startsAt", message: "The event must start in the future." },
      ]);
    });

    it("reports all missing fields together", async () => {
      const response = await postEvent({});

      expect(response.status).toBe(400);
      const fields = response.body.error.details.map((d: { field: string }) => d.field);
      expect(fields.sort()).toEqual([
        "category",
        "code",
        "name",
        "seatsAvailable",
        "startsAt",
        "ticketPrice",
        "venue",
      ]);
    });
  });
});
