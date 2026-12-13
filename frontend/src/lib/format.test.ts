import { formatDateTime, formatPrice, seatsLabel, ticketsLabel, toDateTimeLocalValue } from "./format";

describe("formatPrice", () => {
  it("formats an amount in the configured currency", () => {
    expect(formatPrice(1499.5)).toBe("₹1,499.50");
  });

  it("drops the decimals from whole amounts", () => {
    expect(formatPrice(600)).toBe("₹600");
  });

  it("says 'Free' for zero", () => {
    expect(formatPrice(0)).toBe("Free");
  });
});

describe("seatsLabel", () => {
  it.each([
    [0, "Sold out"],
    [1, "1 seat left"],
    [12, "12 seats left"],
    [2400, "2,400 seats left"],
  ])("describes %i seats as '%s'", (seats, label) => {
    expect(seatsLabel(seats)).toBe(label);
  });
});

describe("ticketsLabel", () => {
  it("uses the singular for one ticket", () => {
    expect(ticketsLabel(1)).toBe("1 ticket");
    expect(ticketsLabel(3)).toBe("3 tickets");
  });
});

describe("formatDateTime", () => {
  it("shows weekday, date and time in the viewer's time zone", () => {
    // The test environment runs in UTC (see vite.config.ts).
    const text = formatDateTime("2030-07-01T18:30:00.000Z");

    expect(text).toContain("Mon");
    expect(text).toContain("1 Jul 2030");
    expect(text).toMatch(/6:30\s?pm/i);
  });
});

describe("toDateTimeLocalValue", () => {
  it("turns an ISO instant into the value a datetime-local input expects", () => {
    expect(toDateTimeLocalValue("2030-07-01T18:30:00.000Z")).toBe("2030-07-01T18:30");
  });
});
