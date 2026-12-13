import cors from "cors";
import express, { type Express } from "express";
import { createAuthRouter } from "./auth/authRoutes";
import { AuthService } from "./auth/authService";
import { createBcryptHasher } from "./auth/passwordHasher";
import { createJwtTokenService } from "./auth/tokenService";
import { BookingRepository } from "./bookings/bookingRepository";
import { createBookingRouter, createEventBookingRouter } from "./bookings/bookingRoutes";
import { BookingService } from "./bookings/bookingService";
import type { Clock } from "./clock";
import type { AppConfig } from "./config";
import type { Db } from "./db/database";
import { createTransactionRunner } from "./db/transaction";
import { EventRepository } from "./events/eventRepository";
import { createEventRouter } from "./events/eventRoutes";
import { EventService } from "./events/eventService";
import { authenticate } from "./middleware/authenticate";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler";
import { UserRepository } from "./users/userRepository";

export interface AppDependencies {
  db: Db;
  clock: Clock;
  config: AppConfig;
}

/**
 * Composition root: builds the Express app from its dependencies. Nothing
 * here listens on a port, so tests can drive the app in-process.
 */
export function createApp({ db, clock, config }: AppDependencies): Express {
  const users = new UserRepository(db);
  const tokens = createJwtTokenService(config.jwtSecret, config.jwtExpiresIn);
  const authService = new AuthService(
    users,
    createBcryptHasher(config.passwordHashRounds),
    tokens,
    clock,
  );

  const events = new EventRepository(db);
  const eventService = new EventService(events, clock);
  const bookingService = new BookingService(
    new BookingRepository(db),
    events,
    createTransactionRunner(db),
    clock,
  );
  const requireAuth = authenticate(tokens, users);

  const app = express();
  app.use(cors({ origin: config.corsOrigin }));
  app.use(express.json());

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  app.use("/api/auth", createAuthRouter(authService));
  app.use(
    "/api/events",
    requireAuth,
    createEventRouter(eventService),
    createEventBookingRouter(bookingService),
  );

  app.use("/api/bookings", requireAuth, createBookingRouter(bookingService));

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
