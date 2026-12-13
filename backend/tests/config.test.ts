import { describe, expect, it } from "vitest";
import { loadConfig } from "../src/config";

describe("loadConfig", () => {
  it("has working defaults for local development", () => {
    expect(loadConfig({})).toEqual({
      port: 4000,
      databaseFile: "./data/tickets.db",
      jwtSecret: expect.any(String),
      jwtExpiresIn: "12h",
      passwordHashRounds: 10,
      corsOrigin: "http://localhost:5173",
    });
  });

  it("reads every setting from the environment", () => {
    const config = loadConfig({
      PORT: "8080",
      DATABASE_FILE: "/var/data/app.db",
      JWT_SECRET: "a-long-random-secret",
      JWT_EXPIRES_IN: "1h",
      PASSWORD_HASH_ROUNDS: "12",
      CORS_ORIGIN: "https://tickets.example.com",
    });

    expect(config).toEqual({
      port: 8080,
      databaseFile: "/var/data/app.db",
      jwtSecret: "a-long-random-secret",
      jwtExpiresIn: "1h",
      passwordHashRounds: 12,
      corsOrigin: "https://tickets.example.com",
    });
  });

  it("refuses to start in production without a JWT secret", () => {
    expect(() => loadConfig({ NODE_ENV: "production" })).toThrow(/JWT_SECRET/);
  });

  it("starts in production when a JWT secret is set", () => {
    const config = loadConfig({ NODE_ENV: "production", JWT_SECRET: "a-long-random-secret" });

    expect(config.jwtSecret).toBe("a-long-random-secret");
  });

  it.each([
    ["PORT", "eighty"],
    ["PORT", "-1"],
    ["PASSWORD_HASH_ROUNDS", "2.5"],
  ])("rejects an invalid %s (%s)", (name, value) => {
    expect(() => loadConfig({ [name]: value })).toThrow(new RegExp(name));
  });
});
