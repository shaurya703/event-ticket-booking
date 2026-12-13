import { NotFoundError } from "../errors";
import type { EventRecord } from "./event";
import type { EventRepository } from "./eventRepository";

/** Returns the event, or throws the API's standard "no such event" error. */
export function findEventOrThrow(events: EventRepository, id: number): EventRecord {
  const event = events.findById(id);
  if (!event) throw new NotFoundError("This event does not exist.", "EVENT_NOT_FOUND");
  return event;
}
