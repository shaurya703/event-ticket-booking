import { Router } from "express";
import { toEventDto } from "./event";
import type { EventRepository } from "./eventRepository";

export function createEventRouter(events: EventRepository): Router {
  const router = Router();

  router.get("/", (_req, res) => {
    res.json(events.list().map(toEventDto));
  });

  return router;
}
