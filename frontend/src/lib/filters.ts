import type { EventCategory } from "../api/types";

/** The filter form's state: every field is the raw text of its input. */
export interface EventFilters {
  name: string;
  venue: string;
  category: EventCategory | "";
  /** Days as YYYY-MM-DD, as produced by `<input type="date">`. */
  dateFrom: string;
  dateTo: string;
  minPrice: string;
  maxPrice: string;
}

export const EMPTY_FILTERS: EventFilters = {
  name: "",
  venue: "",
  category: "",
  dateFrom: "",
  dateTo: "",
  minPrice: "",
  maxPrice: "",
};

export function hasActiveFilters(filters: EventFilters): boolean {
  return Object.values(filters).some((value) => value.trim() !== "");
}

/** Query-string parameters accepted by GET /api/events/search. */
export type SearchQuery = Partial<
  Record<"name" | "venue" | "category" | "dateFrom" | "dateTo" | "minPrice" | "maxPrice", string>
>;

/** Local midnight at the start (or the last millisecond at the end) of a YYYY-MM-DD day. */
function dayBoundary(day: string, end: boolean): Date {
  const [year = 0, month = 1, date = 1] = day.split("-").map(Number);
  return end
    ? new Date(year, month - 1, date, 23, 59, 59, 999)
    : new Date(year, month - 1, date, 0, 0, 0, 0);
}

/**
 * Converts the filter form into a search query. The events page is for
 * booking, so the range never starts before `now`: past events are left out
 * whatever start date is chosen.
 */
export function toSearchQuery(filters: EventFilters, now: Date): SearchQuery {
  const query: SearchQuery = {};
  const text = (key: "name" | "venue" | "category" | "minPrice" | "maxPrice") => {
    const value = filters[key].trim();
    if (value !== "") query[key] = value;
  };
  text("name");
  text("venue");
  text("category");
  text("minPrice");
  text("maxPrice");

  const from = filters.dateFrom ? dayBoundary(filters.dateFrom, false) : now;
  query.dateFrom = (from.getTime() > now.getTime() ? from : now).toISOString();
  if (filters.dateTo) query.dateTo = dayBoundary(filters.dateTo, true).toISOString();
  return query;
}
