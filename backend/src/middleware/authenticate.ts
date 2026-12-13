import type { Request, RequestHandler } from "express";
import type { TokenService } from "../auth/tokenService";
import { ForbiddenError, UnauthorizedError } from "../errors";
import { type PublicUser, toPublicUser } from "../users/user";
import type { UserRepository } from "../users/userRepository";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      /** Set by `authenticate` once the bearer token has been verified. */
      user?: PublicUser;
    }
  }
}

const BEARER_PREFIX = "Bearer ";

/**
 * Requires a valid `Authorization: Bearer <jwt>` header and loads the user
 * it names. The user is re-read from the database on every request, so a
 * deleted account or a changed role takes effect immediately rather than
 * when the token expires.
 */
export function authenticate(tokens: TokenService, users: UserRepository): RequestHandler {
  return (req, _res, next) => {
    const header = req.get("authorization");
    if (header === undefined) throw new UnauthorizedError();

    const invalid = () =>
      new UnauthorizedError("Your session is invalid or has expired.", "INVALID_TOKEN");
    if (!header.startsWith(BEARER_PREFIX)) throw invalid();

    const payload = tokens.verify(header.slice(BEARER_PREFIX.length).trim());
    const user = payload && users.findById(payload.userId);
    if (!user) throw invalid();

    req.user = toPublicUser(user);
    next();
  };
}

/** Allows admins only. Must run after `authenticate`. */
export const requireAdmin: RequestHandler = (req, _res, next) => {
  if (currentUser(req).role !== "admin") {
    throw new ForbiddenError("Only administrators can do this.");
  }
  next();
};

/** The authenticated user of a request that has passed `authenticate`. */
export function currentUser(req: Request): PublicUser {
  if (!req.user) throw new UnauthorizedError();
  return req.user;
}
