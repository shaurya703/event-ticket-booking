import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import {
  bearer,
  bookTickets,
  countBookings,
  createEvent,
  createTestContext,
  type EventBody,
  NOW,
  registerAdmin,
  registerUser,
  seatsAvailable,
  type Session,
  type TestContext,
} from "../helpers";

describe("POST /api/events/:id/book", () => {
  let ctx: TestContext;
  let admin: Session;
  let user: Session;
  let event: EventBody;

  beforeEach(async () => {
    ctx = createTestContext();
    admin = await registerAdmin(ctx);
    user = await registerUser(ctx);
    event = await createEvent(ctx, admin, {
      startsAt: "2030-07-01T18:30:00.000Z",
      ticketPrice: 1499.5,
      seatsAvailable: 10,
    });
  });

  describe("a successful booking", () => {
    it("returns the confirmed booking", async () => {
      const response = await bookTickets(ctx, user, event.id, { tickets: 2 });

      expect(response.status).toBe(201);
      expect(response.body).toEqual({
        id: expect.any(Number),
        userId: user.user.id,
        eventId: event.id,
        tickets: 2,
        totalPrice: 2999,
        status: "confirmed",
        bookedAt: NOW.toISOString(),
        cancelledAt: null,
        event: { ...event, seatsAvailable: 8 },
      });
    });

    it("decreases seats available by the number of tickets", async () => {
      await bookTickets(ctx, user, event.id, { tickets: 3 });

      expect(seatsAvailable(ctx, event.id)).toBe(7);
    });

    it("stores the booking with user, event, tickets, total, time and status", async () => {
      const response = await bookTickets(ctx, user, event.id, { tickets: 2 });

      const stored = ctx.db.prepare("SELECT * FROM bookings WHERE id = ?").get(response.body.id);
      expect(stored).toEqual({
        id: response.body.id,
        user_id: user.user.id,
        event_id: event.id,
        tickets: 2,
        total_price_cents: 299900,
        status: "confirmed",
        booked_at: NOW.toISOString(),
        cancelled_at: null,
      });
    });

    it("totals prices exactly, without floating-point drift", async () => {
      const priced = await createEvent(ctx, admin, { code: "CENTS", ticketPrice: 19.99 });

      const response = await bookTickets(ctx, user, priced.id, { tickets: 3 });

      expect(response.body.totalPrice).toBe(59.97);
    });

    it("keeps the price paid when the ticket price changes later", async () => {
      const booking = await bookTickets(ctx, user, event.id, { tickets: 2 });
      const { seatsAvailable: _seats, id: _id, ...details } = event;

      await request(ctx.app)
        .put(`/api/events/${event.id}`)
        .set("Authorization", bearer(admin))
        .send({ ...details, ticketPrice: 5000 });

      const stored = ctx.db
        .prepare("SELECT total_price_cents FROM bookings WHERE id = ?")
        .get(booking.body.id);
      expect(stored).toEqual({ total_price_cents: 299900 });
    });

    it("lets the last seats be booked, leaving the event sold out", async () => {
      const response = await bookTickets(ctx, user, event.id, { tickets: 10 });

      expect(response.status).toBe(201);
      expect(seatsAvailable(ctx, event.id)).toBe(0);
    });

    it("lets several users book the same event", async () => {
      const other = await registerUser(ctx);

      await bookTickets(ctx, user, event.id, { tickets: 4 });
      const response = await bookTickets(ctx, other, event.id, { tickets: 5 });

      expect(response.status).toBe(201);
      expect(seatsAvailable(ctx, event.id)).toBe(1);
      expect(countBookings(ctx)).toBe(2);
    });
  });

  describe("ticket count", () => {
    it.each([
      ["zero", 0],
      ["a negative number", -2],
      ["a fraction", 1.5],
      ["a numeric string", "2"],
      ["null", null],
      ["a boolean", true],
    ])("rejects %s and leaves seats unchanged", async (_label, tickets) => {
      const response = await bookTickets(ctx, user, event.id, { tickets });

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe("VALIDATION_ERROR");
      expect(response.body.error.details).toEqual([
        { field: "tickets", message: "Tickets must be a whole number of at least 1." },
      ]);
      expect(seatsAvailable(ctx, event.id)).toBe(10);
      expect(countBookings(ctx)).toBe(0);
    });

    it("rejects a request without a ticket count", async () => {
      const response = await bookTickets(ctx, user, event.id, {});

      expect(response.status).toBe(400);
      expect(response.body.error.details[0].field).toBe("tickets");
      expect(seatsAvailable(ctx, event.id)).toBe(10);
    });

    it("rejects more tickets than there are seats and leaves seats unchanged", async () => {
      const response = await bookTickets(ctx, user, event.id, { tickets: 11 });

      expect(response.status).toBe(409);
      expect(response.body.error).toEqual({
        code: "INSUFFICIENT_SEATS",
        message: "Only 10 seats are available for this event.",
      });
      expect(seatsAvailable(ctx, event.id)).toBe(10);
      expect(countBookings(ctx)).toBe(0);
    });

    it("words the error for a single remaining seat", async () => {
      await bookTickets(ctx, user, event.id, { tickets: 9 });

      const response = await bookTickets(ctx, user, event.id, { tickets: 2 });

      expect(response.body.error.message).toBe("Only 1 seat is available for this event.");
      expect(seatsAvailable(ctx, event.id)).toBe(1);
    });

    it("rejects any booking once the event is sold out", async () => {
      await bookTickets(ctx, user, event.id, { tickets: 10 });

      const response = await bookTickets(ctx, user, event.id, { tickets: 1 });

      expect(response.status).toBe(409);
      expect(response.body.error).toEqual({
        code: "INSUFFICIENT_SEATS",
        message: "This event is sold out.",
      });
      expect(seatsAvailable(ctx, event.id)).toBe(0);
    });
  });

  describe("no past events", () => {
    it("rejects booking an event that has already started", async () => {
      ctx.setNow(new Date("2030-07-01T18:30:01.000Z"));

      const response = await bookTickets(ctx, user, event.id, { tickets: 1 });

      expect(response.status).toBe(409);
      expect(response.body.error).toEqual({
        code: "EVENT_ALREADY_STARTED",
        message: "This event has already started and can no longer be booked.",
      });
      expect(seatsAvailable(ctx, event.id)).toBe(10);
      expect(countBookings(ctx)).toBe(0);
    });

    it("rejects booking at the exact moment the event starts", async () => {
      ctx.setNow(new Date("2030-07-01T18:30:00.000Z"));

      const response = await bookTickets(ctx, user, event.id, { tickets: 1 });

      expect(response.status).toBe(409);
      expect(response.body.error.code).toBe("EVENT_ALREADY_STARTED");
    });

    it("allows booking one second before the event starts", async () => {
      ctx.setNow(new Date("2030-07-01T18:29:59.000Z"));

      const response = await bookTickets(ctx, user, event.id, { tickets: 1 });

      expect(response.status).toBe(201);
    });
  });

  it("answers 404 for an event that does not exist", async () => {
    const response = await bookTickets(ctx, user, event.id + 999, { tickets: 1 });

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe("EVENT_NOT_FOUND");
  });

  it("requires authentication", async () => {
    const response = await request(ctx.app)
      .post(`/api/events/${event.id}/book`)
      .send({ tickets: 1 });

    expect(response.status).toBe(401);
    expect(seatsAvailable(ctx, event.id)).toBe(10);
  });
});
