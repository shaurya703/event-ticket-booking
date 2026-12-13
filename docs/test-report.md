# Test report

Generated on 13 December 2026 with Node.js v24.21.0 and Vitest 5.1.2 by running `npm run test:coverage` in `backend/` and in `frontend/`. Every test passed.

| Suite | Test files | Tests | Passed | Failed | Statements | Branches | Functions | Lines |
|---|---|---|---|---|---|---|---|---|
| Backend (API, services, database) | 18 | 159 | 159 | 0 | 98.33% | 95.07% | 99.03% | 99.7% |
| Frontend (components, pages, helpers) | 10 | 93 | 93 | 0 | 96.02% | 91.39% | 95.53% | 97.44% |
| **Total** | **28** | **252** | **252** | **0** | | | | |

To reproduce:

```bash
cd backend && npm run test:coverage
cd ../frontend && npm run test:coverage
```

An HTML coverage report is written to `coverage/index.html` in each package.

## Backend

```text
Test Files  18 passed (18)
Tests  159 passed (159)
```

### Coverage

```text
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-------------------|---------|----------|---------|---------|-------------------
All files          |   98.33 |    95.07 |   99.03 |    99.7 |                   
 src               |   96.22 |    94.59 |    92.3 |   97.95 |                   
  clock.ts         |       0 |      100 |       0 |       0 | 8                 
  validation.ts    |     100 |       75 |     100 |     100 | 9,14              
 src/auth          |   94.87 |       80 |     100 |     100 |                   
  tokenService.ts  |   83.33 |       50 |     100 |     100 | 29-31             
 src/bookings      |   98.46 |    95.45 |     100 |     100 |                   
  ...ingService.ts |   97.14 |       95 |     100 |     100 | 94                
 src/events        |     100 |    97.61 |     100 |     100 |                   
  eventSchemas.ts  |     100 |    92.85 |     100 |     100 | 92                
 src/middleware    |   97.14 |    94.73 |     100 |     100 |                   
  authenticate.ts  |   95.45 |    91.66 |     100 |     100 | 52                
-------------------|---------|----------|---------|---------|-------------------
Statements   : 98.33% ( 354/360 )
Branches     : 95.07% ( 135/142 )
Functions    : 99.03% ( 103/104 )
Lines        : 99.7% ( 336/337 )
```

### Every test

