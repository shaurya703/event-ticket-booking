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

  /** Looks an event up by code, ignoring case (the column is NOCASE). */
  findByCode(code: string): EventRecord | undefined {
    const row = this.db.prepare("SELECT * FROM events WHERE code = ?").get(code) as
      | EventRow
      | undefined;
    return row && toEvent(row);
  }

  /** Events starting strictly after `instant`, soonest first. */
  listStartingAfter(instant: string): EventRecord[] {
    const rows = this.db
      .prepare("SELECT * FROM events WHERE starts_at > ? ORDER BY starts_at, id")
      .all(instant);
    return (rows as EventRow[]).map(toEvent);
  }
}
