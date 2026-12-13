import { NOW } from "../test/factories";
import { EMPTY_FILTERS, hasActiveFilters, toSearchQuery } from "./filters";

describe("hasActiveFilters", () => {
  it("is false when nothing is filled in", () => {
    expect(hasActiveFilters(EMPTY_FILTERS)).toBe(false);
    expect(hasActiveFilters({ ...EMPTY_FILTERS, name: "   " })).toBe(false);
  });

  it("is true as soon as one filter has a value", () => {
    expect(hasActiveFilters({ ...EMPTY_FILTERS, category: "sports" })).toBe(true);
  });
});

describe("toSearchQuery", () => {
  it("only shows upcoming events when no start date is chosen", () => {
    expect(toSearchQuery(EMPTY_FILTERS, NOW)).toEqual({ dateFrom: NOW.toISOString() });
  });

  it("trims text and leaves out blank filters", () => {
    const query = toSearchQuery({ ...EMPTY_FILTERS, name: "  rock ", venue: " " }, NOW);

    expect(query).toEqual({ name: "rock", dateFrom: NOW.toISOString() });
  });

  it("passes category and prices through", () => {
    const query = toSearchQuery(
      { ...EMPTY_FILTERS, category: "concert", minPrice: "100", maxPrice: "2500.50" },
      NOW,
    );

    expect(query).toMatchObject({ category: "concert", minPrice: "100", maxPrice: "2500.50" });
  });

  it("turns the chosen days into the start and end of those days", () => {
    const query = toSearchQuery(
      { ...EMPTY_FILTERS, dateFrom: "2030-07-01", dateTo: "2030-07-31" },
      NOW,
    );

    expect(query.dateFrom).toBe("2030-07-01T00:00:00.000Z");
    expect(query.dateTo).toBe("2030-07-31T23:59:59.999Z");
  });

  it("never reaches into the past, even if an earlier start date is chosen", () => {
    const query = toSearchQuery({ ...EMPTY_FILTERS, dateFrom: "2030-01-01" }, NOW);

    expect(query.dateFrom).toBe(NOW.toISOString());
  });
});
