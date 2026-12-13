/** Shapes of the data exchanged with the backend API. */

export type Role = "user" | "admin";

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
}

/** A signed-in user together with their bearer token. */
export interface Session {
  user: User;
  token: string;
}

export const EVENT_CATEGORIES = [
  "concert",
  "conference",
  "sports",
  "theatre",
  "comedy",
  "festival",
  "workshop",
  "other",
] as const;

export type EventCategory = (typeof EVENT_CATEGORIES)[number];

export interface EventItem {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  /** ISO-8601 UTC date and time the event starts. */
  startsAt: string;
  ticketPrice: number;
  seatsAvailable: number;
}

/** What an admin submits to create or update an event. */
export interface EventInput {
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: string;
  ticketPrice: number;
  /** Required when creating; omitted when updating (seats change via "add seats"). */
  seatsAvailable?: number;
}

export type BookingStatus = "confirmed" | "cancelled";

export interface Booking {
  id: number;
  userId: number;
  eventId: number;
  tickets: number;
  totalPrice: number;
  status: BookingStatus;
  bookedAt: string;
  cancelledAt: string | null;
  event: EventItem;
}
