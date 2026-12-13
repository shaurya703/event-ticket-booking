/** Everything the application reads from its environment. */
export interface AppConfig {
  port: number;
  /** Path of the SQLite file, or ":memory:" in tests. */
  databaseFile: string;
  jwtSecret: string;
  /** Token lifetime in `jsonwebtoken` notation, e.g. "12h". */
  jwtExpiresIn: string;
  /** bcrypt cost factor. */
  passwordHashRounds: number;
  /** Origin allowed by CORS, or "*" for any. */
  corsOrigin: string;
}

type Environment = Record<string, string | undefined>;

/** Only for local development; production must provide its own secret. */
const DEVELOPMENT_JWT_SECRET = "development-only-secret-do-not-use-in-production";

function positiveInteger(env: Environment, name: string, fallback: number): number {
  const raw = env[name];
  if (raw === undefined || raw === "") return fallback;
  const value = Number(raw);
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error(`${name} must be a positive whole number, but was "${raw}".`);
  }
  return value;
}

/** Builds the configuration from environment variables, failing fast on bad values. */
export function loadConfig(env: Environment = process.env): AppConfig {
  const jwtSecret = env.JWT_SECRET || undefined;
  if (env.NODE_ENV === "production" && !jwtSecret) {
    throw new Error("JWT_SECRET must be set in production.");
  }

  return {
    port: positiveInteger(env, "PORT", 4000),
    databaseFile: env.DATABASE_FILE || "./data/tickets.db",
    jwtSecret: jwtSecret ?? DEVELOPMENT_JWT_SECRET,
    jwtExpiresIn: env.JWT_EXPIRES_IN || "12h",
    passwordHashRounds: positiveInteger(env, "PASSWORD_HASH_ROUNDS", 10),
    corsOrigin: env.CORS_ORIGIN || "http://localhost:5173",
  };
}
