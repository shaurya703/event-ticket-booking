import type { Db } from "../db/database";
import type { BookingRecord } from "./booking";

export type NewBooking = Omit<BookingRecord, "id">;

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
}
