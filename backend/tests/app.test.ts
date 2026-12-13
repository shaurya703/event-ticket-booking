import request from "supertest";
import { describe, expect, it } from "vitest";
import { createTestContext } from "./helpers";

describe("application shell", () => {
  it("reports that it is healthy", async () => {
    const { app } = createTestContext();

    const response = await request(app).get("/api/health");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: "ok" });
  });

  it("answers unknown routes with a JSON 404", async () => {
    const { app } = createTestContext();

    const response = await request(app).get("/api/does-not-exist");

    expect(response.status).toBe(404);
    expect(response.body.error).toMatchObject({
      code: "NOT_FOUND",
      message: expect.stringContaining("/api/does-not-exist"),
    });
  });

  it("answers a malformed JSON body with a 400 instead of crashing", async () => {
    const { app } = createTestContext();

    const response = await request(app)
      .post("/api/auth/register")
      .set("Content-Type", "application/json")
      .send("{ not json");

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("INVALID_JSON");
  });
});
