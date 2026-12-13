import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { type Api, ApiError } from "../api/client";
import { adminSession, buildEvent } from "../test/factories";
import { renderApp } from "../test/render";

const rock = buildEvent({ id: 1, code: "ROCK-001", name: "Monsoon Rock Night", seatsAvailable: 10 });
const derby = buildEvent({ id: 2, code: "DERBY", name: "City Derby Final", category: "sports" });

const openAdmin = (api: Partial<Api> = {}) =>
  renderApp({
    route: "/admin",
    session: adminSession,
    api: { searchEvents: vi.fn(() => Promise.resolve([rock, derby])), ...api },
  });
const rowFor = (code: string) => screen.getByRole("row", { name: new RegExp(code) });

describe("AdminEventsPage", () => {
  it("lists every event, past and upcoming, with its code and seats", async () => {
    const { api } = openAdmin();

    expect(await screen.findByRole("heading", { name: "Manage events" })).toBeInTheDocument();
    const row = within(await waitFor(() => rowFor("ROCK-001")));
    expect(row.getByText("Monsoon Rock Night")).toBeInTheDocument();
    expect(row.getByText("10")).toBeInTheDocument();
    expect(rowFor("DERBY")).toBeInTheDocument();
    expect(api.searchEvents).toHaveBeenCalledWith({});
  });

  it("creates an event from the form", async () => {
    const created = buildEvent({ id: 3, code: "JAZZ-9", name: "Late Night Jazz" });
    const createEvent = vi.fn(() => Promise.resolve(created));
    const { user } = openAdmin({ createEvent });
    await screen.findByRole("row", { name: /ROCK-001/ });

    await user.click(screen.getByRole("button", { name: "New event" }));
    const dialog = within(screen.getByRole("dialog", { name: "New event" }));
    await user.type(dialog.getByLabelText("Event code"), "jazz-9");
    await user.type(dialog.getByLabelText("Name"), "Late Night Jazz");
    await user.type(dialog.getByLabelText("Venue"), "Blue Room, Pune");
    await user.selectOptions(dialog.getByLabelText("Category"), "festival");
    fireEvent.change(dialog.getByLabelText("Date and time"), {
      target: { value: "2030-12-24T20:00" },
    });
    await user.type(dialog.getByLabelText("Ticket price"), "799.50");
    await user.type(dialog.getByLabelText("Seats available"), "120");
    await user.click(dialog.getByRole("button", { name: "Create event" }));

    expect(await screen.findByRole("row", { name: /JAZZ-9/ })).toBeInTheDocument();
    expect(createEvent).toHaveBeenCalledWith({
      code: "jazz-9",
      name: "Late Night Jazz",
      venue: "Blue Room, Pune",
      category: "festival",
      startsAt: "2030-12-24T20:00:00.000Z",
      ticketPrice: 799.5,
      seatsAvailable: 120,
    });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("shows a duplicate event code as an error on the code field", async () => {
    const createEvent = vi.fn(() =>
      Promise.reject(
        new ApiError(409, "EVENT_CODE_TAKEN", 'Another event already uses the code "ROCK-001".'),
      ),
    );
    const { user } = openAdmin({ createEvent });
    await screen.findByRole("row", { name: /ROCK-001/ });

    await user.click(screen.getByRole("button", { name: "New event" }));
    const dialog = within(screen.getByRole("dialog", { name: "New event" }));
    await user.type(dialog.getByLabelText("Event code"), "ROCK-001");
    await user.type(dialog.getByLabelText("Name"), "Copycat");
    await user.type(dialog.getByLabelText("Venue"), "Somewhere");
    fireEvent.change(dialog.getByLabelText("Date and time"), {
      target: { value: "2030-12-24T20:00" },
    });
    await user.type(dialog.getByLabelText("Ticket price"), "10");
    await user.type(dialog.getByLabelText("Seats available"), "5");
    await user.click(dialog.getByRole("button", { name: "Create event" }));

    expect(
      await dialog.findByText('Another event already uses the code "ROCK-001".'),
    ).toBeInTheDocument();
    expect(dialog.getByLabelText("Event code")).toBeInvalid();
  });

  it("shows the server's validation messages next to their fields", async () => {
    const createEvent = vi.fn(() =>
      Promise.reject(
        new ApiError(400, "VALIDATION_ERROR", "Some of the submitted values are invalid.", {
          startsAt: "The event must start in the future.",
        }),
      ),
    );
    const { user } = openAdmin({ createEvent });
    await screen.findByRole("row", { name: /ROCK-001/ });

    await user.click(screen.getByRole("button", { name: "New event" }));
    const dialog = within(screen.getByRole("dialog", { name: "New event" }));
    await user.type(dialog.getByLabelText("Event code"), "OLD-1");
    await user.type(dialog.getByLabelText("Name"), "Old News");
    await user.type(dialog.getByLabelText("Venue"), "Somewhere");
    fireEvent.change(dialog.getByLabelText("Date and time"), {
      target: { value: "2020-01-01T10:00" },
    });
    await user.type(dialog.getByLabelText("Ticket price"), "10");
    await user.type(dialog.getByLabelText("Seats available"), "5");
    await user.click(dialog.getByRole("button", { name: "Create event" }));

    expect(await dialog.findByText("The event must start in the future.")).toBeInTheDocument();
    expect(dialog.getByLabelText("Date and time")).toBeInvalid();
  });

  it("edits an event, starting from its current details", async () => {
    const updated = { ...rock, name: "Monsoon Rock Night II", ticketPrice: 1800 };
    const updateEvent = vi.fn(() => Promise.resolve(updated));
    const { user } = openAdmin({ updateEvent });

    await user.click(await screen.findByRole("button", { name: "Edit Monsoon Rock Night" }));
    const dialog = within(screen.getByRole("dialog", { name: "Edit event" }));
    expect(dialog.getByLabelText("Event code")).toHaveValue("ROCK-001");
    expect(dialog.getByLabelText("Date and time")).toHaveValue("2030-07-01T18:30");
    expect(dialog.queryByLabelText("Seats available")).not.toBeInTheDocument();

    await user.clear(dialog.getByLabelText("Name"));
    await user.type(dialog.getByLabelText("Name"), "Monsoon Rock Night II");
    await user.clear(dialog.getByLabelText("Ticket price"));
    await user.type(dialog.getByLabelText("Ticket price"), "1800");
    await user.click(dialog.getByRole("button", { name: "Save changes" }));

    expect(await screen.findByText("Monsoon Rock Night II")).toBeInTheDocument();
    expect(updateEvent).toHaveBeenCalledWith(1, {
      code: "ROCK-001",
      name: "Monsoon Rock Night II",
      venue: "Phoenix Arena, Mumbai",
      category: "concert",
      startsAt: "2030-07-01T18:30:00.000Z",
      ticketPrice: 1800,
    });
  });

  it("adds seats to an event", async () => {
    const addSeats = vi.fn(() => Promise.resolve({ ...rock, seatsAvailable: 60 }));
    const { user } = openAdmin({ addSeats });

    await user.click(await screen.findByRole("button", { name: "Add seats to Monsoon Rock Night" }));
    const dialog = within(screen.getByRole("dialog", { name: "Add seats" }));
    await user.type(dialog.getByLabelText("Seats to add"), "50");
    await user.click(dialog.getByRole("button", { name: "Add seats" }));

    await waitFor(() => expect(within(rowFor("ROCK-001")).getByText("60")).toBeInTheDocument());
    expect(addSeats).toHaveBeenCalledWith(1, 50);
  });

  it("does not send an invalid number of seats", async () => {
    const addSeats = vi.fn();
    const { user } = openAdmin({ addSeats });

    await user.click(await screen.findByRole("button", { name: "Add seats to Monsoon Rock Night" }));
    const dialog = within(screen.getByRole("dialog", { name: "Add seats" }));
    await user.type(dialog.getByLabelText("Seats to add"), "0");
    await user.click(dialog.getByRole("button", { name: "Add seats" }));

    expect(await dialog.findByText("Enter a whole number of at least 1.")).toBeInTheDocument();
    expect(addSeats).not.toHaveBeenCalled();
  });

  it("deletes an event after confirmation", async () => {
    const deleteEvent = vi.fn(() => Promise.resolve());
    const { user } = openAdmin({ deleteEvent });

    await user.click(await screen.findByRole("button", { name: "Delete Monsoon Rock Night" }));
    const dialog = within(screen.getByRole("dialog", { name: "Delete this event?" }));
    await user.click(dialog.getByRole("button", { name: "Yes, delete event" }));

    await waitFor(() =>
      expect(screen.queryByRole("row", { name: /ROCK-001/ })).not.toBeInTheDocument(),
    );
    expect(deleteEvent).toHaveBeenCalledWith(1);
    expect(rowFor("DERBY")).toBeInTheDocument();
  });

  it("explains why an event with bookings cannot be deleted", async () => {
    const deleteEvent = vi.fn(() =>
      Promise.reject(
        new ApiError(
          409,
          "EVENT_HAS_BOOKINGS",
          "This event has confirmed bookings and cannot be deleted.",
        ),
      ),
    );
    const { user } = openAdmin({ deleteEvent });

    await user.click(await screen.findByRole("button", { name: "Delete Monsoon Rock Night" }));
    await user.click(screen.getByRole("button", { name: "Yes, delete event" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "This event has confirmed bookings and cannot be deleted.",
    );
    expect(rowFor("ROCK-001")).toBeInTheDocument();
  });

  it("says so when there are no events yet", async () => {
    openAdmin({ searchEvents: vi.fn(() => Promise.resolve([])) });

    expect(await screen.findByText("No events yet")).toBeInTheDocument();
  });
});
