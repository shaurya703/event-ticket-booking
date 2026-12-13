import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { buildEvent, NOW } from "../test/factories";
import { EventCard } from "./EventCard";

describe("EventCard", () => {
  it("shows the event's name, venue, category, date, price and seats", () => {
    render(<EventCard event={buildEvent()} now={NOW} onBook={() => {}} />);

    expect(screen.getByRole("heading", { name: "Monsoon Rock Night" })).toBeInTheDocument();
    expect(screen.getByText("Phoenix Arena, Mumbai")).toBeInTheDocument();
    expect(screen.getByText("Concert")).toBeInTheDocument();
    expect(screen.getByText("₹1,499.50")).toBeInTheDocument();
    expect(screen.getByText("100 seats left")).toBeInTheDocument();
    expect(screen.getByText(/6:30\s?pm/i)).toBeInTheDocument();
  });

  it("lets the user start a booking", async () => {
    const event = buildEvent();
    const onBook = vi.fn();
    render(<EventCard event={event} now={NOW} onBook={onBook} />);

    await userEvent.click(screen.getByRole("button", { name: "Book tickets" }));

    expect(onBook).toHaveBeenCalledWith(event);
  });

  it("disables booking when the event is sold out", () => {
    render(<EventCard event={buildEvent({ seatsAvailable: 0 })} now={NOW} onBook={() => {}} />);

    expect(screen.getByRole("button", { name: "Sold out" })).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Book tickets" })).not.toBeInTheDocument();
  });

  it("disables booking when the event has already started", () => {
    const started = buildEvent({ startsAt: "2030-06-01T09:00:00.000Z" });
    render(<EventCard event={started} now={NOW} onBook={() => {}} />);

    expect(screen.getByRole("button", { name: "Booking closed" })).toBeDisabled();
    expect(screen.getByText("This event has started")).toBeInTheDocument();
  });
});
