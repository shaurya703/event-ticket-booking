import cors from "cors";
import express, { type Express } from "express";
import type { Clock } from "./clock";
import type { AppConfig } from "./config";
import type { Db } from "./db/database";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler";

export interface AppDependencies {
  db: Db;
  clock: Clock;
  config: AppConfig;
}

/**
 * Composition root: builds the Express app from its dependencies. Nothing
 * here listens on a port, so tests can drive the app in-process.
 */
export function createApp(_deps: AppDependencies): Express {
  const app = express();
  app.use(cors({ origin: _deps.config.corsOrigin }));
  app.use(express.json());

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
