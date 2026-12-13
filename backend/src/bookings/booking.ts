import { type EventDto, type EventRecord, toEventDto } from "../events/event";

export type BookingStatus = "confirmed" | "cancelled";

/** A booking as stored. The total is in minor units (cents). */
export interface BookingRecord {
  id: number;
  userId: number;
  eventId: number;
  tickets: number;
  /** Ticket price at the time of booking multiplied by the number of tickets. */
  totalPriceCents: number;
  status: BookingStatus;
  bookedAt: string;
  cancelledAt: string | null;
}

/** A booking together with the event it is for, as it stands now. */
export interface BookingWithEvent extends BookingRecord {
  event: EventRecord;
}

/** A booking as the API presents it. */
export interface BookingDto {
  id: number;
  userId: number;
  eventId: number;
  tickets: number;
  totalPrice: number;
  status: BookingStatus;
  bookedAt: string;
  cancelledAt: string | null;
  event: EventDto;
}

export const toBookingDto = ({
  totalPriceCents,
  event,
  ...booking
}: BookingWithEvent): BookingDto => ({
  ...booking,
  totalPrice: totalPriceCents / 100,
  event: toEventDto(event),
});
