import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import {
  bearer,
  createEvent,
  createTestContext,
  type EventBody,
  registerAdmin,
  registerUser,
  type Session,
  type TestContext,
} from "../helpers";

describe("GET /api/events/search", () => {
  let ctx: TestContext;
  let user: Session;
  const search = (query: Record<string, string>) =>
    request(ctx.app).get("/api/events/search").query(query).set("Authorization", bearer(user));
  const codes = (body: EventBody[]) => body.map((event) => event.code);

  beforeEach(async () => {
    ctx = createTestContext();
    const admin = await registerAdmin(ctx);
    user = await registerUser(ctx);

    await createEvent(ctx, admin, {
      code: "ROCK-1",
      name: "Monsoon Rock Night",
      venue: "Phoenix Arena, Mumbai",
      category: "concert",
      startsAt: "2030-07-10T18:00:00.000Z",
      ticketPrice: 1500,
    });
    await createEvent(ctx, admin, {
      code: "JS-CONF",
      name: "JavaScript Summit",
      venue: "Convention Centre, Bengaluru",
      category: "conference",
      startsAt: "2030-08-20T04:00:00.000Z",
      ticketPrice: 4999.99,
    });
    await createEvent(ctx, admin, {
      code: "DERBY",
      name: "City Derby Final",
      venue: "Salt Lake Stadium, Kolkata",
      category: "sports",
      startsAt: "2030-09-05T13:30:00.000Z",
      ticketPrice: 300,
    });
    await createEvent(ctx, admin, {
      code: "ROCK-2",
      name: "Indie Rock Open Air",
      venue: "Seaside Lawns, Mumbai",
      category: "concert",
      startsAt: "2030-10-01T15:00:00.000Z",
      ticketPrice: 0,
    });
  });

  it("returns every event, soonest first, when no filter is given", async () => {
    const response = await search({});

    expect(response.status).toBe(200);
    expect(codes(response.body)).toEqual(["ROCK-1", "JS-CONF", "DERBY", "ROCK-2"]);
  });

  it("matches part of the name, ignoring case", async () => {
    const response = await search({ name: "rock" });

    expect(codes(response.body)).toEqual(["ROCK-1", "ROCK-2"]);
  });

  it("matches part of the venue, ignoring case", async () => {
    const response = await search({ venue: "MUMBAI" });

    expect(codes(response.body)).toEqual(["ROCK-1", "ROCK-2"]);
  });

  it("filters by category", async () => {
    const response = await search({ category: "sports" });

    expect(codes(response.body)).toEqual(["DERBY"]);
  });

  it("filters by a date range, including both ends", async () => {
    const response = await search({
      dateFrom: "2030-08-20T04:00:00.000Z",
      dateTo: "2030-09-05T13:30:00.000Z",
    });

    expect(codes(response.body)).toEqual(["JS-CONF", "DERBY"]);
  });

  it("accepts an open-ended date range", async () => {
    expect(codes((await search({ dateFrom: "2030-09-01T00:00:00Z" })).body)).toEqual([
      "DERBY",
      "ROCK-2",
    ]);
    expect(codes((await search({ dateTo: "2030-08-01T00:00:00Z" })).body)).toEqual(["ROCK-1"]);
  });

  it("filters by a price range, including both ends", async () => {
    const response = await search({ minPrice: "300", maxPrice: "1500" });

    expect(codes(response.body)).toEqual(["ROCK-1", "DERBY"]);
  });

  it("accepts an open-ended price range", async () => {
    expect(codes((await search({ maxPrice: "0" })).body)).toEqual(["ROCK-2"]);
    expect(codes((await search({ minPrice: "4999.99" })).body)).toEqual(["JS-CONF"]);
  });

  it("combines filters so that all of them must match", async () => {
    const response = await search({ name: "rock", venue: "mumbai", maxPrice: "100" });

    expect(codes(response.body)).toEqual(["ROCK-2"]);
  });

  it("includes events that have already started, unlike the upcoming list", async () => {
    ctx.setNow(new Date("2030-09-01T00:00:00.000Z"));

    const response = await search({ category: "concert" });

    expect(codes(response.body)).toEqual(["ROCK-1", "ROCK-2"]);
  });

  it("returns an empty list when nothing matches", async () => {
    const response = await search({ name: "opera" });

    expect(response.status).toBe(200);
    expect(response.body).toEqual([]);
  });

  it("treats % and _ in the search text literally", async () => {
    const response = await search({ name: "%" });

    expect(response.body).toEqual([]);
  });

  it.each([
    ["category", { category: "rave" }],
    ["dateFrom", { dateFrom: "yesterday" }],
    ["dateTo", { dateTo: "2030-13-45" }],
    ["minPrice", { minPrice: "cheap" }],
    ["maxPrice", { maxPrice: "-5" }],
  ])("rejects an invalid %s filter", async (field, query) => {
    const response = await search(query);

    expect(response.status).toBe(400);
    expect(response.body.error.details).toEqual([{ field, message: expect.any(String) }]);
  });

  it("rejects a range whose start is after its end", async () => {
    const dates = await search({
      dateFrom: "2030-09-01T00:00:00Z",
      dateTo: "2030-08-01T00:00:00Z",
    });
    const prices = await search({ minPrice: "500", maxPrice: "100" });

    expect(dates.status).toBe(400);
    expect(dates.body.error.details[0].field).toBe("dateTo");
    expect(prices.status).toBe(400);
    expect(prices.body.error.details[0].field).toBe("maxPrice");
  });

  it("requires authentication", async () => {
    const response = await request(ctx.app).get("/api/events/search");

    expect(response.status).toBe(401);
  });
});
