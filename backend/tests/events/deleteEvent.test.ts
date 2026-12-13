import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import {
  bearer,
  bookTickets,
  countBookings,
  createEvent,
  createTestContext,
  type EventBody,
  registerAdmin,
  registerUser,
  type Session,
  type TestContext,
} from "../helpers";

describe("DELETE /api/events/:id", () => {
  let ctx: TestContext;
  let admin: Session;
  let event: EventBody;
  const deleteEvent = (id: number | string, session: Session = admin) =>
    request(ctx.app).delete(`/api/events/${id}`).set("Authorization", bearer(session));
  const countEvents = () =>
    (ctx.db.prepare("SELECT COUNT(*) AS count FROM events").get() as { count: number }).count;

  beforeEach(async () => {
    ctx = createTestContext();
    admin = await registerAdmin(ctx);
    event = await createEvent(ctx, admin);
  });

  it("deletes the event", async () => {
    const response = await deleteEvent(event.id);

    expect(response.status).toBe(204);
    expect(response.body).toEqual({});
    expect(countEvents()).toBe(0);
  });

  it("frees the event code for reuse", async () => {
    await deleteEvent(event.id);

    const recreated = await createEvent(ctx, admin, { code: event.code });

    expect(recreated.code).toBe(event.code);
  });

  it("answers 404 for an event that does not exist", async () => {
    const response = await deleteEvent(event.id + 999);

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe("EVENT_NOT_FOUND");
  });

  it("answers 404 when the event was already deleted", async () => {
    await deleteEvent(event.id);

    const response = await deleteEvent(event.id);

    expect(response.status).toBe(404);
  });

  it("answers 400 for an id that is not a positive whole number", async () => {
    const response = await deleteEvent("0");

    expect(response.status).toBe(400);
  });

  it("is forbidden for users who are not admins", async () => {
    const user = await registerUser(ctx);

    const response = await deleteEvent(event.id, user);

    expect(response.status).toBe(403);
    expect(countEvents()).toBe(1);
  });
});

describe("DELETE /api/events/:id when the event has bookings", () => {
  let ctx: TestContext;
  let admin: Session;
  let user: Session;
  let event: EventBody;
  const deleteEvent = (id: number) =>
    request(ctx.app).delete(`/api/events/${id}`).set("Authorization", bearer(admin));

  beforeEach(async () => {
    ctx = createTestContext();
    admin = await registerAdmin(ctx);
    user = await registerUser(ctx);
    event = await createEvent(ctx, admin);
  });

  it("refuses to delete an event that has confirmed bookings", async () => {
    await bookTickets(ctx, user, event.id, { tickets: 2 });

    const response = await deleteEvent(event.id);

    expect(response.status).toBe(409);
    expect(response.body.error).toEqual({
      code: "EVENT_HAS_BOOKINGS",
      message: "This event has confirmed bookings and cannot be deleted.",
    });
    expect(countBookings(ctx)).toBe(1);
  });

  it("deletes an event whose bookings were all cancelled", async () => {
    const booking = await bookTickets(ctx, user, event.id, { tickets: 2 });
    await request(ctx.app)
      .post(`/api/bookings/${booking.body.id}/cancel`)
      .set("Authorization", bearer(user));

    const response = await deleteEvent(event.id);

    expect(response.status).toBe(204);
    expect(countBookings(ctx)).toBe(0);
  });
});
