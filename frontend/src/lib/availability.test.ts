import { buildBooking, buildEvent, NOW } from "../test/factories";
import { availabilityOf, canCancel } from "./availability";

describe("availabilityOf", () => {
  it("is 'available' for an upcoming event with seats", () => {
    expect(availabilityOf(buildEvent({ seatsAvailable: 1 }), NOW)).toBe("available");
  });

  it("is 'sold-out' for an upcoming event without seats", () => {
    expect(availabilityOf(buildEvent({ seatsAvailable: 0 }), NOW)).toBe("sold-out");
  });

  it("is 'started' once the start time has passed", () => {
    const event = buildEvent({ startsAt: "2030-06-01T09:59:59.000Z" });

    expect(availabilityOf(event, NOW)).toBe("started");
  });

  it("is 'started' at the exact start time, matching the backend rule", () => {
    expect(availabilityOf(buildEvent({ startsAt: NOW.toISOString() }), NOW)).toBe("started");
  });

  it("reports 'started' rather than 'sold-out' when both are true", () => {
    const event = buildEvent({ startsAt: "2030-05-01T00:00:00.000Z", seatsAvailable: 0 });

    expect(availabilityOf(event, NOW)).toBe("started");
  });
});

describe("canCancel", () => {
  it("allows cancelling a confirmed booking for an upcoming event", () => {
    expect(canCancel(buildBooking(), NOW)).toBe(true);
  });

  it("does not allow cancelling a booking that is already cancelled", () => {
    expect(canCancel(buildBooking({ status: "cancelled" }), NOW)).toBe(false);
  });

  it("does not allow cancelling once the event has started", () => {
    const booking = buildBooking({ event: buildEvent({ startsAt: NOW.toISOString() }) });

    expect(canCancel(booking, NOW)).toBe(false);
  });
});
