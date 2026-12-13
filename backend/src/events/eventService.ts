import type { Clock } from "../clock";
import { ConflictError, ValidationError } from "../errors";
import type { EventRecord } from "./event";
import type { EventRepository } from "./eventRepository";
import { findEventOrThrow } from "./findEventOrThrow";
import type { CreateEventInput, SearchEventsInput, UpdateEventInput } from "./eventSchemas";

/** Converts a decimal price from the API into integer minor units. */
const toCents = (amount: number): number => Math.round(amount * 100);

/** Business rules for managing the event catalogue. */
export class EventService {
  constructor(
    private readonly events: EventRepository,
    private readonly clock: Clock,
  ) {}

  /** Events that have not started yet, soonest first. */
  listUpcoming(): EventRecord[] {
    return this.events.search({ startsAfter: this.clock().toISOString() });
  }

  /** Searches all events, past and upcoming, by any combination of filters. */
  search(filters: SearchEventsInput): EventRecord[] {
    return this.events.search({
      name: filters.name,
      venue: filters.venue,
      category: filters.category,
      startsFrom: filters.dateFrom,
      startsTo: filters.dateTo,
      minPriceCents: filters.minPrice === undefined ? undefined : toCents(filters.minPrice),
      maxPriceCents: filters.maxPrice === undefined ? undefined : toCents(filters.maxPrice),
    });
  }

  create(input: CreateEventInput): EventRecord {
    const now = this.clock().toISOString();
    if (input.startsAt <= now) {
      throw new ValidationError("Some of the submitted values are invalid.", [
        { field: "startsAt", message: "The event must start in the future." },
      ]);
    }
    this.assertCodeIsFree(input.code);

    const { ticketPrice, ...details } = input;
    return this.events.create({ ...details, ticketPriceCents: toCents(ticketPrice) }, now);
  }

  update(id: number, input: UpdateEventInput): EventRecord {
    const existing = findEventOrThrow(this.events, id);
    this.assertCodeIsFree(input.code, id);

    const { ticketPrice, seatsAvailable, ...details } = input;
    const updated: EventRecord = {
      ...existing,
      ...details,
      ticketPriceCents: toCents(ticketPrice),
      seatsAvailable: seatsAvailable ?? existing.seatsAvailable,
    };
    this.events.update(updated, this.clock().toISOString());
    return updated;
  }

  /** Puts `seats` more seats on sale and returns the updated event. */
  addSeats(id: number, seats: number): EventRecord {
    findEventOrThrow(this.events, id);
    this.events.addSeats(id, seats);
    return findEventOrThrow(this.events, id);
  }

  /**
   * Deletes an event. Events with confirmed bookings are protected, since
   * deleting them would erase customers' booking records; cancel or let
   * those bookings lapse first.
   */
  delete(id: number): void {
    findEventOrThrow(this.events, id);
    if (this.events.hasConfirmedBookings(id)) {
      throw new ConflictError(
        "EVENT_HAS_BOOKINGS",
        "This event has confirmed bookings and cannot be deleted.",
      );
    }
    this.events.delete(id);
  }

  /** Throws if any event other than `exceptEventId` already uses `code`. */
  private assertCodeIsFree(code: string, exceptEventId?: number): void {
    const holder = this.events.findByCode(code);
    if (holder && holder.id !== exceptEventId) {
      throw new ConflictError(
        "EVENT_CODE_TAKEN",
        `Another event already uses the code "${code}".`,
      );
    }
  }
}
