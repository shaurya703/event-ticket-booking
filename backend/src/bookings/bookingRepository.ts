import type { Db } from "../db/database";
import type { EventCategory } from "../events/event";
import type { BookingRecord, BookingStatus, BookingWithEvent } from "./booking";

export type NewBooking = Omit<BookingRecord, "id">;

/** A booking row joined with its event; event columns carry an `event_` prefix. */
interface BookingWithEventRow {
  id: number;
  user_id: number;
  event_id: number;
  tickets: number;
  total_price_cents: number;
  status: BookingStatus;
  booked_at: string;
  cancelled_at: string | null;
  event_code: string;
  event_name: string;
  event_venue: string;
  event_category: EventCategory;
  event_starts_at: string;
  event_ticket_price_cents: number;
  event_seats_available: number;
}

const SELECT_WITH_EVENT = `
  SELECT b.*,
         e.code               AS event_code,
         e.name               AS event_name,
         e.venue              AS event_venue,
         e.category           AS event_category,
         e.starts_at          AS event_starts_at,
         e.ticket_price_cents AS event_ticket_price_cents,
         e.seats_available    AS event_seats_available
    FROM bookings b
    JOIN events e ON e.id = b.event_id`;

const toBookingWithEvent = (row: BookingWithEventRow): BookingWithEvent => ({
  id: row.id,
  userId: row.user_id,
  eventId: row.event_id,
  tickets: row.tickets,
  totalPriceCents: row.total_price_cents,
  status: row.status,
  bookedAt: row.booked_at,
  cancelledAt: row.cancelled_at,
  event: {
    id: row.event_id,
    code: row.event_code,
    name: row.event_name,
    venue: row.event_venue,
    category: row.event_category,
    startsAt: row.event_starts_at,
    ticketPriceCents: row.event_ticket_price_cents,
    seatsAvailable: row.event_seats_available,
  },
});

/** All SQL that touches the `bookings` table lives here. */
export class BookingRepository {
  constructor(private readonly db: Db) {}

  create(booking: NewBooking): BookingRecord {
    const { lastInsertRowid } = this.db
      .prepare(
        `INSERT INTO bookings
           (user_id, event_id, tickets, total_price_cents, status, booked_at, cancelled_at)
         VALUES
           (@userId, @eventId, @tickets, @totalPriceCents, @status, @bookedAt, @cancelledAt)`,
      )
      .run(booking);
    return { ...booking, id: Number(lastInsertRowid) };
  }

  findById(id: number): BookingWithEvent | undefined {
    const row = this.db.prepare(`${SELECT_WITH_EVENT} WHERE b.id = ?`).get(id) as
      | BookingWithEventRow
      | undefined;
    return row && toBookingWithEvent(row);
  }

  /**
   * Marks a confirmed booking as cancelled. Returns false if it was not
   * confirmed any more, which makes a double cancellation impossible even
   * if two requests race.
   */
  markCancelled(id: number, cancelledAt: string): boolean {
    const { changes } = this.db
      .prepare(
        `UPDATE bookings SET status = 'cancelled', cancelled_at = @cancelledAt
          WHERE id = @id AND status = 'confirmed'`,
      )
      .run({ id, cancelledAt });
    return changes === 1;
  }

  /** A user's bookings with their events, most recent first. */
  listByUser(userId: number): BookingWithEvent[] {
    const rows = this.db
      .prepare(`${SELECT_WITH_EVENT} WHERE b.user_id = ? ORDER BY b.booked_at DESC, b.id DESC`)
      .all(userId);
    return (rows as BookingWithEventRow[]).map(toBookingWithEvent);
  }
}
