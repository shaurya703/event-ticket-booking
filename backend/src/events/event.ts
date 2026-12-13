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

/** An event as stored. Prices are in minor units (cents). */
export interface EventRecord {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  /** ISO-8601 UTC date and time the event starts. */
  startsAt: string;
  ticketPriceCents: number;
  seatsAvailable: number;
}

/** An event as the API presents it, with the price as a decimal amount. */
export interface EventDto {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: string;
  ticketPrice: number;
  seatsAvailable: number;
}

export const toEventDto = ({ ticketPriceCents, ...event }: EventRecord): EventDto => ({
  ...event,
  ticketPrice: ticketPriceCents / 100,
});
