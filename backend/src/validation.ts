import { z } from "zod";
import { type FieldIssue, ValidationError } from "./errors";

/**
 * Parses `input` with a zod schema, returning the typed value or throwing a
 * ValidationError that lists one message per offending field.
 */
export function validate<Output>(schema: z.ZodType<Output>, input: unknown): Output {
  const result = schema.safeParse(input ?? {});
  if (result.success) return result.data;

  const details: FieldIssue[] = [];
  for (const issue of result.error.issues) {
    const field = issue.path.join(".") || "body";
    // The first problem with a field is the useful one; later ones are noise.
    if (!details.some((detail) => detail.field === field)) {
      details.push({ field, message: issue.message });
    }
  }
  throw new ValidationError("Some of the submitted values are invalid.", details);
}

/** Route parameters of `/:id` routes: a positive whole number. */
export const idParamsSchema = z.object({
  id: z.coerce
    .number({ error: "The id must be a positive whole number." })
    .int("The id must be a positive whole number.")
    .positive("The id must be a positive whole number."),
});
