import { useCallback, useState } from "react";
import { Link } from "react-router-dom";
import type { Booking, EventItem } from "../api/types";
import { useApi } from "../app/AppProviders";
import { BookingDialog } from "../components/BookingDialog";
import { EventCard } from "../components/EventCard";
import { EventFilters } from "../components/EventFilters";
import { useAsyncData } from "../hooks/useAsyncData";
import { useNow } from "../hooks/useNow";
import { EMPTY_FILTERS, hasActiveFilters, toSearchQuery } from "../lib/filters";
import { ticketsLabel } from "../lib/format";
import { Notice } from "../ui/Notice";
import { EmptyState, ErrorState, LoadingState, PageHeader } from "../ui/States";

/** The home page: upcoming events, with search, filters and booking. */
export function EventsPage() {
  const api = useApi();
  const now = useNow();
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [eventToBook, setEventToBook] = useState<EventItem | null>(null);
  const [lastBooking, setLastBooking] = useState<Booking | null>(null);
  const filtering = hasActiveFilters(filters);

  const loadEvents = useCallback(
    () => (filtering ? api.searchEvents(toSearchQuery(filters, new Date())) : api.listEvents()),
    [api, filters, filtering],
  );
  const events = useAsyncData(loadEvents);

  const handleBooked = (booking: Booking) => {
    // The booking carries the event with its new seat count: no refetch needed.
    events.setData((current) =>
      current.map((event) => (event.id === booking.event.id ? booking.event : event)),
    );
    setLastBooking(booking);
    setEventToBook(null);
  };

  return (
    <>
      <PageHeader
        title="Upcoming events"
        description="Find something to go to and book your seats."
      />

      <EventFilters
        applied={filters}
        onApply={(next) => {
          setLastBooking(null);
          setFilters(next);
        }}
        onClear={() => setFilters(EMPTY_FILTERS)}
      />

      {lastBooking && (
        <Notice tone="success" className="mt-4">
          Booked {ticketsLabel(lastBooking.tickets)} for {lastBooking.event.name}.{" "}
          <Link to="/bookings" className="font-medium underline underline-offset-2">
            View my bookings
          </Link>
        </Notice>
      )}

      <section aria-label="Events" className="mt-6">
        {events.status === "loading" && <LoadingState label="Loading events…" />}
        {events.status === "error" && <ErrorState message={events.error} onRetry={events.reload} />}
        {events.status === "ready" && events.data.length === 0 && (
          <EmptyState title={filtering ? "No events match your filters" : "No upcoming events"}>
            {filtering
              ? "Try a broader search, or clear the filters to see everything."
              : "New events will appear here as soon as they are announced."}
          </EmptyState>
        )}
        {events.status === "ready" && events.data.length > 0 && (
          <>
            <p className="mb-3 text-sm text-stone-500">
              {events.data.length} {events.data.length === 1 ? "event" : "events"}
            </p>
            <div className="grid gap-4 lg:grid-cols-2">
              {events.data.map((event) => (
                <EventCard key={event.id} event={event} now={now} onBook={setEventToBook} />
              ))}
            </div>
          </>
        )}
      </section>

      {eventToBook && (
        <BookingDialog
          event={eventToBook}
          onClose={() => setEventToBook(null)}
          onBooked={handleBooked}
        />
      )}
    </>
  );
}
