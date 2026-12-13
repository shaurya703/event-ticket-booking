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

describe("POST /api/events/:id/add-seats", () => {
  let ctx: TestContext;
  let admin: Session;
  let event: EventBody;
  const addSeats = (id: number, body: unknown, session: Session = admin) =>
    request(ctx.app)
      .post(`/api/events/${id}/add-seats`)
      .set("Authorization", bearer(session))
      .send(body as object);

  beforeEach(async () => {
    ctx = createTestContext();
    admin = await registerAdmin(ctx);
    event = await createEvent(ctx, admin, { seatsAvailable: 10 });
  });

  it("adds the seats and returns the updated event", async () => {
    const response = await addSeats(event.id, { seats: 50 });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ ...event, seatsAvailable: 60 });
    expect(seatsAvailable(ctx, event.id)).toBe(60);
  });

  it("makes a sold-out event bookable again", async () => {
    const user = await registerUser(ctx);
    await bookTickets(ctx, user, event.id, { tickets: 10 });

    await addSeats(event.id, { seats: 2 });
    const response = await bookTickets(ctx, user, event.id, { tickets: 2 });

    expect(response.status).toBe(201);
    expect(seatsAvailable(ctx, event.id)).toBe(0);
  });

  it.each([
    ["zero", 0],
    ["a negative number", -5],
    ["a fraction", 2.5],
    ["a numeric string", "50"],
    ["nothing", undefined],
  ])("rejects %s and leaves seats unchanged", async (_label, seats) => {
    const response = await addSeats(event.id, { seats });

    expect(response.status).toBe(400);
    expect(response.body.error.details).toEqual([
      { field: "seats", message: "Seats must be a whole number of at least 1." },
    ]);
    expect(seatsAvailable(ctx, event.id)).toBe(10);
  });

  it("answers 404 for an event that does not exist", async () => {
    const response = await addSeats(event.id + 999, { seats: 5 });

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe("EVENT_NOT_FOUND");
  });

  it("is forbidden for users who are not admins", async () => {
    const user = await registerUser(ctx);

    const response = await addSeats(event.id, { seats: 5 }, user);

    expect(response.status).toBe(403);
    expect(seatsAvailable(ctx, event.id)).toBe(10);
  });
});
