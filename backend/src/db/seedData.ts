import type { PasswordHasher } from "../auth/passwordHasher";
import type { Clock } from "../clock";
import type { EventCategory } from "../events/event";
import { EventRepository } from "../events/eventRepository";
import type { Role } from "../users/user";
import { UserRepository } from "../users/userRepository";
import type { Db } from "./database";

interface SeedAccount {
  name: string;
  email: string;
  password: string;
}

export interface SeedOptions {
  db: Db;
  hasher: PasswordHasher;
  clock: Clock;
  admin: SeedAccount;
  demoUser: SeedAccount;
}

export interface SeedSummary {
  usersCreated: number;
  eventsCreated: number;
}

interface SampleEvent {
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  /** Days from the moment of seeding until the event starts. */
  inDays: number;
  /** Start time of day in UTC, as [hours, minutes]. */
  at: [number, number];
  price: number;
  seats: number;
}

const SAMPLE_EVENTS: SampleEvent[] = [
  { code: "ROCK-001", name: "Monsoon Rock Night", venue: "Phoenix Arena, Mumbai", category: "concert", inDays: 6, at: [14, 0], price: 1499, seats: 180 },
  { code: "JS-SUMMIT", name: "JavaScript Summit", venue: "Convention Centre, Bengaluru", category: "conference", inDays: 12, at: [4, 0], price: 4999, seats: 320 },
  { code: "DERBY-24", name: "City Derby Final", venue: "Salt Lake Stadium, Kolkata", category: "sports", inDays: 9, at: [13, 30], price: 350, seats: 2400 },
  { code: "HAMLET", name: "Hamlet", venue: "Prithvi Theatre, Mumbai", category: "theatre", inDays: 4, at: [13, 30], price: 600, seats: 3 },
  { code: "LAUGH-7", name: "Stand-up Saturday", venue: "The Laugh Store, Delhi", category: "comedy", inDays: 2, at: [15, 0], price: 499, seats: 0 },
  { code: "FOLK-FEST", name: "Desert Folk Festival", venue: "Mehrangarh Fort, Jodhpur", category: "festival", inDays: 30, at: [11, 0], price: 2250.5, seats: 900 },
  { code: "POTTERY", name: "Weekend Pottery Workshop", venue: "Clay Studio, Pune", category: "workshop", inDays: 16, at: [5, 30], price: 1200, seats: 12 },
  { code: "JAZZ-LAWN", name: "Jazz on the Lawn", venue: "Lodhi Garden, Delhi", category: "concert", inDays: 21, at: [12, 30], price: 0, seats: 500 },
  { code: "AI-DAY", name: "Applied AI Day", venue: "Hitex, Hyderabad", category: "conference", inDays: 45, at: [4, 30], price: 2999, seats: 150 },
  { code: "MARATHON", name: "Coastal Half Marathon", venue: "Marine Drive, Kochi", category: "sports", inDays: 60, at: [0, 30], price: 800, seats: 1500 },
];

const DAY_IN_MS = 24 * 60 * 60 * 1000;

/** The start of a sample event: `inDays` days after `now`, at a fixed time of day. */
function startTime(now: Date, { inDays, at: [hours, minutes] }: SampleEvent): string {
  const start = new Date(now.getTime() + inDays * DAY_IN_MS);
  start.setUTCHours(hours, minutes, 0, 0);
  return start.toISOString();
}

/**
 * Fills an empty database with an admin, a demo user and sample events so
 * the application can be explored straight away. Safe to run repeatedly:
 * existing accounts are left alone and events are only added to an empty
 * catalogue.
 */
export async function seedDatabase(options: SeedOptions): Promise<SeedSummary> {
  const { db, hasher, clock } = options;
  const users = new UserRepository(db);
  const events = new EventRepository(db);
  const now = clock();
  const summary: SeedSummary = { usersCreated: 0, eventsCreated: 0 };

  const accounts: Array<[SeedAccount, Role]> = [
    [options.admin, "admin"],
    [options.demoUser, "user"],
  ];
  for (const [account, role] of accounts) {
    const email = account.email.trim().toLowerCase();
    if (users.findByEmail(email)) continue;
    users.create({
      name: account.name,
      email,
      passwordHash: await hasher.hash(account.password),
      role,
      createdAt: now.toISOString(),
    });
    summary.usersCreated += 1;
  }

  if (events.search({}).length === 0) {
    for (const sample of SAMPLE_EVENTS) {
      events.create(
        {
          code: sample.code,
          name: sample.name,
          venue: sample.venue,
          category: sample.category,
          startsAt: startTime(now, sample),
          ticketPriceCents: Math.round(sample.price * 100),
          seatsAvailable: sample.seats,
        },
        now.toISOString(),
      );
      summary.eventsCreated += 1;
    }
  }

  return summary;
}
