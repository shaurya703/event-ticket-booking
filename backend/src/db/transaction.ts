import type { Db } from "./database";

/**
 * Runs `work` atomically: either every statement inside takes effect or, if
 * it throws, none do. Services depend on this function type rather than on
 * the database, so they stay unaware of SQLite.
 */
export type TransactionRunner = <Result>(work: () => Result) => Result;

export const createTransactionRunner =
  (db: Db): TransactionRunner =>
  (work) =>
    // IMMEDIATE takes the write lock up front, so two bookings for the last
    // seats are serialised instead of both reading the same seat count.
    db.transaction(work).immediate();
