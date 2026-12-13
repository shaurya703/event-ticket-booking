import type { SearchQuery } from "../lib/filters";
import type { Booking, EventInput, EventItem, Session } from "./types";

/** An error response from the API, or a failure to reach it (status 0). */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    /** Machine-readable code from the API, e.g. `INSUFFICIENT_SEATS`. */
    readonly code: string,
    message: string,
    /** Validation messages keyed by field name. */
    readonly fieldErrors: Record<string, string> = {},
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** The message to show for any thrown value. */
export const errorMessage = (error: unknown): string =>
  error instanceof ApiError ? error.message : "Something went wrong. Please try again.";

export interface ApiOptions {
  /** Prefix for every request; empty means "same origin". */
  baseUrl?: string;
  /** Returns the current bearer token, if someone is signed in. */
  getToken: () => string | undefined;
  /** Called when the API rejects the session, so the app can sign out. */
  onUnauthorized: () => void;
  fetch?: typeof fetch;
}

interface ErrorBody {
  error?: {
    code?: string;
    message?: string;
    details?: Array<{ field: string; message: string }>;
  };
}

const GENERIC_MESSAGE = "Something went wrong. Please try again.";

/** Typed client for the backend API. Every method rejects with an `ApiError`. */
export function createApi(options: ApiOptions) {
  const baseUrl = options.baseUrl ?? import.meta.env.VITE_API_URL ?? "";
  const doFetch = options.fetch ?? ((...args: Parameters<typeof fetch>) => fetch(...args));

  async function request<Result>(
    method: string,
    path: string,
    { body, query }: { body?: unknown; query?: Record<string, string> } = {},
  ): Promise<Result> {
    const headers = new Headers({ Accept: "application/json" });
    const token = options.getToken();
    if (token) headers.set("Authorization", `Bearer ${token}`);
    if (body !== undefined) headers.set("Content-Type", "application/json");

    const queryString = query && Object.keys(query).length > 0 ? `?${new URLSearchParams(query)}` : "";

    let response: Response;
    try {
      response = await doFetch(`${baseUrl}${path}${queryString}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch {
      throw new ApiError(
        0,
        "NETWORK_ERROR",
        "Could not reach the server. Check your connection and try again.",
      );
    }

    if (response.ok) {
      return (response.status === 204 ? undefined : await response.json()) as Result;
    }

    const { error }: ErrorBody = await response.json().catch(() => ({}));
    const code = error?.code ?? "UNKNOWN_ERROR";
    // A rejected session is different from a wrong password on the login form.
    if (response.status === 401 && code !== "INVALID_CREDENTIALS") options.onUnauthorized();

    const fieldErrors: Record<string, string> = {};
    for (const detail of error?.details ?? []) fieldErrors[detail.field] = detail.message;
    throw new ApiError(response.status, code, error?.message ?? GENERIC_MESSAGE, fieldErrors);
  }

  return {
    register: (input: { name: string; email: string; password: string }) =>
      request<Session>("POST", "/api/auth/register", { body: input }),
    login: (input: { email: string; password: string }) =>
      request<Session>("POST", "/api/auth/login", { body: input }),

    listEvents: () => request<EventItem[]>("GET", "/api/events"),
    searchEvents: (query: SearchQuery) =>
      request<EventItem[]>("GET", "/api/events/search", { query }),
    createEvent: (input: EventInput) => request<EventItem>("POST", "/api/events", { body: input }),
    updateEvent: (id: number, input: EventInput) =>
      request<EventItem>("PUT", `/api/events/${id}`, { body: input }),
    deleteEvent: (id: number) => request<void>("DELETE", `/api/events/${id}`),
    addSeats: (id: number, seats: number) =>
      request<EventItem>("POST", `/api/events/${id}/add-seats`, { body: { seats } }),

    bookTickets: (eventId: number, tickets: number) =>
      request<Booking>("POST", `/api/events/${eventId}/book`, { body: { tickets } }),
    myBookings: () => request<Booking[]>("GET", "/api/bookings/me"),
    cancelBooking: (id: number) => request<Booking>("POST", `/api/bookings/${id}/cancel`),
  };
}

export type Api = ReturnType<typeof createApi>;
