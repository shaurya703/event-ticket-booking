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
