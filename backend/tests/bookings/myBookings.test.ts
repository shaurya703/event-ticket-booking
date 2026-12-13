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
  type Session,
  type TestContext,
} from "../helpers";

describe("GET /api/bookings/me", () => {
  let ctx: TestContext;
  let admin: Session;
  let user: Session;
  let rock: EventBody;
  let derby: EventBody;
  const myBookings = (session: Session) =>
    request(ctx.app).get("/api/bookings/me").set("Authorization", bearer(session));

  beforeEach(async () => {
    ctx = createTestContext();
    admin = await registerAdmin(ctx);
    user = await registerUser(ctx);
    rock = await createEvent(ctx, admin, { code: "ROCK", ticketPrice: 500, seatsAvailable: 10 });
    derby = await createEvent(ctx, admin, {
      code: "DERBY",
      name: "City Derby Final",
      category: "sports",
      ticketPrice: 120.5,
      seatsAvailable: 30,
    });
  });

  it("returns an empty list for a user with no bookings", async () => {
    const response = await myBookings(user);

    expect(response.status).toBe(200);
    expect(response.body).toEqual([]);
  });

  it("returns the user's bookings with their events, newest first", async () => {
    ctx.setNow(new Date("2030-06-02T09:00:00.000Z"));
    const first = await bookTickets(ctx, user, rock.id, { tickets: 2 });
    ctx.setNow(new Date("2030-06-03T09:00:00.000Z"));
    const second = await bookTickets(ctx, user, derby.id, { tickets: 4 });

    const response = await myBookings(user);

    expect(response.status).toBe(200);
    expect(response.body).toEqual([
      {
        id: second.body.id,
        userId: user.user.id,
        eventId: derby.id,
        tickets: 4,
        totalPrice: 482,
        status: "confirmed",
        bookedAt: "2030-06-03T09:00:00.000Z",
        cancelledAt: null,
        event: { ...derby, seatsAvailable: 26 },
      },
      {
        id: first.body.id,
        userId: user.user.id,
        eventId: rock.id,
        tickets: 2,
        totalPrice: 1000,
        status: "confirmed",
        bookedAt: "2030-06-02T09:00:00.000Z",
        cancelledAt: null,
        event: { ...rock, seatsAvailable: 8 },
      },
    ]);
  });

  it("orders bookings made at the same instant by most recent first", async () => {
    const first = await bookTickets(ctx, user, rock.id, { tickets: 1 });
    const second = await bookTickets(ctx, user, rock.id, { tickets: 1 });

    const response = await myBookings(user);

    expect(response.body.map((b: { id: number }) => b.id)).toEqual([
      second.body.id,
      first.body.id,
    ]);
  });

  it("never includes other users' bookings", async () => {
    const other = await registerUser(ctx);
    await bookTickets(ctx, other, rock.id, { tickets: 3 });
    const mine = await bookTickets(ctx, user, rock.id, { tickets: 1 });

    const response = await myBookings(user);

    expect(response.body.map((b: { id: number }) => b.id)).toEqual([mine.body.id]);
  });

  it("requires authentication", async () => {
    const response = await request(ctx.app).get("/api/bookings/me");

    expect(response.status).toBe(401);
  });
});
