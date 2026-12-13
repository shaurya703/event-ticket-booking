import type { Booking, EventItem } from "../api/types";

/** Whether an event can be booked right now, and if not, why. */
export type Availability = "available" | "sold-out" | "started";

/**
 * Mirrors the backend's booking rules so the UI can disable the Book button
 * up front. An event counts as started from its exact start time onwards.
 */
export function availabilityOf(event: EventItem, now: Date): Availability {
  if (new Date(event.startsAt).getTime() <= now.getTime()) return "started";
  return event.seatsAvailable > 0 ? "available" : "sold-out";
}

/** A booking can be cancelled while it is confirmed and its event has not started. */
export function canCancel(booking: Booking, now: Date): boolean {
  return (
    booking.status === "confirmed" &&
    new Date(booking.event.startsAt).getTime() > now.getTime()
  );
}
