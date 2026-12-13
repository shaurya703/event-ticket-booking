/** One problem with one field of a request, shown next to that field in the UI. */
export interface FieldIssue {
  field: string;
  message: string;
}

/**
 * An error the client can act on. Services throw these; the error-handling
 * middleware is the only place that turns them into HTTP responses, which
 * keeps the business logic free of Express.
 */
export class AppError extends Error {
  constructor(
    readonly status: number,
    /** Stable, machine-readable identifier, e.g. `INSUFFICIENT_SEATS`. */
    readonly code: string,
    message: string,
    readonly details?: FieldIssue[],
  ) {
    super(message);
    this.name = new.target.name;
  }
}

export class ValidationError extends AppError {
  constructor(message: string, details?: FieldIssue[], code = "VALIDATION_ERROR") {
    super(400, code, message, details);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = "Authentication is required.", code = "UNAUTHORIZED") {
    super(401, code, message);
  }
}

export class ForbiddenError extends AppError {
  constructor(message = "You are not allowed to do this.", code = "FORBIDDEN") {
    super(403, code, message);
  }
}

export class NotFoundError extends AppError {
  constructor(message: string, code = "NOT_FOUND") {
    super(404, code, message);
  }
}

/** The request is well-formed but clashes with the current state of the data. */
export class ConflictError extends AppError {
  constructor(code: string, message: string) {
    super(409, code, message);
  }
}
