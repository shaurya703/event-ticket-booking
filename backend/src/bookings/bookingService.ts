import type { Clock } from "../clock";
import type { TransactionRunner } from "../db/transaction";
import { ConflictError, ForbiddenError, NotFoundError } from "../errors";
import type { EventRecord } from "../events/event";
import type { EventRepository } from "../events/eventRepository";
import type { BookingWithEvent } from "./booking";
import type { BookingRepository } from "./bookingRepository";

const seatShortageMessage = (seatsAvailable: number): string => {
  if (seatsAvailable === 0) return "This event is sold out.";
  return seatsAvailable === 1
    ? "Only 1 seat is available for this event."
    : `Only ${seatsAvailable} seats are available for this event.`;
};

/** Business rules for booking tickets. */
export class BookingService {
  constructor(
    private readonly bookings: BookingRepository,
    private readonly events: EventRepository,
    private readonly inTransaction: TransactionRunner,
    private readonly clock: Clock,
  ) {}

  /**
   * Books `tickets` seats at an event for a user.
   *
   * Checking the rules, taking the seats and storing the booking happen in
   * one transaction, so seats can never be taken without a booking record
   * (or the other way round) and concurrent requests cannot oversell.
   */
  book(userId: number, eventId: number, tickets: number): BookingWithEvent {
    return this.inTransaction(() => {
      const event = this.findEvent(eventId);
      const now = this.clock().toISOString();

      if (event.startsAt <= now) {
        throw new ConflictError(
          "EVENT_ALREADY_STARTED",
          "This event has already started and can no longer be booked.",
        );
      }
      if (tickets > event.seatsAvailable || !this.events.takeSeats(eventId, tickets)) {
        throw new ConflictError("INSUFFICIENT_SEATS", seatShortageMessage(event.seatsAvailable));
      }

      const booking = this.bookings.create({
        userId,
        eventId,
        tickets,
        // The price is fixed now; later price changes do not affect this booking.
        totalPriceCents: event.ticketPriceCents * tickets,
        status: "confirmed",
        bookedAt: now,
        cancelledAt: null,
      });
      return {
        ...booking,
        event: { ...event, seatsAvailable: event.seatsAvailable - tickets },
      };
    });
  }

  /**
   * Cancels a booking on behalf of `userId` and returns its tickets to the
   * event. Only the user who made the booking may cancel it, only before
   * the event starts, and only once.
   */
  cancel(userId: number, bookingId: number): BookingWithEvent {
    return this.inTransaction(() => {
      const booking = this.bookings.findById(bookingId);
      if (!booking) {
        throw new NotFoundError("This booking does not exist.", "BOOKING_NOT_FOUND");
      }
      if (booking.userId !== userId) {
        throw new ForbiddenError(
          "Only the user who made a booking can cancel it.",
          "NOT_YOUR_BOOKING",
        );
      }

      const alreadyCancelled = () =>
        new ConflictError("BOOKING_ALREADY_CANCELLED", "This booking has already been cancelled.");
      if (booking.status === "cancelled") throw alreadyCancelled();

      const now = this.clock().toISOString();
      if (booking.event.startsAt <= now) {
        throw new ConflictError(
          "EVENT_ALREADY_STARTED",
          "This event has already started, so the booking can no longer be cancelled.",
        );
      }
      // The conditional update is the real guard: it cannot succeed twice.
      if (!this.bookings.markCancelled(bookingId, now)) throw alreadyCancelled();

      this.events.addSeats(booking.eventId, booking.tickets);
      return {
        ...booking,
        status: "cancelled",
        cancelledAt: now,
        event: {
          ...booking.event,
          seatsAvailable: booking.event.seatsAvailable + booking.tickets,
        },
      };
    });
  }

  /** Every booking the user has made, confirmed or cancelled, most recent first. */
  listForUser(userId: number): BookingWithEvent[] {
    return this.bookings.listByUser(userId);
  }

  private findEvent(eventId: number): EventRecord {
    const event = this.events.findById(eventId);
    if (!event) throw new NotFoundError("This event does not exist.", "EVENT_NOT_FOUND");
    return event;
  }
}
