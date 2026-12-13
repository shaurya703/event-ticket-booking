import type { EventItem } from "../api/types";
import { type Availability, availabilityOf } from "../lib/availability";
import { capitalise, dateParts, formatPrice, seatsLabel } from "../lib/format";
import { Button } from "../ui/Button";

/** What the booking button says in each state; only "available" is clickable. */
const BUTTON_LABEL: Record<Availability, string> = {
  available: "Book tickets",
  "sold-out": "Sold out",
  started: "Booking closed",
};

/** Seats are called out once only a few remain. */
const LOW_STOCK = 10;

interface EventCardProps {
  event: EventItem;
  /** The current time, passed in so the card re-evaluates as time passes. */
  now: Date;
  onBook: (event: EventItem) => void;
}

/**
 * One event, laid out like a ticket: a date stub on the left, perforated
 * from the details and the booking action on the right.
 */
export function EventCard({ event, now, onBook }: EventCardProps) {
  const availability = availabilityOf(event, now);
  const date = dateParts(event.startsAt);
  const lowStock = availability === "available" && event.seatsAvailable <= LOW_STOCK;

  return (
    <article className="flex overflow-hidden rounded-lg border border-stone-200 bg-white">
      <div className="flex w-24 shrink-0 flex-col items-center justify-center border-r border-dashed border-stone-300 bg-stone-50 px-2 py-4 text-center">
        <span className="text-xs font-medium uppercase tracking-wider text-stone-500">
          {date.weekday}
        </span>
        <span className="font-display text-3xl leading-tight text-stone-900">{date.day}</span>
        <span className="text-xs uppercase tracking-wider text-stone-600">
          {date.month} {date.year}
        </span>
        <span className="mt-2 text-xs text-stone-600">{date.time}</span>
      </div>

      <div className="flex min-w-0 flex-1 flex-col p-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-teal-800">
          {capitalise(event.category)}
        </p>
        <h3 className="mt-1 font-display text-lg leading-snug text-stone-900">{event.name}</h3>
        <p className="mt-0.5 text-sm text-stone-600">{event.venue}</p>

        <div className="mt-auto flex flex-wrap items-end justify-between gap-3 pt-4">
          <div>
            <p className="text-base font-semibold text-stone-900">{formatPrice(event.ticketPrice)}</p>
            <p className={`text-xs ${lowStock ? "font-medium text-amber-700" : "text-stone-500"}`}>
              {availability === "started" ? "This event has started" : seatsLabel(event.seatsAvailable)}
            </p>
          </div>
          <Button disabled={availability !== "available"} onClick={() => onBook(event)}>
            {BUTTON_LABEL[availability]}
          </Button>
        </div>
      </div>
    </article>
  );
}
