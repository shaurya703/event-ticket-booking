import { z } from "zod";

const TICKETS_MESSAGE = "Tickets must be a whole number of at least 1.";

/**
 * Body of a booking request. The count must already be a JSON number:
 * strings such as "2" are rejected rather than silently coerced.
 */
export const bookTicketsSchema = z.object({
  tickets: z
    .number({ error: TICKETS_MESSAGE })
    .int(TICKETS_MESSAGE)
    .min(1, TICKETS_MESSAGE),
});
