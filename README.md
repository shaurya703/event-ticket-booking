# Event Ticket Booking System

A full-stack application for browsing events and booking tickets, built test-first as a TDD kata.

- **Backend:** a REST API in Node.js and TypeScript (Express 5) with a file-backed SQLite database and JWT authentication.
- **Frontend:** a single-page app in React 19 and Tailwind CSS 4, built with Vite.
- **Tests:** 252 automated tests (159 backend, 93 frontend), written test-first. See the [test report](docs/test-report.md).

![Upcoming events page](docs/screenshots/02-events.png)

## Contents

- [What it does](#what-it-does)
- [Running it locally](#running-it-locally)
- [API reference](#api-reference)
- [Business rules and where they live](#business-rules-and-where-they-live)
- [Project structure](#project-structure)
- [Design decisions](#design-decisions)
- [Testing](#testing)
- [Screenshots](#screenshots)
- [My AI Usage](#my-ai-usage)

## What it does

**Anyone signed in can**

- see every upcoming event, soonest first;
- search by name, and filter by venue, category, date range and price range;
- book tickets, choosing how many, with the total shown before confirming;
- see their own bookings and cancel one until the event starts.

**Admins can also**

- create, edit and delete events;
- put more seats on sale for an event.

The Book button is disabled, with the reason shown, when an event is sold out or has already started. A page left open notices when an event starts.

## Running it locally

You need **Node.js 20 or newer** (developed and tested on Node 24) and npm. No database server is needed: SQLite stores everything in a file.

```bash
git clone <repository-url>
cd event-ticket-booking

# 1. Install dependencies for both packages
npm run setup

# 2. Configure the backend (the defaults work as they are for local use)
cp backend/.env.example backend/.env

# 3. Create the database with an admin, a demo user and ten sample events
npm run seed
```

Then start the two processes in separate terminals:

```bash
npm run dev:backend    # API on http://localhost:4000
npm run dev:frontend   # App on http://localhost:5173
```

Open <http://localhost:5173> and sign in with one of the seeded accounts:

| Role  | Email               | Password      |
|-------|---------------------|---------------|
| Admin | `admin@example.com` | `Admin@12345` |
| User  | `user@example.com`  | `User@12345`  |

You can also register a new account from the sign-in page. Registration always creates an ordinary user; admins exist only through the seed script (`ADMIN_EMAIL` and `ADMIN_PASSWORD` in `backend/.env` choose the admin's credentials).

In development the frontend calls `/api` on its own origin and Vite forwards those requests to the backend, so there is nothing to configure between the two.

### Configuration

Backend, in `backend/.env`:

| Variable               | Default                  | Purpose                                               |
|------------------------|--------------------------|-------------------------------------------------------|
| `PORT`                 | `4000`                   | Port the API listens on                               |
| `DATABASE_FILE`        | `./data/tickets.db`      | Path of the SQLite file                               |
| `JWT_SECRET`           | a development-only value | Signs tokens. **Required** when `NODE_ENV=production` |
| `JWT_EXPIRES_IN`       | `12h`                    | Token lifetime                                        |
| `PASSWORD_HASH_ROUNDS` | `10`                     | bcrypt cost factor                                    |
| `CORS_ORIGIN`          | `http://localhost:5173`  | Origin allowed to call the API                        |

Frontend, in `frontend/.env` (optional):

| Variable            | Default                 | Purpose                                         |
|---------------------|-------------------------|-------------------------------------------------|
| `VITE_API_URL`      | empty (same origin)     | Base URL of the API when it is hosted elsewhere |
| `VITE_PROXY_TARGET` | `http://localhost:4000` | Where the dev server forwards `/api`            |
| `VITE_CURRENCY`     | `INR`                   | Currency used to display prices                 |

### Useful commands

| Command                                | What it does                             |
|----------------------------------------|------------------------------------------|
| `npm test`                             | Runs both test suites                    |
| `npm run typecheck`                    | Type-checks both packages                |
| `npm run test:coverage` (in a package) | Tests with a coverage report             |
| `npm run build` (in `frontend/`)       | Production build of the SPA into `dist/` |
| `npm start` (in `backend/`)            | Runs the API without file watching       |

## API reference

All request and response bodies are JSON. Every endpoint except the two under `/api/auth` and the health check requires an `Authorization: Bearer <token>` header.

| Method   | Path                        | Access | Description                                     |
|----------|-----------------------------|--------|-------------------------------------------------|
| `POST`   | `/api/auth/register`        | Public | Create an account; returns the user and a token |
| `POST`   | `/api/auth/login`           | Public | Sign in; returns the user and a token           |
| `GET`    | `/api/events`               | User   | Upcoming events, soonest first                  |
| `GET`    | `/api/events/search`        | User   | Events matching any combination of filters      |
| `POST`   | `/api/events`               | Admin  | Add an event                                    |
| `PUT`    | `/api/events/:id`           | Admin  | Update an event's details                       |
| `DELETE` | `/api/events/:id`           | Admin  | Delete an event                                 |
| `POST`   | `/api/events/:id/book`      | User   | Book tickets: `{ "tickets": 2 }`                |
| `POST`   | `/api/events/:id/add-seats` | Admin  | Add seats: `{ "seats": 50 }`                    |
| `GET`    | `/api/bookings/me`          | User   | The caller's bookings, newest first             |
| `POST`   | `/api/bookings/:id/cancel`  | User   | Cancel one of the caller's bookings             |
| `GET`    | `/api/health`               | Public | Liveness check                                  |

Search filters (all optional, combined with AND): `name` and `venue` (contained in the text, ignoring case), `category`, `dateFrom` and `dateTo` (ISO-8601 with a time zone, both ends included), `minPrice` and `maxPrice` (both ends included).

An event:

```json
{
  "id": 1,
  "code": "ROCK-001",
  "name": "Monsoon Rock Night",
  "venue": "Phoenix Arena, Mumbai",
  "category": "concert",
  "startsAt": "2030-07-01T18:30:00.000Z",
  "ticketPrice": 1499.5,
  "seatsAvailable": 100
}
```

Categories are `concert`, `conference`, `sports`, `theatre`, `comedy`, `festival`, `workshop` and `other`.

A booking, as returned by booking, cancelling and `GET /api/bookings/me`:

```json
{
  "id": 7,
  "userId": 2,
  "eventId": 1,
  "tickets": 2,
  "totalPrice": 2999,
  "status": "confirmed",
  "bookedAt": "2030-06-01T10:00:00.000Z",
  "cancelledAt": null,
  "event": { "id": 1, "code": "ROCK-001", "...": "the event as it is now" }
}
```

Every error has the same shape. `details` is present for validation errors and names each offending field:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Some of the submitted values are invalid.",
    "details": [{ "field": "tickets", "message": "Tickets must be a whole number of at least 1." }]
  }
}
```

| Status | Codes | Meaning |
|--------|-------|---------|
| 400 | `VALIDATION_ERROR`, `INVALID_JSON` | The request itself is malformed |
| 401 | `UNAUTHORIZED`, `INVALID_TOKEN`, `INVALID_CREDENTIALS` | Not signed in, or the sign-in failed |
| 403 | `FORBIDDEN`, `NOT_YOUR_BOOKING` | Signed in, but not allowed to do this |
| 404 | `NOT_FOUND`, `EVENT_NOT_FOUND`, `BOOKING_NOT_FOUND` | No such thing |
| 409 | `EMAIL_TAKEN`, `EVENT_CODE_TAKEN`, `INSUFFICIENT_SEATS`, `EVENT_ALREADY_STARTED`, `BOOKING_ALREADY_CANCELLED`, `EVENT_HAS_BOOKINGS` | A valid request that the current data rules out |

## Business rules and where they live

| Rule from the brief | How it is enforced | Tests |
|---|---|---|
| **Unique event code.** Adding or updating with an existing code is rejected. | `EventService` checks before writing and answers `409 EVENT_CODE_TAKEN`; codes are compared ignoring case and stored in upper case. A `UNIQUE` constraint backs it up. | `createEvent.test.ts`, `updateEvent.test.ts`, `database.test.ts` |
| **Ticket count.** A whole number of at least 1, not above the seats available; otherwise rejected and seats unchanged. | The request schema rejects anything that is not an integer of at least 1 (`400`). `BookingService` rejects a count above the seats available (`409 INSUFFICIENT_SEATS`). The decrement is one conditional `UPDATE … WHERE seats_available >= ?`, inside a transaction. | `bookTickets.test.ts`, `bookingService.test.ts` |
| **No past events.** An event that has started cannot be booked. | `BookingService` compares the start time with an injected clock; an event counts as started from its exact start time (`409 EVENT_ALREADY_STARTED`). | `bookTickets.test.ts` |
| **Booking record.** User, event, tickets, total price at the time of booking, time and status. | The `bookings` table; the total is computed from the price at that moment and never recalculated. | `bookTickets.test.ts`, `myBookings.test.ts` |
| **Cancellation.** Only by the user who booked, only before the event starts, only once; tickets return to the seats available. | `BookingService.cancel` checks the owner (`403`), the status and the start time (`409`), then marks the booking cancelled and returns the seats in one transaction. | `cancelBooking.test.ts`, `bookingService.test.ts` |

## Project structure

```
backend/
  src/
    app.ts               Composition root: builds the Express app from its dependencies
    server.ts            Process entry point (reads config, opens the database, listens)
    config.ts            Environment variables, validated at start-up
    clock.ts             Injectable source of "now"
    errors.ts            Typed application errors (status + machine-readable code)
    validation.ts        zod → one error message per field
    auth/                Registration, login, password hashing, JWT
    users/               User model and repository
    events/              Event model, repository, service, schemas, routes
    bookings/            Booking model, repository, service, schemas, routes
    middleware/          Authentication, admin guard, error handling
    db/                  Schema, connection, transactions, seed data
  tests/                 API tests (Supertest) and unit tests, mirroring src/
frontend/
  src/
    api/                 Typed API client and data types
    app/                 Providers (session, API client) and routes with guards
    pages/               Sign in, Register, Events, My bookings, Manage events
    components/          Event card, booking dialog, filters, admin dialogs, layout
    ui/                  Button, fields, dialog, notices, page states
    lib/                 Availability rules, formatting, filter → query
    hooks/               Data loading, ticking clock
docs/                    Screenshots and the test report
prompts/                 AI chat history for this assessment
scripts/                 Helper that exports the AI chat history
```

Each backend feature is split the same way: **routes** translate HTTP to function calls, **services** hold the business rules, and **repositories** hold the SQL. Services receive their repositories, the clock and the transaction runner through their constructors, so rules can be tested at an exact moment in time and with a failing dependency.

## Design decisions

- **SQLite through `better-sqlite3`.** It is a real, file-backed relational database with transactions and constraints, and it needs no server, so the project runs with a few commands. Its synchronous API also makes the booking transaction simple to reason about.
- **Seats can never be oversold.** Booking runs in an immediate transaction, the decrement is a single conditional `UPDATE`, and a `CHECK (seats_available >= 0)` constraint is the last line of defence.
- **Money is stored in integer cents.** The API speaks decimal amounts (`1499.5`); the service converts at the boundary so totals such as 3 × 19.99 are exact.
- **Times are ISO-8601 UTC strings.** They sort and compare correctly as text; the frontend shows them in the viewer's time zone.
- **The clock is injected.** "Has this event started?" is the core of two business rules, so tests set the time explicitly instead of sleeping or mocking globals.
- **The server is the authority; the browser mirrors it.** The frontend disables Book and hides Cancel using the same rules, but every rule is enforced again by the API.
- **The user is re-read on every request.** A deleted account or a changed role takes effect immediately, not when the token expires.

Places where the brief left a choice, and what was chosen:

- `GET /api/events/search` searches **all** events, including past ones, so a date range in the past works and admins can find old events. The events page always asks for upcoming events only.
- `PUT /api/events/:id` replaces the event's details. `seatsAvailable` is optional there, because seats normally change through bookings and `add-seats`.
- An event with **confirmed bookings cannot be deleted** (`409 EVENT_HAS_BOOKINGS`), since that would erase customers' booking records. An event whose bookings were all cancelled can be.
- **Admins cannot cancel other people's bookings.** The brief says only the user who made a booking can cancel it.
- New events must start in the future. Editing does not apply that check, so an admin can correct a past event's record.

Not built, and worth adding next: pagination for the event list, refresh tokens, rate limiting on the auth endpoints, and an end-to-end browser test in CI.

## Testing

```bash
npm test                 # both suites
cd backend  && npm run test:coverage
cd frontend && npm run test:coverage
```

| Suite    | Test files | Tests | Statements | Branches | Lines  |
|----------|-----------:|------:|-----------:|---------:|-------:|
| Backend  | 18         | 159   | 98.33%     | 95.07%   | 99.70% |
| Frontend | 10         | 93    | 96.02%     | 91.39%   | 97.44% |

The full list of tests and the per-file coverage tables are in **[docs/test-report.md](docs/test-report.md)**.

- **Backend tests** drive the real Express app through Supertest against a fresh SQLite database per test, with a clock the test controls. A few unit tests cover what HTTP cannot show, such as a booking rolling back when a later step fails.
- **Frontend tests** use Vitest and Testing Library. Pages run inside the real router and providers with a fake API client injected, and are queried the way a user would find things (by role and label).

### Test-driven development

The commit history shows the cycle for each feature: a `test:` commit with failing tests (red), a `feat:` commit that makes them pass (green), and `refactor:` commits where the code was tidied with the tests still passing.

```
test: book tickets for an event
feat: book tickets atomically
test: admins add seats to an event
feat: add seats to an event
test: users cancel their own bookings before the event
feat: cancel bookings and return their seats
refactor: share the event lookup between services
```

Run `git log --oneline` to see the whole sequence.

Two small groups of tests were added after the code they cover and say so in their commit messages: the unit tests proving that a booking or cancellation rolls back when a later step fails, and the test for the generic 500 response.

## Screenshots

| | |
|---|---|
| **Sign in** ![Sign in](docs/screenshots/01-sign-in.png) | **Search and filters** ![Search and filters](docs/screenshots/03-search-filters.png) |
| **Choosing how many tickets** ![Booking dialog](docs/screenshots/04-booking-dialog.png) | **Booking confirmed, seats updated** ![Booking confirmed](docs/screenshots/05-booking-confirmed.png) |
| **My bookings** ![My bookings](docs/screenshots/06-my-bookings.png) | **Cancelling a booking** ![Cancel confirmation](docs/screenshots/07-cancel-confirmation.png) |
| **Admin: manage events** ![Manage events](docs/screenshots/08-admin-manage-events.png) | **Admin: duplicate code rejected** ![Duplicate code](docs/screenshots/09-admin-new-event-duplicate-code.png) |
| **Admin: add seats** ![Add seats](docs/screenshots/10-admin-add-seats.png) | **Admin: delete refused for a booked event** ![Delete refused](docs/screenshots/11-admin-delete-refused.png) |

On a phone:

| | |
|---|---|
| ![Events on mobile](docs/screenshots/12-mobile-events.png) | ![Booking on mobile](docs/screenshots/13-mobile-booking.png) |

## My AI Usage

### Which tools I used

**Claude Code** (Anthropic's command-line coding agent), running the Claude Fable 5.2 model. It was the only AI tool used on this assessment.

### How I used it

I gave Claude Code the assessment brief and it built this project in one agentic session. To be plain about the extent: the AI did not only help with tests or debugging. It produced the first version of everything in this repository.

- **Design.** It chose the stack (Express, SQLite, React, Tailwind), the layering into routes, services and repositories, the API error format, and the answers to the open questions listed under [Design decisions](#design-decisions).
- **Tests.** It wrote the backend and frontend tests before the implementation of each feature, ran them to see them fail, and committed them as the `test:` commits.
- **Implementation.** It wrote the backend and frontend code that makes those tests pass, and the refactors that followed.
- **Debugging.** It fixed the failures it hit along the way, for example a date format that differed from what a test expected and a test helper whose default argument hid the signed-out case.
- **Verification.** It ran the app in a browser, checked the flows at desktop and mobile widths, and took the screenshots above.
- **Documentation.** It drafted this README, the test report and the commit messages.

The complete session is in [`prompts/`](prompts/), exported as Claude Code saved it. Only personal information and local file paths are redacted; [`prompts/README.md`](prompts/README.md) says exactly what and how.

### My reflection

> _To be written by me, in my own words, before submission: what I reviewed and changed after the AI's session, what I learned from its approach, where I disagreed with it, and how it changed the way I worked._