```text
✓ tests/db/seedData.test.ts > seedDatabase > creates an admin who can sign in
✓ tests/db/seedData.test.ts > seedDatabase > creates an ordinary demo user who can sign in
✓ tests/db/seedData.test.ts > seedDatabase > creates sample events that are all upcoming and cover several categories
✓ tests/db/seedData.test.ts > seedDatabase > includes a sold-out event so that state can be seen in the UI
✓ tests/db/seedData.test.ts > seedDatabase > changes nothing when run a second time
✓ tests/db/seedData.test.ts > seedDatabase > does not add sample events to a catalogue that already has events
✓ tests/events/deleteEvent.test.ts > DELETE /api/events/:id > deletes the event
✓ tests/events/deleteEvent.test.ts > DELETE /api/events/:id > frees the event code for reuse
✓ tests/events/deleteEvent.test.ts > DELETE /api/events/:id > answers 404 for an event that does not exist
✓ tests/events/deleteEvent.test.ts > DELETE /api/events/:id > answers 404 when the event was already deleted
✓ tests/events/deleteEvent.test.ts > DELETE /api/events/:id > answers 400 for an id that is not a positive whole number
✓ tests/events/deleteEvent.test.ts > DELETE /api/events/:id > is forbidden for users who are not admins
✓ tests/events/addSeats.test.ts > POST /api/events/:id/add-seats > adds the seats and returns the updated event
✓ tests/events/addSeats.test.ts > POST /api/events/:id/add-seats > makes a sold-out event bookable again
✓ tests/events/addSeats.test.ts > POST /api/events/:id/add-seats > rejects zero and leaves seats unchanged
✓ tests/events/addSeats.test.ts > POST /api/events/:id/add-seats > rejects a negative number and leaves seats unchanged
✓ tests/events/addSeats.test.ts > POST /api/events/:id/add-seats > rejects a fraction and leaves seats unchanged
✓ tests/events/addSeats.test.ts > POST /api/events/:id/add-seats > rejects a numeric string and leaves seats unchanged
✓ tests/events/addSeats.test.ts > POST /api/events/:id/add-seats > rejects nothing and leaves seats unchanged
✓ tests/bookings/bookTickets.test.ts > POST /api/events/:id/book > a successful booking > returns the confirmed booking
✓ tests/bookings/bookTickets.test.ts > POST /api/events/:id/book > a successful booking > decreases seats available by the number of tickets
✓ tests/bookings/bookTickets.test.ts > POST /api/events/:id/book > a successful booking > stores the booking with user, event, tickets, total, time and status
✓ tests/bookings/bookTickets.test.ts > POST /api/events/:id/book > a successful booking > totals prices exactly, without floating-point drift
✓ tests/bookings/bookTickets.test.ts > POST /api/events/:id/book > a successful booking > keeps the price paid when the ticket price changes later
✓ tests/events/updateEvent.test.ts > PUT /api/events/:id > updates the event's details
✓ tests/events/updateEvent.test.ts > PUT /api/events/:id > leaves seats available alone unless a new value is sent
✓ tests/events/updateEvent.test.ts > PUT /api/events/:id > persists the change
✓ tests/events/updateEvent.test.ts > PUT /api/events/:id > unique event code > rejects changing the code to one another event uses
✓ tests/events/updateEvent.test.ts > PUT /api/events/:id > unique event code > lets an event keep its own code
✓ tests/events/updateEvent.test.ts > PUT /api/events/:id > answers 404 for an event that does not exist
✓ tests/events/updateEvent.test.ts > PUT /api/events/:id > answers 400 for an id that is not a positive whole number
✓ tests/events/createEvent.test.ts > POST /api/events > creates an event and returns it with a unique id
✓ tests/events/createEvent.test.ts > POST /api/events > gives every event a different id
✓ tests/events/createEvent.test.ts > POST /api/events > normalises the code to upper case and the date to UTC
✓ tests/events/createEvent.test.ts > POST /api/events > allows a free event
✓ tests/events/createEvent.test.ts > POST /api/events > is forbidden for users who are not admins
✓ tests/events/createEvent.test.ts > POST /api/events > requires authentication
✓ tests/events/createEvent.test.ts > POST /api/events > unique event code > rejects a code that another event already uses
✓ tests/events/createEvent.test.ts > POST /api/events > unique event code > treats codes that differ only by case as the same
✓ tests/bookings/cancelBooking.test.ts > POST /api/bookings/:id/cancel > marks the booking as cancelled and returns it
✓ tests/bookings/cancelBooking.test.ts > POST /api/bookings/:id/cancel > returns the booking's tickets to the seats available
✓ tests/bookings/cancelBooking.test.ts > POST /api/bookings/:id/cancel > lets someone else book the returned seats
✓ tests/events/searchEvents.test.ts > GET /api/events/search > returns every event, soonest first, when no filter is given
✓ tests/events/searchEvents.test.ts > GET /api/events/search > matches part of the name, ignoring case
✓ tests/events/searchEvents.test.ts > GET /api/events/search > matches part of the venue, ignoring case
✓ tests/bookings/myBookings.test.ts > GET /api/bookings/me > returns an empty list for a user with no bookings
✓ tests/bookings/myBookings.test.ts > GET /api/bookings/me > returns the user's bookings with their events, newest first
✓ tests/bookings/myBookings.test.ts > GET /api/bookings/me > orders bookings made at the same instant by most recent first
✓ tests/bookings/myBookings.test.ts > GET /api/bookings/me > never includes other users' bookings
✓ tests/events/updateEvent.test.ts > PUT /api/events/:id > validates the new details
✓ tests/events/updateEvent.test.ts > PUT /api/events/:id > is forbidden for users who are not admins
✓ tests/bookings/myBookings.test.ts > GET /api/bookings/me > requires authentication
✓ tests/events/addSeats.test.ts > POST /api/events/:id/add-seats > answers 404 for an event that does not exist
✓ tests/events/addSeats.test.ts > POST /api/events/:id/add-seats > is forbidden for users who are not admins
✓ tests/events/deleteEvent.test.ts > DELETE /api/events/:id when the event has bookings > refuses to delete an event that has confirmed bookings
✓ tests/events/deleteEvent.test.ts > DELETE /api/events/:id when the event has bookings > deletes an event whose bookings were all cancelled
✓ tests/events/createEvent.test.ts > POST /api/events > validation > rejects an invalid code ({"code":""})
✓ tests/events/createEvent.test.ts > POST /api/events > validation > rejects an invalid code ({"code":"has spaces!"})
✓ tests/events/createEvent.test.ts > POST /api/events > validation > rejects an invalid name ({"name":"  "})
✓ tests/events/createEvent.test.ts > POST /api/events > validation > rejects an invalid venue ({"venue":""})
✓ tests/events/createEvent.test.ts > POST /api/events > validation > rejects an invalid category ({"category":"rave"})
✓ tests/events/createEvent.test.ts > POST /api/events > validation > rejects an invalid startsAt ({"startsAt":"next friday"})
✓ tests/events/createEvent.test.ts > POST /api/events > validation > rejects an invalid startsAt ({"startsAt":"2030-07-01"})
✓ tests/events/createEvent.test.ts > POST /api/events > validation > rejects an invalid ticketPrice ({"ticketPrice":-1})
✓ tests/events/createEvent.test.ts > POST /api/events > validation > rejects an invalid ticketPrice ({"ticketPrice":10.999})
✓ tests/events/createEvent.test.ts > POST /api/events > validation > rejects an invalid ticketPrice ({"ticketPrice":"100"})
✓ tests/events/createEvent.test.ts > POST /api/events > validation > rejects an invalid seatsAvailable ({"seatsAvailable":-5})
✓ tests/events/createEvent.test.ts > POST /api/events > validation > rejects an invalid seatsAvailable ({"seatsAvailable":10.5})
✓ tests/bookings/bookTickets.test.ts > POST /api/events/:id/book > a successful booking > lets the last seats be booked, leaving the event sold out
✓ tests/bookings/bookTickets.test.ts > POST /api/events/:id/book > a successful booking > lets several users book the same event
✓ tests/bookings/bookTickets.test.ts > POST /api/events/:id/book > ticket count > rejects zero and leaves seats unchanged
✓ tests/bookings/bookTickets.test.ts > POST /api/events/:id/book > ticket count > rejects a negative number and leaves seats unchanged
✓ tests/bookings/bookTickets.test.ts > POST /api/events/:id/book > ticket count > rejects a fraction and leaves seats unchanged
✓ tests/bookings/bookTickets.test.ts > POST /api/events/:id/book > ticket count > rejects a numeric string and leaves seats unchanged
✓ tests/bookings/bookTickets.test.ts > POST /api/events/:id/book > ticket count > rejects null and leaves seats unchanged
✓ tests/bookings/bookTickets.test.ts > POST /api/events/:id/book > ticket count > rejects a boolean and leaves seats unchanged
✓ tests/events/searchEvents.test.ts > GET /api/events/search > filters by category
✓ tests/events/searchEvents.test.ts > GET /api/events/search > filters by a date range, including both ends
✓ tests/events/searchEvents.test.ts > GET /api/events/search > accepts an open-ended date range
✓ tests/events/searchEvents.test.ts > GET /api/events/search > filters by a price range, including both ends
✓ tests/events/searchEvents.test.ts > GET /api/events/search > accepts an open-ended price range
✓ tests/events/searchEvents.test.ts > GET /api/events/search > combines filters so that all of them must match
✓ tests/bookings/cancelBooking.test.ts > POST /api/bookings/:id/cancel > keeps the cancelled booking in the user's bookings
✓ tests/bookings/cancelBooking.test.ts > POST /api/bookings/:id/cancel > only the user who made the booking > forbids another user from cancelling it
✓ tests/bookings/cancelBooking.test.ts > POST /api/bookings/:id/cancel > only the user who made the booking > forbids even an admin from cancelling someone else's booking
✓ tests/bookings/cancelBooking.test.ts > POST /api/bookings/:id/cancel > only before the event starts > rejects cancelling after the event has started
✓ tests/bookings/cancelBooking.test.ts > POST /api/bookings/:id/cancel > only before the event starts > rejects cancelling at the exact moment the event starts
✓ tests/bookings/cancelBooking.test.ts > POST /api/bookings/:id/cancel > only before the event starts > allows cancelling one second before the event starts
✓ tests/events/createEvent.test.ts > POST /api/events > validation > rejects an event that would start in the past
✓ tests/events/createEvent.test.ts > POST /api/events > validation > reports all missing fields together
✓ tests/bookings/bookTickets.test.ts > POST /api/events/:id/book > ticket count > rejects a request without a ticket count
✓ tests/bookings/bookTickets.test.ts > POST /api/events/:id/book > ticket count > rejects more tickets than there are seats and leaves seats unchanged
✓ tests/bookings/bookTickets.test.ts > POST /api/events/:id/book > ticket count > words the error for a single remaining seat
✓ tests/bookings/bookTickets.test.ts > POST /api/events/:id/book > ticket count > rejects any booking once the event is sold out
✓ tests/bookings/bookTickets.test.ts > POST /api/events/:id/book > no past events > rejects booking an event that has already started
✓ tests/bookings/bookTickets.test.ts > POST /api/events/:id/book > no past events > rejects booking at the exact moment the event starts
✓ tests/bookings/bookTickets.test.ts > POST /api/events/:id/book > no past events > allows booking one second before the event starts
✓ tests/events/searchEvents.test.ts > GET /api/events/search > includes events that have already started, unlike the upcoming list
✓ tests/events/searchEvents.test.ts > GET /api/events/search > returns an empty list when nothing matches
✓ tests/events/searchEvents.test.ts > GET /api/events/search > treats % and _ in the search text literally
✓ tests/events/searchEvents.test.ts > GET /api/events/search > rejects an invalid category filter
✓ tests/bookings/cancelBooking.test.ts > POST /api/bookings/:id/cancel > a booking cannot be cancelled twice > rejects the second cancellation
✓ tests/bookings/cancelBooking.test.ts > POST /api/bookings/:id/cancel > a booking cannot be cancelled twice > does not return the seats a second time
✓ tests/bookings/cancelBooking.test.ts > POST /api/bookings/:id/cancel > answers 404 for a booking that does not exist
✓ tests/bookings/cancelBooking.test.ts > POST /api/bookings/:id/cancel > answers 400 for an id that is not a positive whole number
✓ tests/bookings/cancelBooking.test.ts > POST /api/bookings/:id/cancel > requires authentication
✓ tests/bookings/bookTickets.test.ts > POST /api/events/:id/book > answers 404 for an event that does not exist
✓ tests/bookings/bookTickets.test.ts > POST /api/events/:id/book > requires authentication
✓ tests/events/listEvents.test.ts > GET /api/events > lists events for any signed-in user, soonest first
✓ tests/events/listEvents.test.ts > GET /api/events > leaves out events that have already started
✓ tests/events/listEvents.test.ts > GET /api/events > treats an event starting this very instant as started
✓ tests/app.test.ts > application shell > reports that it is healthy
✓ tests/app.test.ts > application shell > answers unknown routes with a JSON 404
✓ tests/app.test.ts > application shell > answers a malformed JSON body with a 400 instead of crashing
✓ tests/events/listEvents.test.ts > GET /api/events > still lists sold-out events so they can be shown as sold out
✓ tests/auth/authentication.test.ts > protected endpoints > lets a request with a valid token through
✓ tests/auth/authentication.test.ts > protected endpoints > rejects a request without a token
✓ tests/auth/authentication.test.ts > protected endpoints > rejects a header that is not a Bearer token
✓ tests/auth/authentication.test.ts > protected endpoints > rejects a token that is not a JWT
✓ tests/auth/authentication.test.ts > protected endpoints > rejects a token signed with another secret
✓ tests/auth/authentication.test.ts > protected endpoints > rejects an expired token
✓ tests/auth/authentication.test.ts > protected endpoints > rejects a token whose user no longer exists
✓ tests/events/searchEvents.test.ts > GET /api/events/search > rejects an invalid dateFrom filter
✓ tests/events/searchEvents.test.ts > GET /api/events/search > rejects an invalid dateTo filter
✓ tests/events/searchEvents.test.ts > GET /api/events/search > rejects an invalid minPrice filter
✓ tests/auth/login.test.ts > POST /api/auth/login > returns the user and a token for correct credentials
✓ tests/auth/login.test.ts > POST /api/auth/login > accepts the email in any letter case
✓ tests/auth/login.test.ts > POST /api/auth/login > rejects a wrong password
✓ tests/auth/login.test.ts > POST /api/auth/login > gives an unknown email the same answer as a wrong password
✓ tests/auth/login.test.ts > POST /api/auth/login > rejects a request without credentials
✓ tests/auth/register.test.ts > POST /api/auth/register > creates a user and returns it with a token
✓ tests/auth/register.test.ts > POST /api/auth/register > never stores or returns the plain password
✓ tests/auth/register.test.ts > POST /api/auth/register > stores the email trimmed and in lower case
✓ tests/auth/register.test.ts > POST /api/auth/register > rejects an email that is already registered, ignoring case
✓ tests/auth/register.test.ts > POST /api/auth/register > always registers ordinary users, whatever role the body asks for
✓ tests/auth/register.test.ts > POST /api/auth/register > rejects an invalid name and names the field
✓ tests/auth/register.test.ts > POST /api/auth/register > rejects an invalid email and names the field
✓ tests/auth/register.test.ts > POST /api/auth/register > rejects an invalid password and names the field
✓ tests/auth/register.test.ts > POST /api/auth/register > reports every missing field at once
✓ tests/auth/register.test.ts > POST /api/auth/register > does not create a user when validation fails
✓ tests/db/database.test.ts > openDatabase > creates the users, events and bookings tables
✓ tests/db/database.test.ts > openDatabase > enforces foreign keys
✓ tests/db/database.test.ts > openDatabase > rejects a second event with the same code, ignoring case
✓ tests/db/database.test.ts > openDatabase > keeps data on disk between connections
✓ tests/events/searchEvents.test.ts > GET /api/events/search > rejects an invalid maxPrice filter
✓ tests/events/searchEvents.test.ts > GET /api/events/search > rejects a range whose start is after its end
✓ tests/events/searchEvents.test.ts > GET /api/events/search > requires authentication
✓ tests/errorHandling.test.ts > unexpected errors > answers 500 without leaking internals, and logs the cause
✓ tests/config.test.ts > loadConfig > has working defaults for local development
✓ tests/config.test.ts > loadConfig > reads every setting from the environment
✓ tests/config.test.ts > loadConfig > refuses to start in production without a JWT secret
✓ tests/config.test.ts > loadConfig > starts in production when a JWT secret is set
✓ tests/config.test.ts > loadConfig > rejects an invalid PORT (eighty)
✓ tests/config.test.ts > loadConfig > rejects an invalid PORT (-1)
✓ tests/config.test.ts > loadConfig > rejects an invalid PASSWORD_HASH_ROUNDS (2.5)
✓ tests/bookings/bookingService.test.ts > BookingService atomicity > gives the seats back if storing the booking fails
✓ tests/bookings/bookingService.test.ts > BookingService atomicity > keeps the booking confirmed if returning the seats fails
✓ tests/bookings/bookingService.test.ts > BookingService atomicity > refuses to take more seats than exist, whatever the caller checked
✓ tests/bookings/bookingService.test.ts > BookingService atomicity > cannot mark the same booking cancelled twice
```

