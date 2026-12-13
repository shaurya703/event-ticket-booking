import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { createTestContext, type TestContext } from "../helpers";

const credentials = { email: "asha@example.com", password: "correct-horse-9" };

describe("POST /api/auth/login", () => {
  let ctx: TestContext;
  const login = (body: unknown) =>
    request(ctx.app).post("/api/auth/login").send(body as object);

  beforeEach(async () => {
    ctx = createTestContext();
    await request(ctx.app)
      .post("/api/auth/register")
      .send({ name: "Asha Rao", ...credentials });
  });

  it("returns the user and a token for correct credentials", async () => {
    const response = await login(credentials);

    expect(response.status).toBe(200);
    expect(response.body.user).toEqual({
      id: expect.any(Number),
      name: "Asha Rao",
      email: "asha@example.com",
      role: "user",
    });
    expect(response.body.token).toEqual(expect.any(String));
  });

  it("accepts the email in any letter case", async () => {
    const response = await login({ ...credentials, email: "Asha@Example.com" });

    expect(response.status).toBe(200);
  });

  it("rejects a wrong password", async () => {
    const response = await login({ ...credentials, password: "wrong-password" });

    expect(response.status).toBe(401);
    expect(response.body.error).toEqual({
      code: "INVALID_CREDENTIALS",
      message: "Incorrect email or password.",
    });
    expect(response.body.token).toBeUndefined();
  });

  it("gives an unknown email the same answer as a wrong password", async () => {
    const response = await login({ ...credentials, email: "nobody@example.com" });

    expect(response.status).toBe(401);
    expect(response.body.error).toEqual({
      code: "INVALID_CREDENTIALS",
      message: "Incorrect email or password.",
    });
  });

  it("rejects a request without credentials", async () => {
    const response = await login({});

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });
});
