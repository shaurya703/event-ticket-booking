import { useCallback, useState } from "react";
import { Link } from "react-router-dom";
import type { Booking } from "../api/types";
import { useApi } from "../app/AppProviders";
import { StatusBadge } from "../components/StatusBadge";
import { useAsyncData } from "../hooks/useAsyncData";
import { useNow } from "../hooks/useNow";
import { canCancel } from "../lib/availability";
import { formatDateTime, formatPrice, ticketsLabel } from "../lib/format";
import { Button } from "../ui/Button";
import { ConfirmDialog } from "../ui/ConfirmDialog";
import { EmptyState, ErrorState, LoadingState, PageHeader } from "../ui/States";

interface BookingRowProps {
  booking: Booking;
  now: Date;
  onCancel: (booking: Booking) => void;
}

function BookingRow({ booking, now, onCancel }: BookingRowProps) {
  const { event } = booking;
  const cancelled = booking.status === "cancelled";

  return (
    <li className="flex flex-col gap-4 rounded-lg border border-stone-200 bg-white p-4 sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h2
            className={`font-display text-lg leading-snug ${cancelled ? "text-stone-500 line-through" : "text-stone-900"}`}
          >
            {event.name}
          </h2>
          <StatusBadge status={booking.status} />
        </div>
        <p className="mt-0.5 text-sm text-stone-600">
          {formatDateTime(event.startsAt)} · {event.venue}
        </p>
        <p className="mt-2 text-xs text-stone-500">Booked on {formatDateTime(booking.bookedAt)}</p>
      </div>

      <dl className="flex gap-8 sm:text-right">
        <div>
          <dt className="text-xs uppercase tracking-wider text-stone-500">Tickets</dt>
          <dd className="text-sm font-medium text-stone-900">{ticketsLabel(booking.tickets)}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wider text-stone-500">Total</dt>
          <dd className="text-sm font-medium text-stone-900">{formatPrice(booking.totalPrice)}</dd>
        </div>
      </dl>

      <div className="sm:w-36 sm:text-right">
        {canCancel(booking, now) ? (
          <Button variant="secondary" size="sm" onClick={() => onCancel(booking)}>
            Cancel booking
          </Button>
        ) : (
          !cancelled && <span className="text-xs text-stone-500">Event has started</span>
        )}
      </div>
    </li>
  );
}

/** The signed-in user's bookings, with cancellation while it is still allowed. */
export function MyBookingsPage() {
  const api = useApi();
  const now = useNow();
  const bookings = useAsyncData(useCallback(() => api.myBookings(), [api]));
  const [toCancel, setToCancel] = useState<Booking | null>(null);

  const cancel = async (booking: Booking) => {
    const updated = await api.cancelBooking(booking.id);
    bookings.setData((current) =>
      current.map((item) => (item.id === updated.id ? updated : item)),
    );
    setToCancel(null);
  };

  return (
    <>
      <PageHeader title="My bookings" description="Everything you have booked, newest first." />

      {bookings.status === "loading" && <LoadingState label="Loading your bookings…" />}
      {bookings.status === "error" && (
        <ErrorState message={bookings.error} onRetry={bookings.reload} />
      )}
      {bookings.status === "ready" && bookings.data.length === 0 && (
        <EmptyState
          title="You have no bookings yet"
          action={
            <Link
              to="/"
              className="inline-flex rounded-md bg-teal-800 px-4 py-2 text-sm font-medium text-white hover:bg-teal-900"
            >
              Browse events
            </Link>
          }
        >
          When you book tickets for an event, they will show up here.
        </EmptyState>
      )}
      {bookings.status === "ready" && bookings.data.length > 0 && (
        <ul className="space-y-3">
          {bookings.data.map((booking) => (
            <BookingRow key={booking.id} booking={booking} now={now} onCancel={setToCancel} />
          ))}
        </ul>
      )}

      {toCancel && (
        <ConfirmDialog
          title="Cancel this booking?"
          confirmLabel="Yes, cancel booking"
          cancelLabel="Keep booking"
          onConfirm={() => cancel(toCancel)}
          onCancel={() => setToCancel(null)}
        >
          Your {ticketsLabel(toCancel.tickets)} for{" "}
          <strong className="font-medium text-stone-900">{toCancel.event.name}</strong> will be
          released for others to book. This cannot be undone.
        </ConfirmDialog>
      )}
    </>
  );
}
