import { Router } from "express";
import { requireAdmin } from "../middleware/authenticate";
import { validate } from "../validation";
import { toEventDto } from "./event";
import { createEventSchema, searchEventsSchema } from "./eventSchemas";
import type { EventService } from "./eventService";

/** Routes under /api/events. Every route already requires authentication. */
export function createEventRouter(events: EventService): Router {
  const router = Router();

  router.get("/", (_req, res) => {
    res.json(events.listUpcoming().map(toEventDto));
  });

  router.get("/search", (req, res) => {
    const filters = validate(searchEventsSchema, req.query);
    res.json(events.search(filters).map(toEventDto));
  });

  router.post("/", requireAdmin, (req, res) => {
    const input = validate(createEventSchema, req.body);
    res.status(201).json(toEventDto(events.create(input)));
  });

  return router;
}