## Frontend

```text
Test Files  10 passed (10)
Tests  93 passed (93)
```

### Coverage

```text
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-------------------|---------|----------|---------|---------|-------------------
All files          |   96.02 |    91.39 |   95.53 |   97.44 |                   
 api               |   86.66 |    87.87 |    64.7 |   87.17 |                   
  client.ts        |   86.36 |    87.87 |    64.7 |   86.84 | 91,98-100,103,108 
 app               |   93.18 |    90.47 |     100 |   97.56 |                   
  AppProviders.tsx |   90.62 |    84.61 |     100 |   96.66 | 21                
 components        |   95.71 |    91.39 |     100 |   96.94 |                   
  ...atsDialog.tsx |      90 |    85.71 |     100 |      90 | 37-38             
  ...ingDialog.tsx |     100 |     93.1 |     100 |     100 | 40,49             
  ...ormDialog.tsx |   91.83 |     87.5 |     100 |   95.23 | 74-75             
 hooks             |   94.11 |    76.92 |   93.33 |     100 |                   
  useAsyncData.ts  |   96.15 |       75 |     100 |     100 | 11,44-46          
  useNow.ts        |    87.5 |      100 |      80 |     100 |                   
 lib               |     100 |    96.77 |     100 |     100 |                   
  format.ts        |     100 |    91.66 |     100 |     100 | 4                 
 pages             |   99.09 |     92.1 |   97.87 |      99 |                   
  ...ventsPage.tsx |     100 |     87.5 |     100 |     100 | 56,77-87          
  EventsPage.tsx   |   95.23 |    95.83 |   88.88 |      95 | 91                
  ...kingsPage.tsx |     100 |       95 |     100 |     100 | 75                
  RegisterPage.tsx |     100 |    83.33 |     100 |     100 | 29                
 ui                |   97.91 |    94.28 |     100 |     100 |                   
  Dialog.tsx       |   95.23 |    83.33 |     100 |     100 | 43                
  Field.tsx        |     100 |    92.85 |     100 |     100 | 71                
-------------------|---------|----------|---------|---------|-------------------
Statements   : 96.02% ( 459/478 )
Branches     : 91.39% ( 276/302 )
Functions    : 95.53% ( 171/179 )
Lines        : 97.44% ( 420/431 )
```

