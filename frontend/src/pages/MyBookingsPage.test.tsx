import { screen, waitFor, within } from "@testing-library/react";
import { type Api, ApiError } from "../api/client";
import { buildBooking, buildEvent, userSession } from "../test/factories";
import { renderApp } from "../test/render";

const upcoming = buildBooking({ id: 10, tickets: 2, totalPrice: 2999 });
const cancelled = buildBooking({
  id: 11,
  status: "cancelled",
  cancelledAt: "2030-06-02T09:00:00.000Z",
  event: buildEvent({ id: 2, name: "City Derby Final" }),
});
const past = buildBooking({
  id: 12,
  event: buildEvent({ id: 3, name: "Last Year's Gala", startsAt: "2020-01-01T18:00:00.000Z" }),
});

const openBookings = (api: Partial<Api>) =>
  renderApp({ route: "/bookings", session: userSession, api });
const bookingFor = (eventName: string) =>
  screen.getByRole("heading", { name: eventName }).closest("li") as HTMLElement;

describe("MyBookingsPage", () => {
  it("lists the user's bookings with tickets, total and status", async () => {
    openBookings({ myBookings: vi.fn(() => Promise.resolve([upcoming, cancelled])) });

    expect(await screen.findByRole("heading", { name: "My bookings" })).toBeInTheDocument();
    const first = within(await waitFor(() => bookingFor("Monsoon Rock Night")));
    expect(first.getByText("2 tickets")).toBeInTheDocument();
    expect(first.getByText("₹2,999")).toBeInTheDocument();
    expect(first.getByText("Confirmed")).toBeInTheDocument();
    expect(within(bookingFor("City Derby Final")).getByText("Cancelled")).toBeInTheDocument();
  });

  it("invites a user with no bookings to browse events", async () => {
    const { user } = openBookings({});

    expect(await screen.findByText("You have no bookings yet")).toBeInTheDocument();
    await user.click(screen.getByRole("link", { name: "Browse events" }));

    expect(await screen.findByRole("heading", { name: "Upcoming events" })).toBeInTheDocument();
  });

  it("offers Cancel only on bookings that can still be cancelled", async () => {
    openBookings({ myBookings: vi.fn(() => Promise.resolve([upcoming, cancelled, past])) });
    await screen.findByRole("heading", { name: "Monsoon Rock Night" });

    expect(
      within(bookingFor("Monsoon Rock Night")).getByRole("button", { name: "Cancel booking" }),
    ).toBeEnabled();
    expect(
      within(bookingFor("City Derby Final")).queryByRole("button", { name: "Cancel booking" }),
    ).not.toBeInTheDocument();
    expect(
      within(bookingFor("Last Year's Gala")).queryByRole("button", { name: "Cancel booking" }),
    ).not.toBeInTheDocument();
    expect(within(bookingFor("Last Year's Gala")).getByText("Event has started")).toBeInTheDocument();
  });

  it("cancels a booking after confirmation", async () => {
    const cancelBooking = vi.fn(() =>
      Promise.resolve({ ...upcoming, status: "cancelled" as const, cancelledAt: "2030-06-03T00:00:00.000Z" }),
    );
    const { user } = openBookings({
      myBookings: vi.fn(() => Promise.resolve([upcoming])),
      cancelBooking,
    });

    await user.click(await screen.findByRole("button", { name: "Cancel booking" }));
    const dialog = screen.getByRole("dialog", { name: "Cancel this booking?" });
    await user.click(within(dialog).getByRole("button", { name: "Yes, cancel booking" }));

    expect(await screen.findByText("Cancelled")).toBeInTheDocument();
    expect(cancelBooking).toHaveBeenCalledWith(10);
    expect(screen.queryByRole("button", { name: "Cancel booking" })).not.toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("keeps the booking when the user changes their mind", async () => {
    const cancelBooking = vi.fn();
    const { user } = openBookings({
      myBookings: vi.fn(() => Promise.resolve([upcoming])),
      cancelBooking,
    });

    await user.click(await screen.findByRole("button", { name: "Cancel booking" }));
    await user.click(screen.getByRole("button", { name: "Keep booking" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(cancelBooking).not.toHaveBeenCalled();
    expect(screen.getByText("Confirmed")).toBeInTheDocument();
  });

  it("shows the server's reason when cancelling is refused", async () => {
    const cancelBooking = vi.fn(() =>
      Promise.reject(
        new ApiError(
          409,
          "EVENT_ALREADY_STARTED",
          "This event has already started, so the booking can no longer be cancelled.",
        ),
      ),
    );
    const { user } = openBookings({
      myBookings: vi.fn(() => Promise.resolve([upcoming])),
      cancelBooking,
    });

    await user.click(await screen.findByRole("button", { name: "Cancel booking" }));
    await user.click(screen.getByRole("button", { name: "Yes, cancel booking" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("can no longer be cancelled");
    expect(screen.getByText("Confirmed")).toBeInTheDocument();
  });

  it("offers a retry when loading fails", async () => {
    const myBookings = vi
      .fn()
      .mockRejectedValueOnce(new ApiError(0, "NETWORK_ERROR", "Could not reach the server."))
      .mockResolvedValueOnce([upcoming]);
    const { user } = openBookings({ myBookings });

    await user.click(await screen.findByRole("button", { name: "Try again" }));

    expect(await screen.findByRole("heading", { name: "Monsoon Rock Night" })).toBeInTheDocument();
  });
});
