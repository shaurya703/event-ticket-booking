import { type FormEvent, useState } from "react";
import { errorMessage } from "../api/client";
import type { EventItem } from "../api/types";
import { useApi } from "../app/AppProviders";
import { Button } from "../ui/Button";
import { Dialog } from "../ui/Dialog";
import { TextField } from "../ui/Field";
import { Notice } from "../ui/Notice";

interface AddSeatsDialogProps {
  event: EventItem;
  onClose: () => void;
  onSaved: (event: EventItem) => void;
}

/** Admin form for putting more seats on sale for an event. */
export function AddSeatsDialog({ event, onClose, onSaved }: AddSeatsDialogProps) {
  const api = useApi();
  const [text, setText] = useState("");
  const [fieldError, setFieldError] = useState<string>();
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const submit = async (submitEvent: FormEvent) => {
    submitEvent.preventDefault();
    const seats = Number(text);
    if (text.trim() === "" || !Number.isInteger(seats) || seats < 1) {
      setFieldError("Enter a whole number of at least 1.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      onSaved(await api.addSeats(event.id, seats));
    } catch (caught) {
      setError(errorMessage(caught));
      setSubmitting(false);
    }
  };

  return (
    <Dialog title="Add seats" onClose={onClose}>
      <form onSubmit={submit} noValidate className="space-y-4">
        <p className="text-sm text-stone-600">
          <strong className="font-medium text-stone-900">{event.name}</strong> currently has{" "}
          {event.seatsAvailable} available.
        </p>
        {error && <Notice tone="error">{error}</Notice>}
        <TextField
          label="Seats to add"
          type="number"
          min={1}
          step={1}
          inputMode="numeric"
          value={text}
          error={fieldError}
          onChange={(e) => {
            setText(e.target.value);
            setFieldError(undefined);
          }}
        />
        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
          <Button type="submit" disabled={submitting}>
            Add seats
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