### Every test

```text
✓ src/lib/format.test.ts > formatPrice > formats an amount in the configured currency
✓ src/lib/format.test.ts > formatPrice > drops the decimals from whole amounts
✓ src/lib/format.test.ts > formatPrice > says 'Free' for zero
✓ src/lib/format.test.ts > seatsLabel > describes 0 seats as 'Sold out'
✓ src/lib/format.test.ts > seatsLabel > describes 1 seats as '1 seat left'
✓ src/lib/format.test.ts > seatsLabel > describes 12 seats as '12 seats left'
✓ src/lib/format.test.ts > seatsLabel > describes 2400 seats as '2,400 seats left'
✓ src/lib/format.test.ts > ticketsLabel > uses the singular for one ticket
✓ src/lib/format.test.ts > formatDateTime > shows weekday, date and time in the viewer's time zone
✓ src/lib/format.test.ts > toDateTimeLocalValue > turns an ISO instant into the value a datetime-local input expects
✓ src/lib/filters.test.ts > hasActiveFilters > is false when nothing is filled in
✓ src/lib/filters.test.ts > hasActiveFilters > is true as soon as one filter has a value
✓ src/lib/filters.test.ts > toSearchQuery > only shows upcoming events when no start date is chosen
✓ src/lib/filters.test.ts > toSearchQuery > trims text and leaves out blank filters
✓ src/lib/filters.test.ts > toSearchQuery > passes category and prices through
✓ src/lib/filters.test.ts > toSearchQuery > turns the chosen days into the start and end of those days
✓ src/lib/filters.test.ts > toSearchQuery > never reaches into the past, even if an earlier start date is chosen
✓ src/api/client.test.ts > createApi > sends the bearer token with requests
✓ src/api/client.test.ts > createApi > sends no Authorization header when signed out
✓ src/api/client.test.ts > createApi > puts search filters in the query string
✓ src/api/client.test.ts > createApi > books tickets for an event
✓ src/api/client.test.ts > createApi > resolves with nothing for a 204 response
✓ src/api/client.test.ts > createApi > throws an ApiError carrying the server's message and field errors
✓ src/api/client.test.ts > createApi > signs the user out when the session is rejected
✓ src/api/client.test.ts > createApi > does not sign anyone out for a wrong password
✓ src/api/client.test.ts > createApi > explains a network failure in plain words
✓ src/api/client.test.ts > createApi > copes with an error response that is not JSON
✓ src/components/EventCard.test.tsx > EventCard > shows the event's name, venue, category, date, price and seats
✓ src/components/EventCard.test.tsx > EventCard > lets the user start a booking
✓ src/components/EventCard.test.tsx > EventCard > disables booking when the event is sold out
✓ src/components/EventCard.test.tsx > EventCard > disables booking when the event has already started
✓ src/pages/AdminEventsPage.test.tsx > AdminEventsPage > lists every event, past and upcoming, with its code and seats
✓ src/pages/MyBookingsPage.test.tsx > MyBookingsPage > lists the user's bookings with tickets, total and status
✓ src/pages/MyBookingsPage.test.tsx > MyBookingsPage > invites a user with no bookings to browse events
✓ src/components/BookingDialog.test.tsx > BookingDialog > opens as a dialog for the event, starting at one ticket
✓ src/components/BookingDialog.test.tsx > BookingDialog > updates the total as the number of tickets changes
✓ src/pages/EventsPage.test.tsx > EventsPage > lists the upcoming events
✓ src/pages/EventsPage.test.tsx > EventsPage > says so when there are no upcoming events
✓ src/pages/EventsPage.test.tsx > EventsPage > offers a retry when loading fails
✓ src/components/BookingDialog.test.tsx > BookingDialog > steps the count up and down within one and the seats available
✓ src/components/BookingDialog.test.tsx > BookingDialog > books the chosen number of tickets and reports the booking
✓ src/components/BookingDialog.test.tsx > BookingDialog > does not send an invalid count ("")
✓ src/pages/MyBookingsPage.test.tsx > MyBookingsPage > offers Cancel only on bookings that can still be cancelled
✓ src/pages/MyBookingsPage.test.tsx > MyBookingsPage > cancels a booking after confirmation
✓ src/pages/MyBookingsPage.test.tsx > MyBookingsPage > keeps the booking when the user changes their mind
✓ src/pages/MyBookingsPage.test.tsx > MyBookingsPage > shows the server's reason when cancelling is refused
✓ src/pages/MyBookingsPage.test.tsx > MyBookingsPage > offers a retry when loading fails
✓ src/pages/EventsPage.test.tsx > EventsPage > search and filters > searches by name among upcoming events
✓ src/pages/EventsPage.test.tsx > EventsPage > search and filters > filters by category
✓ src/lib/availability.test.ts > availabilityOf > is 'available' for an upcoming event with seats
✓ src/lib/availability.test.ts > availabilityOf > is 'sold-out' for an upcoming event without seats
✓ src/lib/availability.test.ts > availabilityOf > is 'started' once the start time has passed
✓ src/lib/availability.test.ts > availabilityOf > is 'started' at the exact start time, matching the backend rule
✓ src/lib/availability.test.ts > availabilityOf > reports 'started' rather than 'sold-out' when both are true
✓ src/lib/availability.test.ts > canCancel > allows cancelling a confirmed booking for an upcoming event
✓ src/lib/availability.test.ts > canCancel > does not allow cancelling a booking that is already cancelled
✓ src/lib/availability.test.ts > canCancel > does not allow cancelling once the event has started
✓ src/components/BookingDialog.test.tsx > BookingDialog > does not send an invalid count ("0")
✓ src/components/BookingDialog.test.tsx > BookingDialog > does not send an invalid count ("1.5")
✓ src/components/BookingDialog.test.tsx > BookingDialog > does not send an invalid count ("6")
✓ src/components/BookingDialog.test.tsx > BookingDialog > shows the server's reason when the booking is refused
✓ src/components/BookingDialog.test.tsx > BookingDialog > closes without booking
✓ src/components/BookingDialog.test.tsx > BookingDialog > closes when Escape is pressed
✓ src/pages/EventsPage.test.tsx > EventsPage > search and filters > filters by venue, date range and price range under 'More filters'
✓ src/pages/EventsPage.test.tsx > EventsPage > search and filters > explains when no event matches and can clear the filters
✓ src/pages/EventsPage.test.tsx > EventsPage > search and filters > shows the server's message when a filter is rejected
✓ src/pages/auth.test.tsx > signing in > signs the user in and shows the events page
✓ src/pages/auth.test.tsx > signing in > shows why sign-in failed and stays on the form
✓ src/pages/auth.test.tsx > signing in > links to registration
✓ src/pages/EventsPage.test.tsx > EventsPage > booking > books tickets from an event card and updates the seats left
✓ src/pages/EventsPage.test.tsx > EventsPage > booking > shows a sold-out event with booking disabled
✓ src/pages/EventsPage.test.tsx > EventsPage > booking > disables booking for an event that has already started
✓ src/pages/AdminEventsPage.test.tsx > AdminEventsPage > creates an event from the form
✓ src/pages/auth.test.tsx > registering > creates the account and shows the events page
✓ src/pages/AdminEventsPage.test.tsx > AdminEventsPage > shows a duplicate event code as an error on the code field
✓ src/pages/auth.test.tsx > registering > shows the server's message next to the field it is about
✓ src/pages/auth.test.tsx > registering > says so when the email is already registered
✓ src/pages/AdminEventsPage.test.tsx > AdminEventsPage > shows the server's validation messages next to their fields
✓ src/pages/AdminEventsPage.test.tsx > AdminEventsPage > edits an event, starting from its current details
✓ src/pages/auth.test.tsx > access control > sends signed-out visitors to the sign-in page
✓ src/pages/auth.test.tsx > access control > takes signed-in users away from the sign-in page
✓ src/pages/auth.test.tsx > access control > shows the admin link only to admins
✓ src/pages/auth.test.tsx > access control > shows admins the admin link
✓ src/pages/auth.test.tsx > access control > keeps ordinary users out of the admin page
✓ src/pages/auth.test.tsx > access control > signs out, clears the session and returns to sign-in
✓ src/pages/auth.test.tsx > access control > signs out when the API rejects the session
✓ src/pages/auth.test.tsx > access control > gives the API client the current token
✓ src/pages/auth.test.tsx > access control > shows a not-found page for unknown addresses
✓ src/pages/AdminEventsPage.test.tsx > AdminEventsPage > adds seats to an event
✓ src/pages/AdminEventsPage.test.tsx > AdminEventsPage > does not send an invalid number of seats
✓ src/pages/AdminEventsPage.test.tsx > AdminEventsPage > deletes an event after confirmation
✓ src/pages/AdminEventsPage.test.tsx > AdminEventsPage > explains why an event with bookings cannot be deleted
✓ src/pages/AdminEventsPage.test.tsx > AdminEventsPage > says so when there are no events yet
```
