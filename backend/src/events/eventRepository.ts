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

/** All SQL that touches the `events` table lives here. */
export class EventRepository {
  constructor(private readonly db: Db) {}

  list(): EventRecord[] {
    const rows = this.db.prepare("SELECT * FROM events ORDER BY starts_at, id").all();
    return (rows as EventRow[]).map(toEvent);
  }
}
