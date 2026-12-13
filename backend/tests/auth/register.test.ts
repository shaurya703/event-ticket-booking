import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { createTestContext, type TestContext } from "../helpers";

const validUser = {
  name: "Asha Rao",
  email: "asha@example.com",
  password: "correct-horse-9",
};

describe("POST /api/auth/register", () => {
  let ctx: TestContext;
  const register = (body: unknown) =>
    request(ctx.app).post("/api/auth/register").send(body as object);

  beforeEach(() => {
    ctx = createTestContext();
  });

  it("creates a user and returns it with a token", async () => {
    const response = await register(validUser);

    expect(response.status).toBe(201);
    expect(response.body.user).toEqual({
      id: expect.any(Number),
      name: "Asha Rao",
      email: "asha@example.com",
      role: "user",
    });
    expect(response.body.token).toEqual(expect.any(String));
  });

  it("never stores or returns the plain password", async () => {
    const response = await register(validUser);

    const row = ctx.db
      .prepare("SELECT password_hash FROM users WHERE email = ?")
      .get(validUser.email) as { password_hash: string };

    expect(row.password_hash).not.toContain(validUser.password);
    expect(JSON.stringify(response.body)).not.toContain(validUser.password);
    expect(JSON.stringify(response.body)).not.toContain(row.password_hash);
  });

  it("stores the email trimmed and in lower case", async () => {
    const response = await register({ ...validUser, email: "  Asha@Example.COM " });

    expect(response.status).toBe(201);
    expect(response.body.user.email).toBe("asha@example.com");
  });

  it("rejects an email that is already registered, ignoring case", async () => {
    await register(validUser);

    const response = await register({ ...validUser, email: "ASHA@example.com" });

    expect(response.status).toBe(409);
    expect(response.body.error).toMatchObject({
      code: "EMAIL_TAKEN",
      message: "An account with this email already exists.",
    });
  });

  it("always registers ordinary users, whatever role the body asks for", async () => {
    const response = await register({ ...validUser, role: "admin" });

    expect(response.status).toBe(201);
    expect(response.body.user.role).toBe("user");
  });

  it.each([
    ["name", { ...validUser, name: "   " }],
    ["email", { ...validUser, email: "not-an-email" }],
    ["password", { ...validUser, password: "short" }],
  ])("rejects an invalid %s and names the field", async (field, body) => {
    const response = await register(body);

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(response.body.error.details).toEqual([
      { field, message: expect.any(String) },
    ]);
  });

  it("reports every missing field at once", async () => {
    const response = await register({});

    expect(response.status).toBe(400);
    const fields = response.body.error.details.map((d: { field: string }) => d.field);
    expect(fields.sort()).toEqual(["email", "name", "password"]);
  });

  it("does not create a user when validation fails", async () => {
    await register({ ...validUser, password: "short" });

    const { count } = ctx.db.prepare("SELECT COUNT(*) AS count FROM users").get() as {
      count: number;
    };
    expect(count).toBe(0);
  });
});
