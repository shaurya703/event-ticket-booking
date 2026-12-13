import "dotenv/config";
import { createApp } from "./app";
import { systemClock } from "./clock";
import { loadConfig } from "./config";
import { openDatabase } from "./db/database";

/** Process entry point: wires real infrastructure into the app and listens. */
const config = loadConfig();
const db = openDatabase(config.databaseFile);
const app = createApp({ db, clock: systemClock, config });

const server = app.listen(config.port, () => {
  console.log(`Event Ticket Booking API listening on http://localhost:${config.port}`);
});

const shutDown = () => {
  server.close(() => {
    db.close();
    process.exit(0);
  });
};
process.on("SIGINT", shutDown);
process.on("SIGTERM", shutDown);
