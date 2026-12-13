import { type FormEvent, useState } from "react";
import { EVENT_CATEGORIES } from "../api/types";
import { capitalise } from "../lib/format";
import { type EventFilters as Filters, hasActiveFilters } from "../lib/filters";
import { Button } from "../ui/Button";
import { SelectField, TextField } from "../ui/Field";

interface EventFiltersProps {
  /** The filters currently applied to the list. */
  applied: Filters;
  onApply: (filters: Filters) => void;
  onClear: () => void;
}

/**
 * Search and filter form. Name and category are always visible; the less
 * common filters (venue, dates, prices) sit behind "More filters" so the
 * page stays calm.
 */
export function EventFilters({ applied, onApply, onClear }: EventFiltersProps) {
  const [draft, setDraft] = useState(applied);
  const [expanded, setExpanded] = useState(false);

  const set = <Key extends keyof Filters>(key: Key, value: Filters[Key]) =>
    setDraft((current) => ({ ...current, [key]: value }));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    onApply(draft);
  };

  const clear = () => {
    setDraft({ name: "", venue: "", category: "", dateFrom: "", dateTo: "", minPrice: "", maxPrice: "" });
    onClear();
  };

  return (
    <form
      onSubmit={submit}
      role="search"
      className="rounded-lg border border-stone-200 bg-white p-4"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <TextField
          label="Search by name"
          type="search"
          placeholder="e.g. jazz"
          className="flex-1"
          value={draft.name}
          onChange={(event) => set("name", event.target.value)}
        />
        <SelectField
          label="Category"
          className="sm:w-44"
          value={draft.category}
          onChange={(event) => set("category", event.target.value as Filters["category"])}
        >
          <option value="">All categories</option>
          {EVENT_CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {capitalise(category)}
            </option>
          ))}
        </SelectField>
        <Button type="submit">Search</Button>
      </div>

      {expanded && (
        <div className="mt-4 grid grid-cols-2 gap-3 border-t border-stone-200 pt-4 lg:grid-cols-5">
          <TextField
            label="Venue"
            className="col-span-2 lg:col-span-1"
            placeholder="e.g. Mumbai"
            value={draft.venue}
            onChange={(event) => set("venue", event.target.value)}
          />
          <TextField
            label="From date"
            type="date"
            value={draft.dateFrom}
            onChange={(event) => set("dateFrom", event.target.value)}
          />
          <TextField
            label="To date"
            type="date"
            value={draft.dateTo}
            onChange={(event) => set("dateTo", event.target.value)}
          />
          <TextField
            label="Min price"
            type="number"
            min={0}
            step="0.01"
            inputMode="decimal"
            value={draft.minPrice}
            onChange={(event) => set("minPrice", event.target.value)}
          />
          <TextField
            label="Max price"
            type="number"
            min={0}
            step="0.01"
            inputMode="decimal"
            value={draft.maxPrice}
            onChange={(event) => set("maxPrice", event.target.value)}
          />
        </div>
      )}

      <div className="mt-3 flex gap-2">
        <Button
          variant="quiet"
          size="sm"
          aria-expanded={expanded}
          onClick={() => setExpanded((open) => !open)}
        >
          {expanded ? "Fewer filters" : "More filters"}
        </Button>
        {hasActiveFilters(applied) && (
          <Button variant="quiet" size="sm" onClick={clear}>
            Clear filters
          </Button>
        )}
      </div>
    </form>
  );
}
