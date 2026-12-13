import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { type Api, ApiError } from "../api/client";
import { buildBooking, buildEvent, userSession } from "../test/factories";
import { renderApp } from "../test/render";

const rock = buildEvent({ id: 1, name: "Monsoon Rock Night", seatsAvailable: 10 });
const derby = buildEvent({ id: 2, code: "DERBY", name: "City Derby Final", category: "sports" });

const openEvents = (api: Partial<Api>) => renderApp({ route: "/", session: userSession, api });

describe("EventsPage", () => {
  it("lists the upcoming events", async () => {
    const listEvents = vi.fn(() => Promise.resolve([rock, derby]));
    openEvents({ listEvents });

    expect(await screen.findByRole("heading", { name: "Monsoon Rock Night" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "City Derby Final" })).toBeInTheDocument();
    expect(listEvents).toHaveBeenCalledOnce();
  });

  it("says so when there are no upcoming events", async () => {
    openEvents({});

    expect(await screen.findByText("No upcoming events")).toBeInTheDocument();
  });

  it("offers a retry when loading fails", async () => {
    const listEvents = vi
      .fn()
      .mockRejectedValueOnce(new ApiError(0, "NETWORK_ERROR", "Could not reach the server."))
      .mockResolvedValueOnce([rock]);
    const { user } = openEvents({ listEvents });

    expect(await screen.findByRole("alert")).toHaveTextContent("Could not reach the server.");
    await user.click(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByRole("heading", { name: "Monsoon Rock Night" })).toBeInTheDocument();
  });

  describe("search and filters", () => {
    it("searches by name among upcoming events", async () => {
      const searchEvents = vi.fn(() => Promise.resolve([rock]));
      const { user } = openEvents({
        listEvents: vi.fn(() => Promise.resolve([rock, derby])),
        searchEvents,
      });
      await screen.findByRole("heading", { name: "City Derby Final" });

      await user.type(screen.getByLabelText("Search by name"), "rock");
      await user.click(screen.getByRole("button", { name: "Search" }));

      await waitFor(() =>
        expect(screen.queryByRole("heading", { name: "City Derby Final" })).not.toBeInTheDocument(),
      );
      expect(screen.getByRole("heading", { name: "Monsoon Rock Night" })).toBeInTheDocument();
      expect(searchEvents).toHaveBeenCalledWith({
        name: "rock",
        dateFrom: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/),
      });
    });

    it("filters by category", async () => {
      const searchEvents = vi.fn(() => Promise.resolve([derby]));
      const { user } = openEvents({ searchEvents });
      await screen.findByText("No upcoming events");

      await user.selectOptions(screen.getByLabelText("Category"), "sports");
      await user.click(screen.getByRole("button", { name: "Search" }));

      expect(await screen.findByRole("heading", { name: "City Derby Final" })).toBeInTheDocument();
      expect(searchEvents).toHaveBeenCalledWith(expect.objectContaining({ category: "sports" }));
    });

    it("filters by venue, date range and price range under 'More filters'", async () => {
      const searchEvents = vi.fn(() => Promise.resolve([]));
      const { user } = openEvents({ searchEvents });
      await screen.findByText("No upcoming events");

      expect(screen.queryByLabelText("Venue")).not.toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: "More filters" }));
      await user.type(screen.getByLabelText("Venue"), "Mumbai");
      fireEvent.change(screen.getByLabelText("From date"), { target: { value: "2031-01-01" } });
      fireEvent.change(screen.getByLabelText("To date"), { target: { value: "2031-01-31" } });
      await user.type(screen.getByLabelText("Min price"), "100");
      await user.type(screen.getByLabelText("Max price"), "2000");
      await user.click(screen.getByRole("button", { name: "Search" }));

      await waitFor(() =>
        expect(searchEvents).toHaveBeenCalledWith({
          venue: "Mumbai",
          dateFrom: "2031-01-01T00:00:00.000Z",
          dateTo: "2031-01-31T23:59:59.999Z",
          minPrice: "100",
          maxPrice: "2000",
        }),
      );
    });

    it("explains when no event matches and can clear the filters", async () => {
      const listEvents = vi.fn(() => Promise.resolve([rock]));
      const { user } = openEvents({ listEvents });
      await screen.findByRole("heading", { name: "Monsoon Rock Night" });

      await user.type(screen.getByLabelText("Search by name"), "opera");
      await user.click(screen.getByRole("button", { name: "Search" }));
      expect(await screen.findByText("No events match your filters")).toBeInTheDocument();

      await user.click(screen.getByRole("button", { name: "Clear filters" }));

      expect(await screen.findByRole("heading", { name: "Monsoon Rock Night" })).toBeInTheDocument();
      expect(screen.getByLabelText("Search by name")).toHaveValue("");
      expect(listEvents).toHaveBeenCalledTimes(2);
    });

    it("shows the server's message when a filter is rejected", async () => {
      const searchEvents = vi.fn(() =>
        Promise.reject(
          new ApiError(400, "VALIDATION_ERROR", "Some of the submitted values are invalid.", {
            maxPrice: "The maximum price must not be below the minimum price.",
          }),
        ),
      );
      const { user } = openEvents({ searchEvents });
      await screen.findByText("No upcoming events");

      await user.type(screen.getByLabelText("Search by name"), "x");
      await user.click(screen.getByRole("button", { name: "Search" }));

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "The maximum price must not be below the minimum price.",
      );
    });
  });

  describe("booking", () => {
    it("books tickets from an event card and updates the seats left", async () => {
      const booking = buildBooking({ tickets: 2, event: { ...rock, seatsAvailable: 8 } });
      const bookTickets = vi.fn(() => Promise.resolve(booking));
      const { user } = openEvents({ listEvents: vi.fn(() => Promise.resolve([rock])), bookTickets });

      await user.click(await screen.findByRole("button", { name: "Book tickets" }));
      const dialog = screen.getByRole("dialog", { name: "Book tickets" });
      await user.click(within(dialog).getByRole("button", { name: "More tickets" }));
      await user.click(within(dialog).getByRole("button", { name: "Confirm booking" }));

      expect(await screen.findByRole("status")).toHaveTextContent(
        "Booked 2 tickets for Monsoon Rock Night.",
      );
      expect(bookTickets).toHaveBeenCalledWith(1, 2);
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(screen.getByText("8 seats left")).toBeInTheDocument();
    });

    it("shows a sold-out event with booking disabled", async () => {
      openEvents({
        listEvents: vi.fn(() => Promise.resolve([{ ...rock, seatsAvailable: 0 }])),
      });

      expect(await screen.findByRole("button", { name: "Sold out" })).toBeDisabled();
    });

    it("disables booking for an event that has already started", async () => {
      const started = { ...rock, startsAt: "2020-01-01T00:00:00.000Z" };
      openEvents({ listEvents: vi.fn(() => Promise.resolve([started])) });

      expect(await screen.findByRole("button", { name: "Booking closed" })).toBeDisabled();
    });
  });
});
