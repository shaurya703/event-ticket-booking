import { Router } from "express";
import { requireAdmin } from "../middleware/authenticate";
import { idParamsSchema, validate } from "../validation";
import { toEventDto } from "./event";
import {
  addSeatsSchema,
  createEventSchema,
  searchEventsSchema,
  updateEventSchema,
} from "./eventSchemas";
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

  router.put("/:id", requireAdmin, (req, res) => {
    const { id } = validate(idParamsSchema, req.params);
    const input = validate(updateEventSchema, req.body);
    res.json(toEventDto(events.update(id, input)));
  });

  router.post("/:id/add-seats", requireAdmin, (req, res) => {
    const { id } = validate(idParamsSchema, req.params);
    const { seats } = validate(addSeatsSchema, req.body);
    res.json(toEventDto(events.addSeats(id, seats)));
  });

  router.delete("/:id", requireAdmin, (req, res) => {
    const { id } = validate(idParamsSchema, req.params);
    events.delete(id);
    res.status(204).end();
  });

  return router;
}
