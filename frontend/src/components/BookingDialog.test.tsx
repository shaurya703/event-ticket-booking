import { screen, waitFor } from "@testing-library/react";
import { ApiError } from "../api/client";
import { buildBooking, buildEvent } from "../test/factories";
import { renderWithProviders } from "../test/render";
import { BookingDialog } from "./BookingDialog";

const event = buildEvent({ id: 1, ticketPrice: 1499.5, seatsAvailable: 5 });

function setup(bookTickets = vi.fn(() => Promise.resolve(buildBooking({ tickets: 3 })))) {
  const onClose = vi.fn();
  const onBooked = vi.fn();
  const view = renderWithProviders(
    <BookingDialog event={event} onClose={onClose} onBooked={onBooked} />,
    { api: { bookTickets } },
  );
  const ticketsInput = () => screen.getByLabelText("Number of tickets");
  const setTickets = async (value: string) => {
    await view.user.clear(ticketsInput());
    if (value !== "") await view.user.type(ticketsInput(), value);
  };
  const confirm = () => view.user.click(screen.getByRole("button", { name: "Confirm booking" }));
  return { ...view, onClose, onBooked, bookTickets, ticketsInput, setTickets, confirm };
}

describe("BookingDialog", () => {
  it("opens as a dialog for the event, starting at one ticket", () => {
    const { ticketsInput } = setup();

    expect(screen.getByRole("dialog", { name: "Book tickets" })).toBeInTheDocument();
    expect(screen.getByText("Monsoon Rock Night")).toBeInTheDocument();
    expect(ticketsInput()).toHaveValue(1);
    expect(screen.getByTestId("booking-total")).toHaveTextContent("₹1,499.50");
  });

  it("updates the total as the number of tickets changes", async () => {
    const { setTickets } = setup();

    await setTickets("3");

    expect(screen.getByTestId("booking-total")).toHaveTextContent("₹4,498.50");
  });

  it("steps the count up and down within one and the seats available", async () => {
    const { user, ticketsInput } = setup();
    const fewer = screen.getByRole("button", { name: "Fewer tickets" });
    const more = screen.getByRole("button", { name: "More tickets" });

    expect(fewer).toBeDisabled();
    for (let i = 0; i < 4; i += 1) await user.click(more);

    expect(ticketsInput()).toHaveValue(5);
    expect(more).toBeDisabled();
    await user.click(fewer);
    expect(ticketsInput()).toHaveValue(4);
  });

  it("books the chosen number of tickets and reports the booking", async () => {
    const booking = buildBooking({ tickets: 3 });
    const { setTickets, confirm, bookTickets, onBooked } = setup(
      vi.fn(() => Promise.resolve(booking)),
    );

    await setTickets("3");
    await confirm();

    expect(bookTickets).toHaveBeenCalledWith(1, 3);
    await waitFor(() => expect(onBooked).toHaveBeenCalledWith(booking));
  });

  it.each([
    ["", "Enter a whole number of at least 1."],
    ["0", "Enter a whole number of at least 1."],
    ["1.5", "Enter a whole number of at least 1."],
    ["6", "Only 5 seats are available."],
  ])("does not send an invalid count (%j)", async (value, message) => {
    const { setTickets, confirm, bookTickets } = setup();

    await setTickets(value);
    await confirm();

    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(bookTickets).not.toHaveBeenCalled();
  });

  it("shows the server's reason when the booking is refused", async () => {
    const refused = new ApiError(409, "INSUFFICIENT_SEATS", "Only 1 seat is available for this event.");
    const { confirm, onBooked } = setup(vi.fn(() => Promise.reject(refused)));

    await confirm();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Only 1 seat is available for this event.",
    );
    expect(onBooked).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("closes without booking", async () => {
    const { user, onClose, bookTickets } = setup();

    await user.click(screen.getByRole("button", { name: "Close" }));

    expect(onClose).toHaveBeenCalledOnce();
    expect(bookTickets).not.toHaveBeenCalled();
  });

  it("closes when Escape is pressed", async () => {
    const { user, onClose } = setup();

    await user.keyboard("{Escape}");

    expect(onClose).toHaveBeenCalledOnce();
  });
});
