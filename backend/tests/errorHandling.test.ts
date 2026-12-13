import request from "supertest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createTestContext } from "./helpers";

describe("unexpected errors", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("answers 500 without leaking internals, and logs the cause", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const ctx = createTestContext();
    ctx.db.close(); // every query now throws

    const response = await request(ctx.app)
      .post("/api/auth/login")
      .send({ email: "asha@example.com", password: "whatever-1" });

    expect(response.status).toBe(500);
    expect(response.body).toEqual({
      error: { code: "INTERNAL_ERROR", message: "Something went wrong. Please try again." },
    });
    expect(log).toHaveBeenCalledOnce();
  });
});
