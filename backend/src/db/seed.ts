import "dotenv/config";
import { createBcryptHasher } from "../auth/passwordHasher";
import { systemClock } from "../clock";
import { loadConfig } from "../config";
import { openDatabase } from "./database";
import { seedDatabase } from "./seedData";

/** `npm run seed`: creates the admin, a demo user and sample events. */
async function main(): Promise<void> {
  const config = loadConfig();
  const db = openDatabase(config.databaseFile);
  const admin = {
    name: "Admin",
    email: process.env.ADMIN_EMAIL || "admin@example.com",
    password: process.env.ADMIN_PASSWORD || "Admin@12345",
  };
  const demoUser = { name: "Demo User", email: "user@example.com", password: "User@12345" };

  const summary = await seedDatabase({
    db,
    hasher: createBcryptHasher(config.passwordHashRounds),
    clock: systemClock,
    admin,
    demoUser,
  });
  db.close();

  console.log(
    `Seeded ${config.databaseFile}: ${summary.usersCreated} user(s) and ${summary.eventsCreated} event(s) created.`,
  );
  console.log(`Admin sign-in: ${admin.email}`);
  console.log(`Demo user sign-in: ${demoUser.email}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
