import jwt from "jsonwebtoken";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import {
  bearer,
  createTestContext,
  registerUser,
  TEST_CONFIG,
  type TestContext,
} from "../helpers";

describe("protected endpoints", () => {
  let ctx: TestContext;
  const getEvents = (authorization?: string) => {
    const req = request(ctx.app).get("/api/events");
    return authorization === undefined ? req : req.set("Authorization", authorization);
  };

  beforeEach(() => {
    ctx = createTestContext();
  });

  it("lets a request with a valid token through", async () => {
    const session = await registerUser(ctx);

    const response = await getEvents(bearer(session));

    expect(response.status).toBe(200);
    expect(response.body).toEqual([]);
  });

  it("rejects a request without a token", async () => {
    const response = await getEvents();

    expect(response.status).toBe(401);
    expect(response.body.error).toEqual({
      code: "UNAUTHORIZED",
      message: "Authentication is required.",
    });
  });

  it.each([
    ["a header that is not a Bearer token", "Basic abc123"],
    ["a token that is not a JWT", "Bearer not-a-token"],
    [
      "a token signed with another secret",
      `Bearer ${jwt.sign({ role: "admin" }, "someone-elses-secret", { subject: "1" })}`,
    ],
  ])("rejects %s", async (_label, authorization) => {
    const response = await getEvents(authorization);

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("INVALID_TOKEN");
  });

  it("rejects an expired token", async () => {
    const session = await registerUser(ctx);
    const expired = jwt.sign({ role: "user" }, TEST_CONFIG.jwtSecret, {
      subject: String(session.user.id),
      expiresIn: -60,
    });

    const response = await getEvents(`Bearer ${expired}`);

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("INVALID_TOKEN");
  });

  it("rejects a token whose user no longer exists", async () => {
    const session = await registerUser(ctx);
    ctx.db.prepare("DELETE FROM users WHERE id = ?").run(session.user.id);

    const response = await getEvents(bearer(session));

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("INVALID_TOKEN");
  });
});
