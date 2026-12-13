import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import {
  bearer,
  bookTickets,
  createEvent,
  createTestContext,
  type EventBody,
  registerAdmin,
  registerUser,
  seatsAvailable,
  type Session,
  type TestContext,
} from "../helpers";

describe("POST /api/bookings/:id/cancel", () => {
  let ctx: TestContext;
  let admin: Session;
  let user: Session;
  let event: EventBody;
  let bookingId: number;
  const cancel = (id: number | string, session: Session = user) =>
    request(ctx.app).post(`/api/bookings/${id}/cancel`).set("Authorization", bearer(session));
  const storedStatus = (id: number) =>
    ctx.db.prepare("SELECT status, cancelled_at FROM bookings WHERE id = ?").get(id);

  beforeEach(async () => {
    ctx = createTestContext();
    admin = await registerAdmin(ctx);
    user = await registerUser(ctx);
    event = await createEvent(ctx, admin, {
      startsAt: "2030-07-01T18:30:00.000Z",
      ticketPrice: 500,
      seatsAvailable: 10,
    });
    bookingId = (await bookTickets(ctx, user, event.id, { tickets: 4 })).body.id;
  });

  it("marks the booking as cancelled and returns it", async () => {
    ctx.setNow(new Date("2030-06-10T12:00:00.000Z"));

    const response = await cancel(bookingId);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      id: bookingId,
      userId: user.user.id,
      eventId: event.id,
      tickets: 4,
      totalPrice: 2000,
      status: "cancelled",
      bookedAt: "2030-06-01T10:00:00.000Z",
      cancelledAt: "2030-06-10T12:00:00.000Z",
      event: { ...event, seatsAvailable: 10 },
    });
    expect(storedStatus(bookingId)).toEqual({
      status: "cancelled",
      cancelled_at: "2030-06-10T12:00:00.000Z",
    });
  });

  it("returns the booking's tickets to the seats available", async () => {
    expect(seatsAvailable(ctx, event.id)).toBe(6);

    await cancel(bookingId);

    expect(seatsAvailable(ctx, event.id)).toBe(10);
  });

  it("lets someone else book the returned seats", async () => {
    const other = await registerUser(ctx);
    await bookTickets(ctx, other, event.id, { tickets: 6 });
    await cancel(bookingId);

    const response = await bookTickets(ctx, other, event.id, { tickets: 4 });

    expect(response.status).toBe(201);
  });

  it("keeps the cancelled booking in the user's bookings", async () => {
    await cancel(bookingId);

    const response = await request(ctx.app)
      .get("/api/bookings/me")
      .set("Authorization", bearer(user));

    expect(response.body).toHaveLength(1);
    expect(response.body[0]).toMatchObject({ id: bookingId, status: "cancelled" });
  });

  describe("only the user who made the booking", () => {
    it("forbids another user from cancelling it", async () => {
      const other = await registerUser(ctx);

      const response = await cancel(bookingId, other);

      expect(response.status).toBe(403);
      expect(response.body.error).toEqual({
        code: "NOT_YOUR_BOOKING",
        message: "Only the user who made a booking can cancel it.",
      });
      expect(storedStatus(bookingId)).toEqual({ status: "confirmed", cancelled_at: null });
      expect(seatsAvailable(ctx, event.id)).toBe(6);
    });

    it("forbids even an admin from cancelling someone else's booking", async () => {
      const response = await cancel(bookingId, admin);

      expect(response.status).toBe(403);
      expect(storedStatus(bookingId)).toMatchObject({ status: "confirmed" });
    });
  });

  describe("only before the event starts", () => {
    it("rejects cancelling after the event has started", async () => {
      ctx.setNow(new Date("2030-07-01T19:00:00.000Z"));

      const response = await cancel(bookingId);

      expect(response.status).toBe(409);
      expect(response.body.error).toEqual({
        code: "EVENT_ALREADY_STARTED",
        message: "This event has already started, so the booking can no longer be cancelled.",
      });
      expect(storedStatus(bookingId)).toEqual({ status: "confirmed", cancelled_at: null });
      expect(seatsAvailable(ctx, event.id)).toBe(6);
    });

    it("rejects cancelling at the exact moment the event starts", async () => {
      ctx.setNow(new Date("2030-07-01T18:30:00.000Z"));

      const response = await cancel(bookingId);

      expect(response.status).toBe(409);
    });

    it("allows cancelling one second before the event starts", async () => {
      ctx.setNow(new Date("2030-07-01T18:29:59.000Z"));

      const response = await cancel(bookingId);

      expect(response.status).toBe(200);
    });
  });

  describe("a booking cannot be cancelled twice", () => {
    it("rejects the second cancellation", async () => {
      await cancel(bookingId);

      const response = await cancel(bookingId);

      expect(response.status).toBe(409);
      expect(response.body.error).toEqual({
        code: "BOOKING_ALREADY_CANCELLED",
        message: "This booking has already been cancelled.",
      });
    });

    it("does not return the seats a second time", async () => {
      await cancel(bookingId);
      await cancel(bookingId);

      expect(seatsAvailable(ctx, event.id)).toBe(10);
    });
  });

  it("answers 404 for a booking that does not exist", async () => {
    const response = await cancel(bookingId + 999);

    expect(response.status).toBe(404);
    expect(response.body.error).toEqual({
      code: "BOOKING_NOT_FOUND",
      message: "This booking does not exist.",
    });
  });

  it("answers 400 for an id that is not a positive whole number", async () => {
    const response = await cancel("first");

    expect(response.status).toBe(400);
  });

  it("requires authentication", async () => {
    const response = await request(ctx.app).post(`/api/bookings/${bookingId}/cancel`);

    expect(response.status).toBe(401);
    expect(storedStatus(bookingId)).toMatchObject({ status: "confirmed" });
  });
});
