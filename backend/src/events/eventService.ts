import type { Clock } from "../clock";
import { ConflictError, ValidationError } from "../errors";
import type { EventRecord } from "./event";
import type { EventRepository } from "./eventRepository";
import type { CreateEventInput, SearchEventsInput } from "./eventSchemas";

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

  private assertCodeIsFree(code: string): void {
    if (this.events.findByCode(code)) {
      throw new ConflictError(
        "EVENT_CODE_TAKEN",
        `Another event already uses the code "${code}".`,
      );
    }
  }
}
