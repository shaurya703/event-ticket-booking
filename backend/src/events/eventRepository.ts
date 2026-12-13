import type { Db } from "../db/database";
import type { EventCategory, EventRecord } from "./event";

interface EventRow {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  starts_at: string;
  ticket_price_cents: number;
  seats_available: number;
}

const toEvent = (row: EventRow): EventRecord => ({
  id: row.id,
  code: row.code,
  name: row.name,
  venue: row.venue,
  category: row.category,
  startsAt: row.starts_at,
  ticketPriceCents: row.ticket_price_cents,
  seatsAvailable: row.seats_available,
});

export type NewEvent = Omit<EventRecord, "id">;

/** Filters for `EventRepository.search`. Every filter is optional; all given must match. */
export interface EventSearchCriteria {
  /** Text contained in the name, ignoring case. */
  name?: string;
  /** Text contained in the venue, ignoring case. */
  venue?: string;
  category?: EventCategory;
  /** Only events starting strictly after this instant. */
  startsAfter?: string;
  /** Earliest start, inclusive. */
  startsFrom?: string;
  /** Latest start, inclusive. */
  startsTo?: string;
  minPriceCents?: number;
  maxPriceCents?: number;
}

/** Escapes LIKE wildcards so user text is matched literally. */
const containsPattern = (text: string): string =>
  `%${text.replace(/[\\%_]/g, (wildcard) => `\\${wildcard}`)}%`;

/** All SQL that touches the `events` table lives here. */
export class EventRepository {
  constructor(private readonly db: Db) {}

  create(event: NewEvent, now: string): EventRecord {
    const { lastInsertRowid } = this.db
      .prepare(
        `INSERT INTO events
           (code, name, venue, category, starts_at, ticket_price_cents, seats_available, created_at, updated_at)
         VALUES
           (@code, @name, @venue, @category, @startsAt, @ticketPriceCents, @seatsAvailable, @now, @now)`,
      )
      .run({ ...event, now });
    return { ...event, id: Number(lastInsertRowid) };
  }

  findById(id: number): EventRecord | undefined {
    const row = this.db.prepare("SELECT * FROM events WHERE id = ?").get(id) as
      | EventRow
      | undefined;
    return row && toEvent(row);
  }

  /** Overwrites the stored event with `event`, matched by id. */
  update(event: EventRecord, now: string): void {
    this.db
      .prepare(
        `UPDATE events
            SET code = @code, name = @name, venue = @venue, category = @category,
                starts_at = @startsAt, ticket_price_cents = @ticketPriceCents,
                seats_available = @seatsAvailable, updated_at = @now
          WHERE id = @id`,
      )
      .run({ ...event, now });
  }

  /**
   * Takes `count` seats from an event, but only if that many are available.
   * The check and the decrement are a single statement, so it is atomic.
   * Returns whether the seats were taken.
   */
  takeSeats(id: number, count: number): boolean {
    const { changes } = this.db
      .prepare(
        `UPDATE events SET seats_available = seats_available - @count
          WHERE id = @id AND seats_available >= @count`,
      )
      .run({ id, count });
    return changes === 1;
  }

  /** Adds `count` seats to an event in a single atomic statement. */
  addSeats(id: number, count: number): void {
    this.db
      .prepare("UPDATE events SET seats_available = seats_available + ? WHERE id = ?")
      .run(count, id);
  }

  hasConfirmedBookings(id: number): boolean {
    const row = this.db
      .prepare("SELECT 1 FROM bookings WHERE event_id = ? AND status = 'confirmed' LIMIT 1")
      .get(id);
    return row !== undefined;
  }

  /** Deletes the event; its (cancelled) bookings go with it via ON DELETE CASCADE. */
  delete(id: number): void {
    this.db.prepare("DELETE FROM events WHERE id = ?").run(id);
  }

  /** Looks an event up by code, ignoring case (the column is NOCASE). */
  findByCode(code: string): EventRecord | undefined {
    const row = this.db.prepare("SELECT * FROM events WHERE code = ?").get(code) as
      | EventRow
      | undefined;
    return row && toEvent(row);
  }

  /** Events matching every given filter, soonest first. */
  search(criteria: EventSearchCriteria): EventRecord[] {
    const conditions: string[] = [];
    const parameters: Array<string | number> = [];
    const where = (condition: string, value: string | number | undefined) => {
      if (value === undefined) return;
      conditions.push(condition);
      parameters.push(value);
    };

    where("name LIKE ? ESCAPE '\\'", criteria.name ? containsPattern(criteria.name) : undefined);
    where("venue LIKE ? ESCAPE '\\'", criteria.venue ? containsPattern(criteria.venue) : undefined);
    where("category = ?", criteria.category);
    where("starts_at > ?", criteria.startsAfter);
    where("starts_at >= ?", criteria.startsFrom);
    where("starts_at <= ?", criteria.startsTo);
    where("ticket_price_cents >= ?", criteria.minPriceCents);
    where("ticket_price_cents <= ?", criteria.maxPriceCents);

    const filter = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
    const rows = this.db
      .prepare(`SELECT * FROM events ${filter} ORDER BY starts_at, id`)
      .all(...parameters);
    return (rows as EventRow[]).map(toEvent);
  }
}
