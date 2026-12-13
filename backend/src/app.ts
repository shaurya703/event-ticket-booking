import cors from "cors";
import express, { type Express } from "express";
import { createAuthRouter } from "./auth/authRoutes";
import { AuthService } from "./auth/authService";
import { createBcryptHasher } from "./auth/passwordHasher";
import { createJwtTokenService } from "./auth/tokenService";
import type { Clock } from "./clock";
import type { AppConfig } from "./config";
import type { Db } from "./db/database";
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

  const app = express();
  app.use(cors({ origin: config.corsOrigin }));
  app.use(express.json());

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  app.use("/api/auth", createAuthRouter(authService));

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
