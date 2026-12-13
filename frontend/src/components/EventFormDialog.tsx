import { type FormEvent, useState } from "react";
import { ApiError, errorMessage } from "../api/client";
import { EVENT_CATEGORIES, type EventCategory, type EventInput, type EventItem } from "../api/types";
import { useApi } from "../app/AppProviders";
import { capitalise, fromDateTimeLocalValue, toDateTimeLocalValue } from "../lib/format";
import { Button } from "../ui/Button";
import { Dialog } from "../ui/Dialog";
import { SelectField, TextField } from "../ui/Field";
import { Notice } from "../ui/Notice";

interface EventFormDialogProps {
  /** The event to edit; omit to create a new one. */
  event?: EventItem;
  onClose: () => void;
  onSaved: (event: EventItem) => void;
}

/** The form's fields, each holding the raw text of its input. */
interface FormState {
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: string;
  ticketPrice: string;
  seatsAvailable: string;
}

type FieldErrors = Partial<Record<keyof FormState, string>>;

const initialState = (event?: EventItem): FormState => ({
  code: event?.code ?? "",
  name: event?.name ?? "",
  venue: event?.venue ?? "",
  category: event?.category ?? "concert",
  startsAt: event ? toDateTimeLocalValue(event.startsAt) : "",
  ticketPrice: event ? String(event.ticketPrice) : "",
  seatsAvailable: "",
});

/**
 * Checks only what the browser must know to build the request (nothing
 * blank, numbers are numbers). The API owns the real rules and its
 * messages are shown next to the same fields.
 */
function findBlankFields(form: FormState, creating: boolean): FieldErrors {
  const errors: FieldErrors = {};
  const required: Array<keyof FormState> = ["code", "name", "venue", "startsAt", "ticketPrice"];
  if (creating) required.push("seatsAvailable");
  for (const field of required) {
    if (form[field].trim() === "") errors[field] = "This field is required.";
  }
  return errors;
}

/** Admin form for creating an event or editing an existing one. */
export function EventFormDialog({ event, onClose, onSaved }: EventFormDialogProps) {
  const api = useApi();
  const creating = event === undefined;
  const [form, setForm] = useState(() => initialState(event));
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const set = <Key extends keyof FormState>(key: Key, value: FormState[Key]) => {
    setForm((current) => ({ ...current, [key]: value }));
    setFieldErrors((current) => ({ ...current, [key]: undefined }));
  };

  const submit = async (submitEvent: FormEvent) => {
    submitEvent.preventDefault();
    const blank = findBlankFields(form, creating);
    if (Object.keys(blank).length > 0) {
      setFieldErrors(blank);
      return;
    }

    const input: EventInput = {
      code: form.code.trim(),
      name: form.name.trim(),
      venue: form.venue.trim(),
      category: form.category,
      startsAt: fromDateTimeLocalValue(form.startsAt),
      ticketPrice: Number(form.ticketPrice),
      ...(creating ? { seatsAvailable: Number(form.seatsAvailable) } : {}),
    };

    setSubmitting(true);
    setError(null);
    try {
      onSaved(creating ? await api.createEvent(input) : await api.updateEvent(event.id, input));
    } catch (caught) {
      const fields: FieldErrors = caught instanceof ApiError ? { ...caught.fieldErrors } : {};
      // A duplicate code is a conflict, not a validation error, but it is
      // still about one field: show it there.
      if (caught instanceof ApiError && caught.code === "EVENT_CODE_TAKEN") {
        fields.code = caught.message;
      }
      setFieldErrors(fields);
      if (Object.keys(fields).length === 0) setError(errorMessage(caught));
      setSubmitting(false);
    }
  };

  return (
    <Dialog title={creating ? "New event" : "Edit event"} onClose={onClose}>
      <form onSubmit={submit} noValidate className="space-y-4">
        {error && <Notice tone="error">{error}</Notice>}

        <div className="grid gap-4 sm:grid-cols-3">
          <TextField
            label="Event code"
            hint="Unique, e.g. ROCK-001"
            value={form.code}
            error={fieldErrors.code}
            onChange={(e) => set("code", e.target.value)}
          />
          <TextField
            label="Name"
            className="sm:col-span-2"
            value={form.name}
            error={fieldErrors.name}
            onChange={(e) => set("name", e.target.value)}
          />
        </div>
        <TextField
          label="Venue"
          value={form.venue}
          error={fieldErrors.venue}
          onChange={(e) => set("venue", e.target.value)}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField
            label="Category"
            value={form.category}
            error={fieldErrors.category}
            onChange={(e) => set("category", e.target.value as EventCategory)}
          >
            {EVENT_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {capitalise(category)}
              </option>
            ))}
          </SelectField>
          <TextField
            label="Date and time"
            type="datetime-local"
            value={form.startsAt}
            error={fieldErrors.startsAt}
            onChange={(e) => set("startsAt", e.target.value)}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="Ticket price"
            type="number"
            min={0}
            step="0.01"
            inputMode="decimal"
            hint="Use 0 for a free event."
            value={form.ticketPrice}
            error={fieldErrors.ticketPrice}
            onChange={(e) => set("ticketPrice", e.target.value)}
          />
          {creating && (
            <TextField
              label="Seats available"
              type="number"
              min={0}
              step={1}
              inputMode="numeric"
              value={form.seatsAvailable}
              error={fieldErrors.seatsAvailable}
              onChange={(e) => set("seatsAvailable", e.target.value)}
            />
          )}
        </div>
        {!creating && (
          <p className="text-xs text-stone-500">
            Seats change through bookings. To put more on sale, use “Add seats”.
          </p>
        )}

        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
          <Button type="submit" disabled={submitting}>
            {creating ? "Create event" : "Save changes"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
