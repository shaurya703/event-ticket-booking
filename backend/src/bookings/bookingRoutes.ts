import { Router } from "express";
import { currentUser } from "../middleware/authenticate";
import { idParamsSchema, validate } from "../validation";
import { toBookingDto } from "./booking";
import { bookTicketsSchema } from "./bookingSchemas";
import type { BookingService } from "./bookingService";

/** Booking routes that hang off an event: mounted under /api/events. */
export function createEventBookingRouter(bookings: BookingService): Router {
  const router = Router();

  router.post("/:id/book", (req, res) => {
    const { id: eventId } = validate(idParamsSchema, req.params);
    const { tickets } = validate(bookTicketsSchema, req.body);
    const booking = bookings.book(currentUser(req).id, eventId, tickets);
    res.status(201).json(toBookingDto(booking));
  });

  return router;
}

/** Routes under /api/bookings: a user's own bookings. */
export function createBookingRouter(bookings: BookingService): Router {
  const router = Router();

  router.get("/me", (req, res) => {
    res.json(bookings.listForUser(currentUser(req).id).map(toBookingDto));
  });

  router.post("/:id/cancel", (req, res) => {
    const { id: bookingId } = validate(idParamsSchema, req.params);
    res.json(toBookingDto(bookings.cancel(currentUser(req).id, bookingId)));
  });

  return router;
}
