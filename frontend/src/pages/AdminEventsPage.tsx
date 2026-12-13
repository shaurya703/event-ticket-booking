import { useCallback, useState } from "react";
import type { EventItem } from "../api/types";
import { useApi } from "../app/AppProviders";
import { AddSeatsDialog } from "../components/AddSeatsDialog";
import { EventFormDialog } from "../components/EventFormDialog";
import { useAsyncData } from "../hooks/useAsyncData";
import { useNow } from "../hooks/useNow";
import { availabilityOf } from "../lib/availability";
import { capitalise, formatCount, formatDateTime, formatPrice } from "../lib/format";
import { Button } from "../ui/Button";
import { ConfirmDialog } from "../ui/ConfirmDialog";
import { EmptyState, ErrorState, LoadingState, PageHeader } from "../ui/States";

/** Which dialog is open, and for which event. */
type OpenDialog =
  | { kind: "create" }
  | { kind: "edit"; event: EventItem }
  | { kind: "add-seats"; event: EventItem }
  | { kind: "delete"; event: EventItem };

const byStartTime = (a: EventItem, b: EventItem): number =>
  a.startsAt.localeCompare(b.startsAt) || a.id - b.id;

/** Admin-only catalogue management: create, edit, add seats and delete. */
export function AdminEventsPage() {
  const api = useApi();
  const now = useNow();
  // An empty search returns every event, including past ones.
  const events = useAsyncData(useCallback(() => api.searchEvents({}), [api]));
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const close = () => setDialog(null);

  /** Adds or replaces an event in the list after a successful save. */
  const upsert = (saved: EventItem) => {
    events.setData((current) =>
      [...current.filter((event) => event.id !== saved.id), saved].sort(byStartTime),
    );
    close();
  };

  const remove = async (event: EventItem) => {
    await api.deleteEvent(event.id);
    events.setData((current) => current.filter((item) => item.id !== event.id));
    close();
  };

  return (
    <>
      <PageHeader
        title="Manage events"
        description="Create events, keep their details up to date and put more seats on sale."
        action={<Button onClick={() => setDialog({ kind: "create" })}>New event</Button>}
      />

      {events.status === "loading" && <LoadingState label="Loading events…" />}
      {events.status === "error" && <ErrorState message={events.error} onRetry={events.reload} />}
      {events.status === "ready" && events.data.length === 0 && (
        <EmptyState title="No events yet">Create the first event to start selling tickets.</EmptyState>
      )}
      {events.status === "ready" && events.data.length > 0 && (
        <div className="overflow-x-auto rounded-lg border border-stone-200 bg-white">
          <table className="w-full min-w-[46rem] text-left text-sm">
            <thead className="border-b border-stone-200 text-xs uppercase tracking-wider text-stone-500">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">Code</th>
                <th scope="col" className="px-4 py-3 font-medium">Event</th>
                <th scope="col" className="px-4 py-3 font-medium">Date</th>
                <th scope="col" className="px-4 py-3 text-right font-medium">Price</th>
                <th scope="col" className="px-4 py-3 text-right font-medium">Seats</th>
                <th scope="col" className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {events.data.map((event) => {
                const started = availabilityOf(event, now) === "started";
                return (
                  <tr key={event.id} className={started ? "text-stone-500" : "text-stone-900"}>
                    <td className="px-4 py-3 font-mono text-xs">{event.code}</td>
                    <td className="px-4 py-3">
                      <span className="block font-medium">{event.name}</span>
                      <span className="block text-xs text-stone-500">
                        {capitalise(event.category)} · {event.venue}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="block">{formatDateTime(event.startsAt)}</span>
                      {started && <span className="block text-xs">Already started</span>}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      {formatPrice(event.ticketPrice)}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {formatCount(event.seatsAvailable)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="quiet"
                          size="sm"
                          aria-label={`Edit ${event.name}`}
                          onClick={() => setDialog({ kind: "edit", event })}
                        >
                          Edit
                        </Button>
                        <Button
                          variant="quiet"
                          size="sm"
                          aria-label={`Add seats to ${event.name}`}
                          onClick={() => setDialog({ kind: "add-seats", event })}
                        >
                          Add seats
                        </Button>
                        <Button
                          variant="quiet"
                          size="sm"
                          className="text-red-700 hover:bg-red-50"
                          aria-label={`Delete ${event.name}`}
                          onClick={() => setDialog({ kind: "delete", event })}
                        >
                          Delete
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {dialog?.kind === "create" && <EventFormDialog onClose={close} onSaved={upsert} />}
      {dialog?.kind === "edit" && (
        <EventFormDialog event={dialog.event} onClose={close} onSaved={upsert} />
      )}
      {dialog?.kind === "add-seats" && (
        <AddSeatsDialog event={dialog.event} onClose={close} onSaved={upsert} />
      )}
      {dialog?.kind === "delete" && (
        <ConfirmDialog
          title="Delete this event?"
          confirmLabel="Yes, delete event"
          cancelLabel="Keep event"
          onConfirm={() => remove(dialog.event)}
          onCancel={close}
        >
          <strong className="font-medium text-stone-900">{dialog.event.name}</strong> (
          {dialog.event.code}) will be removed permanently. Events with confirmed bookings cannot
          be deleted.
        </ConfirmDialog>
      )}
    </>
  );
}
