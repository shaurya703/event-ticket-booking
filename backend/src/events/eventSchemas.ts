import { z } from "zod";
import { EVENT_CATEGORIES } from "./event";

const MAX_PRICE = 1_000_000;
const MAX_SEATS = 1_000_000;

/** True when `amount` has no more than two decimal places (i.e. whole cents). */
const isWholeCents = (amount: number): boolean =>
  Math.abs(amount * 100 - Math.round(amount * 100)) < 1e-6;

const requiredText = (label: string, maxLength: number) =>
  z
    .string({ error: `${label} is required.` })
    .trim()
    .min(1, `${label} is required.`)
    .max(maxLength, `${label} must be at most ${maxLength} characters.`);

const eventCode = z
  .string({ error: "Event code is required." })
  .trim()
  .toUpperCase()
  .pipe(
    z
      .string()
      .min(1, "Event code is required.")
      .max(20, "Event code must be at most 20 characters.")
      .regex(
        /^[A-Z0-9]+(-[A-Z0-9]+)*$/,
        "Use only letters, digits and single hyphens, for example ROCK-001.",
      ),
  );

/** Accepts an ISO-8601 date-time with a time zone and normalises it to UTC. */
const startsAt = z
  .string({ error: "Date and time are required." })
  .pipe(
    z.iso.datetime({
      offset: true,
      error: "Use an ISO-8601 date and time with a time zone, e.g. 2030-07-01T18:30:00Z.",
    }),
  )
  .transform((value) => new Date(value).toISOString());

const ticketPrice = z
  .number({ error: "Ticket price must be a number." })
  .min(0, "Ticket price cannot be negative.")
  .max(MAX_PRICE, `Ticket price cannot exceed ${MAX_PRICE}.`)
  .refine(isWholeCents, "Ticket price can have at most two decimal places.");

const seatCount = z
  .number({ error: "Seats available must be a number." })
  .int("Seats available must be a whole number.")
  .min(0, "Seats available cannot be negative.")
  .max(MAX_SEATS, `Seats available cannot exceed ${MAX_SEATS}.`);

export const createEventSchema = z.object({
  code: eventCode,
  name: requiredText("Name", 150),
  venue: requiredText("Venue", 150),
  category: z.enum(EVENT_CATEGORIES, {
    error: `Category must be one of: ${EVENT_CATEGORIES.join(", ")}.`,
  }),
  startsAt,
  ticketPrice,
  seatsAvailable: seatCount,
});

export type CreateEventInput = z.infer<typeof createEventSchema>;

/**
 * An update replaces every detail of the event. Seats are optional because
 * they normally change through bookings and the add-seats endpoint.
 */
export const updateEventSchema = createEventSchema.extend({
  seatsAvailable: seatCount.optional(),
});

export type UpdateEventInput = z.infer<typeof updateEventSchema>;

const SEATS_MESSAGE = "Seats must be a whole number of at least 1.";

export const addSeatsSchema = z.object({
  seats: z
    .number({ error: SEATS_MESSAGE })
    .int(SEATS_MESSAGE)
    .min(1, SEATS_MESSAGE)
    .max(MAX_SEATS, `Seats cannot exceed ${MAX_SEATS}.`),
});

/** Query-string values arrive as text; an empty value means "no filter". */
const blankToUndefined = (value: unknown): unknown =>
  typeof value === "string" && value.trim() === "" ? undefined : value;

const optionalFilter = <Schema extends z.ZodType>(schema: Schema) =>
  z.preprocess(blankToUndefined, schema.optional());

const searchText = z.string().trim().max(150, "Search text must be at most 150 characters.");

const searchDate = z
  .string()
  .pipe(
    z.iso.datetime({
      offset: true,
      error: "Use an ISO-8601 date and time with a time zone, e.g. 2030-07-01T00:00:00Z.",
    }),
  )
  .transform((value) => new Date(value).toISOString());

const searchPrice = z.coerce
  .number({ error: "Price must be a number." })
  .min(0, "Price cannot be negative.");

export const searchEventsSchema = z
  .object({
    name: optionalFilter(searchText),
    venue: optionalFilter(searchText),
    category: optionalFilter(
      z.enum(EVENT_CATEGORIES, {
        error: `Category must be one of: ${EVENT_CATEGORIES.join(", ")}.`,
      }),
    ),
    dateFrom: optionalFilter(searchDate),
    dateTo: optionalFilter(searchDate),
    minPrice: optionalFilter(searchPrice),
    maxPrice: optionalFilter(searchPrice),
  })
  .superRefine((filters, context) => {
    if (filters.dateFrom && filters.dateTo && filters.dateFrom > filters.dateTo) {
      context.addIssue({
        code: "custom",
        path: ["dateTo"],
        message: "The end of the date range must not be before its start.",
      });
    }
    if (
      filters.minPrice !== undefined &&
      filters.maxPrice !== undefined &&
      filters.minPrice > filters.maxPrice
    ) {
      context.addIssue({
        code: "custom",
        path: ["maxPrice"],
        message: "The maximum price must not be below the minimum price.",
      });
    }
  });

export type SearchEventsInput = z.infer<typeof searchEventsSchema>;
