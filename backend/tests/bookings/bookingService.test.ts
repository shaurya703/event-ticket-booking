import { beforeEach, describe, expect, it } from "vitest";
import { BookingRepository } from "../../src/bookings/bookingRepository";
import { BookingService } from "../../src/bookings/bookingService";
import { type Db, openDatabase } from "../../src/db/database";
import { createTransactionRunner } from "../../src/db/transaction";
import { EventRepository } from "../../src/events/eventRepository";
import { UserRepository } from "../../src/users/userRepository";
import { NOW } from "../helpers";

/**
 * Unit tests for guarantees that cannot be seen through the HTTP API:
 * what happens when a step in the middle of a booking fails.
 */
describe("BookingService atomicity", () => {
  let db: Db;
  let events: EventRepository;
  let userId: number;
  let eventId: number;
  const clock = () => NOW;

  beforeEach(() => {
    db = openDatabase(":memory:");
    events = new EventRepository(db);
    userId = new UserRepository(db).create({
      name: "Asha",
      email: "asha@example.com",
      passwordHash: "hash",
      role: "user",
      createdAt: NOW.toISOString(),
    }).id;
    eventId = events.create(
      {
        code: "ROCK-001",
        name: "Monsoon Rock Night",
        venue: "Phoenix Arena",
        category: "concert",
        startsAt: "2030-07-01T18:30:00.000Z",
        ticketPriceCents: 50000,
        seatsAvailable: 10,
      },
      NOW.toISOString(),
    ).id;
  });

  it("gives the seats back if storing the booking fails", () => {
    class FailingBookingRepository extends BookingRepository {
      override create(): never {
        throw new Error("disk full");
      }
    }
    const service = new BookingService(
      new FailingBookingRepository(db),
      events,
      createTransactionRunner(db),
      clock,
    );

    expect(() => service.book(userId, eventId, 3)).toThrow("disk full");
    expect(events.findById(eventId)?.seatsAvailable).toBe(10);
  });

  it("keeps the booking confirmed if returning the seats fails", () => {
    class FailingEventRepository extends EventRepository {
      override addSeats(): never {
        throw new Error("disk full");
      }
    }
    const bookings = new BookingRepository(db);
    const service = new BookingService(
      bookings,
      new FailingEventRepository(db),
      createTransactionRunner(db),
      clock,
    );
    const booking = service.book(userId, eventId, 3);

    expect(() => service.cancel(userId, booking.id)).toThrow("disk full");
    expect(bookings.findById(booking.id)).toMatchObject({ status: "confirmed", cancelledAt: null });
    expect(events.findById(eventId)?.seatsAvailable).toBe(7);
  });

  it("refuses to take more seats than exist, whatever the caller checked", () => {
    expect(events.takeSeats(eventId, 11)).toBe(false);
    expect(events.findById(eventId)?.seatsAvailable).toBe(10);

    expect(events.takeSeats(eventId, 10)).toBe(true);
    expect(events.findById(eventId)?.seatsAvailable).toBe(0);
  });

  it("cannot mark the same booking cancelled twice", () => {
    const bookings = new BookingRepository(db);
    const service = new BookingService(bookings, events, createTransactionRunner(db), clock);
    const booking = service.book(userId, eventId, 3);

    expect(bookings.markCancelled(booking.id, NOW.toISOString())).toBe(true);
    expect(bookings.markCancelled(booking.id, NOW.toISOString())).toBe(false);
  });
});
