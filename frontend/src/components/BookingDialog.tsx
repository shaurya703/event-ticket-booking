import { type FormEvent, useState } from "react";
import { errorMessage } from "../api/client";
import type { Booking, EventItem } from "../api/types";
import { useApi } from "../app/AppProviders";
import { formatDateTime, formatPrice } from "../lib/format";
import { Button } from "../ui/Button";
import { Dialog } from "../ui/Dialog";
import { Notice } from "../ui/Notice";

interface BookingDialogProps {
  event: EventItem;
  onClose: () => void;
  onBooked: (booking: Booking) => void;
}

/** The ticket count typed so far, if it is a whole number of at least 1. */
function parseTickets(text: string): number | null {
  const value = Number(text);
  return text.trim() !== "" && Number.isInteger(value) && value >= 1 ? value : null;
}

/** Lets the user choose how many tickets to book for an event, and books them. */
export function BookingDialog({ event, onClose, onBooked }: BookingDialogProps) {
  const api = useApi();
  const [text, setText] = useState("1");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const tickets = parseTickets(text);
  const maximum = event.seatsAvailable;
  // Round to cents: multiplying decimal prices can leave float residue.
  const total = tickets === null ? null : Math.round(tickets * event.ticketPrice * 100) / 100;

  const change = (value: string) => {
    setText(value);
    setFieldError(null);
  };
  const step = (delta: number) =>
    change(String(Math.min(maximum, Math.max(1, (tickets ?? 1) + delta))));

  const submit = async (submitEvent: FormEvent) => {
    submitEvent.preventDefault();
    if (tickets === null) {
      setFieldError("Enter a whole number of at least 1.");
      return;
    }
    if (tickets > maximum) {
      setFieldError(`Only ${maximum} ${maximum === 1 ? "seat is" : "seats are"} available.`);
      return;
    }

    setSubmitting(true);
    setServerError(null);
    try {
      onBooked(await api.bookTickets(event.id, tickets));
    } catch (error) {
      setServerError(errorMessage(error));
      setSubmitting(false);
    }
  };

  return (
    <Dialog title="Book tickets" onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <div className="rounded-md bg-stone-50 px-4 py-3">
          <p className="font-display text-base text-stone-900">{event.name}</p>
          <p className="text-sm text-stone-600">
            {formatDateTime(event.startsAt)} · {event.venue}
          </p>
        </div>

        <div className="mt-5">
          <label htmlFor="booking-tickets" className="block text-sm font-medium text-stone-700">
            Number of tickets
          </label>
          <div className="mt-1 flex items-center gap-2">
            <Button
              variant="secondary"
              aria-label="Fewer tickets"
              disabled={(tickets ?? 1) <= 1}
              onClick={() => step(-1)}
            >
              −
            </Button>
            <input
              id="booking-tickets"
              type="number"
              inputMode="numeric"
              min={1}
              max={maximum}
              step={1}
              value={text}
              onChange={(changeEvent) => change(changeEvent.target.value)}
              aria-invalid={fieldError ? true : undefined}
              aria-describedby="booking-tickets-help"
              className="h-10 w-20 rounded-md border border-stone-300 px-3 text-center text-sm aria-invalid:border-red-600"
            />
            <Button
              variant="secondary"
              aria-label="More tickets"
              disabled={(tickets ?? 1) >= maximum}
              onClick={() => step(1)}
            >
              +
            </Button>
          </div>
          <p
            id="booking-tickets-help"
            className={`mt-1 text-xs ${fieldError ? "text-red-700" : "text-stone-500"}`}
          >
            {fieldError ?? `${formatPrice(event.ticketPrice)} per ticket · up to ${maximum}`}
          </p>
        </div>

        <div className="mt-5 flex items-baseline justify-between border-t border-stone-200 pt-4">
          <span className="text-sm text-stone-600">Total</span>
          <span data-testid="booking-total" className="text-xl font-semibold text-stone-900">
            {total === null ? "—" : formatPrice(total)}
          </span>
        </div>

        {serverError && (
          <Notice tone="error" className="mt-4">
            {serverError}
          </Notice>
        )}

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
          <Button type="submit" disabled={submitting}>
            Confirm booking
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
