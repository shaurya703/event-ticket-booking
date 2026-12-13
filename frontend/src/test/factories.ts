import type { Booking, EventItem, Session } from "../api/types";

/** A moment before every event built by `buildEvent`. */
export const NOW = new Date("2030-06-01T10:00:00.000Z");

export const buildEvent = (overrides: Partial<EventItem> = {}): EventItem => ({
  id: 1,
  code: "ROCK-001",
  name: "Monsoon Rock Night",
  venue: "Phoenix Arena, Mumbai",
  category: "concert",
  startsAt: "2030-07-01T18:30:00.000Z",
  ticketPrice: 1499.5,
  seatsAvailable: 100,
  ...overrides,
});

export const buildBooking = (overrides: Partial<Booking> = {}): Booking => ({
  id: 10,
  userId: 1,
  eventId: 1,
  tickets: 2,
  totalPrice: 2999,
  status: "confirmed",
  bookedAt: "2030-06-01T09:00:00.000Z",
  cancelledAt: null,
  event: buildEvent(),
  ...overrides,
});

export const userSession: Session = {
  token: "user-token",
  user: { id: 1, name: "Asha Rao", email: "asha@example.com", role: "user" },
};

export const adminSession: Session = {
  token: "admin-token",
  user: { id: 2, name: "Admin", email: "admin@example.com", role: "admin" },
};
