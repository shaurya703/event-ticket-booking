import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import {
  bearer,
  createEvent,
  createTestContext,
  type EventBody,
  eventPayload,
  registerAdmin,
  registerUser,
  type Session,
  type TestContext,
} from "../helpers";

/** The editable details of an event; seats are optional on update. */
const details = (overrides: Record<string, unknown> = {}) => {
  const { seatsAvailable: _seats, ...rest } = eventPayload();
  return { ...rest, ...overrides };
};

describe("PUT /api/events/:id", () => {
  let ctx: TestContext;
  let admin: Session;
  let event: EventBody;
  const putEvent = (id: number | string, body: unknown, session: Session = admin) =>
    request(ctx.app)
      .put(`/api/events/${id}`)
      .set("Authorization", bearer(session))
      .send(body as object);
  const storedEvent = (id: number) =>
    ctx.db.prepare("SELECT code, name, seats_available FROM events WHERE id = ?").get(id);

  beforeEach(async () => {
    ctx = createTestContext();
    admin = await registerAdmin(ctx);
    event = await createEvent(ctx, admin, { code: "ROCK-001", seatsAvailable: 100 });
  });

  it("updates the event's details", async () => {
    const response = await putEvent(event.id, {
      code: "JAZZ-9",
      name: "Late Night Jazz",
      venue: "Blue Room, Pune",
      category: "festival",
      startsAt: "2030-12-24T20:00:00.000Z",
      ticketPrice: 799,
    });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      id: event.id,
      code: "JAZZ-9",
      name: "Late Night Jazz",
      venue: "Blue Room, Pune",
      category: "festival",
      startsAt: "2030-12-24T20:00:00.000Z",
      ticketPrice: 799,
      seatsAvailable: 100,
    });
  });

  it("leaves seats available alone unless a new value is sent", async () => {
    const untouched = await putEvent(event.id, details({ name: "Renamed" }));
    expect(untouched.body.seatsAvailable).toBe(100);

    const changed = await putEvent(event.id, details({ seatsAvailable: 40 }));
    expect(changed.body.seatsAvailable).toBe(40);
  });

  it("persists the change", async () => {
    await putEvent(event.id, details({ name: "Renamed" }));

    expect(storedEvent(event.id)).toMatchObject({ name: "Renamed" });
  });

  describe("unique event code", () => {
    it("rejects changing the code to one another event uses", async () => {
      await createEvent(ctx, admin, { code: "JAZZ-9" });

      const response = await putEvent(event.id, details({ code: "jazz-9" }));

      expect(response.status).toBe(409);
      expect(response.body.error).toEqual({
        code: "EVENT_CODE_TAKEN",
        message: 'Another event already uses the code "JAZZ-9".',
      });
      expect(storedEvent(event.id)).toMatchObject({ code: "ROCK-001" });
    });

    it("lets an event keep its own code", async () => {
      const response = await putEvent(event.id, details({ code: "rock-001", name: "Renamed" }));

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({ code: "ROCK-001", name: "Renamed" });
    });
  });

  it("answers 404 for an event that does not exist", async () => {
    const response = await putEvent(event.id + 999, details());

    expect(response.status).toBe(404);
    expect(response.body.error).toEqual({
      code: "EVENT_NOT_FOUND",
      message: "This event does not exist.",
    });
  });

  it("answers 400 for an id that is not a positive whole number", async () => {
    const response = await putEvent("abc", details());

    expect(response.status).toBe(400);
    expect(response.body.error.details).toEqual([{ field: "id", message: expect.any(String) }]);
  });

  it("validates the new details", async () => {
    const response = await putEvent(event.id, details({ ticketPrice: -10, name: "" }));

    expect(response.status).toBe(400);
    const fields = response.body.error.details.map((d: { field: string }) => d.field);
    expect(fields.sort()).toEqual(["name", "ticketPrice"]);
    expect(storedEvent(event.id)).toMatchObject({ name: "Monsoon Rock Night" });
  });

  it("is forbidden for users who are not admins", async () => {
    const user = await registerUser(ctx);

    const response = await putEvent(event.id, details({ name: "Hacked" }), user);

    expect(response.status).toBe(403);
    expect(storedEvent(event.id)).toMatchObject({ name: "Monsoon Rock Night" });
  });
});
