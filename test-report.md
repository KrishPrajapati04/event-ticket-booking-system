# Eventra — Test Report

## 2. Backend Test Results
Command: `npm --prefix backend run test:coverage`

> event-ticket-booking-backend@1.0.0 test:coverage
> vitest run --coverage


 RUN  v5.1.2 C:/Users/Asus/Desktop/event-ticket-booking-system/backend
      Coverage enabled with v8

stderr | tests/integration/booking.create.test.js
◇ injected env (1) from .env.test

(node:24452) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:24452) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:24452) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:24452) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:24452) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:24452) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:24452) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:24452) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:24452) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:24452) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:24452) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:24452) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:24452) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:24452) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:24452) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:24452) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:24452) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:24452) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:24452) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:24452) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:24452) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:24452) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:24452) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:24452) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:24452) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:24452) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:24452) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:24452) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:24452) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:24452) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:24452) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:24452) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:24452) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
stderr | tests/integration/booking.create.test.js > POST /api/events/:id/book > rolls back the booking and seats when the booking write fails before commit
Error: Test-only booking write failure
    at Collection.<anonymous> (C:/Users/Asus/Desktop/event-ticket-booking-system/backend/tests/integration/booking.create.test.js:286:17)
    at process.processTicksAndRejections (node:internal/process/task_queues:105:5)

 ✓ tests/integration/booking.create.test.js (34 tests) 20331ms
   ✓ POST /api/events/:id/book (34)
     ✓ confirms the booking, snapshots the price, and deducts the requested seats 734ms
     ✓ allows booking the entire remaining inventory 480ms
     ✓ keeps separate bookings at the prices in effect when each was made 876ms
     ✓ rejects a zero ticket quantity with 400 378ms
     ✓ rejects a negative ticket quantity with 400 365ms
     ✓ rejects a fractional ticket quantity with 400 367ms
     ✓ rejects a string ticket quantity with 400 361ms
     ✓ rejects a missing ticket quantity with 400 358ms
     ✓ rejects a unsafe integer ticket quantity with 400 415ms
     ✓ rejects booking against persisted fractional inventory without changing records 700ms
     ✓ rejects booking against persisted unsafe integer inventory without changing records 626ms
     ✓ rejects booking against persisted a string inventory without changing records 654ms
     ✓ rejects booking against persisted null inventory without changing records 620ms
     ✓ rejects booking against persisted a missing field inventory without changing records 659ms
     ✓ rejects booking against persisted an object inventory without changing records 646ms
     ✓ rejects booking against persisted an array inventory without changing records 710ms
     ✓ rejects a persisted negative ticket price and rolls back seat deduction 585ms
     ✓ rejects a persisted fractional paise ticket price and rolls back seat deduction 599ms
     ✓ rejects a persisted not a number ticket price and rolls back seat deduction 586ms
     ✓ rejects a persisted infinite ticket price and rolls back seat deduction 630ms
     ✓ rejects a persisted nonnumeric ticket price and rolls back seat deduction 619ms
     ✓ rejects a persisted null ticket price and rolls back seat deduction 575ms
     ✓ rejects a persisted unsafe in paise ticket price and rolls back seat deduction 586ms
     ✓ rejects an overflowing total when the unit price in paise is safe 495ms
     ✓ retries a transient failure after writing a booking and commits exactly once 666ms
     ✓ rejects event ID invalid-id with 400 430ms
     ✓ rejects event ID 6b1e371591d669adb7f35138 with 404 544ms
     ✓ rejects sold out with 409 502ms
     ✓ rejects insufficient seats with 409 464ms
     ✓ rejects booking at the start time 551ms
     ✓ rejects booking after the start time 529ms
     ✓ confirms only the requests that fit when buyers compete for the last seats 942ms
     ✓ rolls back the booking and seats when the booking write fails before commit 593ms
stderr | tests/integration/event.manage.test.js
◇ injected env (1) from .env.test

(node:4852) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:4852) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:4852) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:4852) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:4852) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:4852) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:4852) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:4852) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:4852) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:4852) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:4852) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:4852) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
 ✓ tests/integration/event.manage.test.js (29 tests) 13948ms
   ✓ event management (29)
     ✓ PUT /api/events/:id (19)
       ✓ rejects an unknown field with HTTP 400 without changing the event 381ms
       ✓ rejects an unknown field alongside a valid field with HTTP 400 without changing the event 499ms
       ✓ rejects an empty body with HTTP 400 without changing the event 505ms
       ✓ updates an event as an admin and persists the changes 435ms
       ✓ preserves unchanged fields during a partial update 404ms
       ✓ allows an event to retain its own code during an update 361ms
       ✓ rejects duplicate event codes, including case variations, with HTTP 409 431ms
       ✓ rejects invalid fields with HTTP 400 310ms
       ✓ rejects an invalid event code with HTTP 400 334ms
       ✓ rejects a negative price with HTTP 400 379ms
       ✓ rejects a price with more than two decimal plac… with HTTP 400 377ms
       ✓ rejects an invalid date with HTTP 400 349ms
       ✓ rejects an invalid poster URL with HTTP 400 356ms
       ✓ rejects a relative poster URL with HTTP 400 313ms
       ✓ updates an optional imageUrl 405ms
       ✓ clears an optional imageUrl 429ms
       ✓ rejects direct seatsAvailable updates with HTTP 400 326ms
       ✓ returns 404 for a nonexistent event 301ms
     ✓ DELETE /api/events/:id (6)
       ✓ deletes an event as an admin and removes it from listings 631ms
       ✓ rejects deletion of an event with a confirmed booking 617ms
       ✓ archives an event with only cancelled bookings and excludes it from discovery and mutations 1489ms
       ✓ does not create an orphaned booking when booking races with event deletion 929ms
       ✓ rejects an invalid ID with HTTP 400 324ms
       ✓ returns 404 for a nonexistent event 355ms
     ✓ rejects regular-user update requests with HTTP 403 329ms
     ✓ rejects regular-user delete requests with HTTP 403 360ms
stderr | tests/integration/booking.cancel.test.js
◇ injected env (1) from .env.test

(node:6572) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:6572) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:6572) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:6572) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:6572) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:6572) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:6572) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:6572) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:6572) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:6572) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:6572) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:6572) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:6572) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:6572) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:6572) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:6572) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:6572) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:6572) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:6572) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:6572) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:6572) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:6572) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:6572) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
stderr | tests/integration/booking.cancel.test.js > POST /api/bookings/:id/cancel > rolls back booking status and inventory if seat restoration fails
Error: Test-only seat restoration failure.
    at Collection.<anonymous> (C:/Users/Asus/Desktop/event-ticket-booking-system/backend/tests/integration/booking.cancel.test.js:478:19)
    at process.processTicksAndRejections (node:internal/process/task_queues:105:5)

 ✓ tests/integration/booking.cancel.test.js (19 tests) 14163ms
   ✓ POST /api/bookings/:id/cancel (19)
     ✓ cancels the owner’s booking, restores seats, and preserves its price and record 562ms
     ✓ requires authentication 416ms
     ✓ forbids another user from cancelling the booking 614ms
     ✓ rejects an already cancelled booking without changing inventory 453ms
     ✓ rejects cancellation at start time without mutation 505ms
     ✓ rejects cancellation after start time without mutation 554ms
     ✓ cancels only the selected booking for a user with multiple bookings 712ms
     ✓ restores seats only once when cancellation requests race 703ms
     ✓ rejects seat restoration that would exceed the safe integer limit 649ms
     ✓ rejects cancellation with persisted inventory containing a string without changing history 825ms
     ✓ rejects cancellation with persisted inventory containing null without changing history 800ms
     ✓ rejects cancellation with persisted inventory containing a missing field without changing history 805ms
     ✓ rejects cancellation with persisted inventory containing an object without changing history 825ms
     ✓ rejects cancellation with persisted inventory containing an array without changing history 820ms
     ✓ conserves inventory and booking history when cancellation races with a new booking 1106ms
     ✓ preserves restored inventory and historical details when cancellation races with deletion 1247ms
     ✓ rolls back booking status and inventory if seat restoration fails 805ms
stderr | tests/integration/event.seats.test.js
◇ injected env (1) from .env.test

(node:7800) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:7800) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:7800) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:7800) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:7800) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:7800) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:7800) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:7800) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:7800) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:7800) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:7800) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:7800) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:7800) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:7800) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:7800) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:7800) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:7800) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:7800) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:7800) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:7800) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:7800) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:7800) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:7800) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:7800) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
(node:7800) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
 ✓ tests/integration/event.seats.test.js (24 tests) 10366ms
   ✓ POST /api/events/:id/add-seats (24)
     ✓ adds seats as an admin and persists the new inventory 360ms
     ✓ accumulates repeated additions correctly 455ms
     ✓ does not lose concurrent seat additions 581ms
     ✓ rejects zero seat quantities with HTTP 400 305ms
     ✓ rejects negative seat quantities with HTTP 400 307ms
     ✓ rejects missing seat quantities with HTTP 400 308ms
     ✓ rejects string seat quantities with HTTP 400 317ms
     ✓ rejects unsafe integer seat quantities with HTTP 400 313ms
     ✓ rejects adding seats to persisted negative inventory without changing it 567ms
     ✓ rejects adding seats to persisted fractional inventory without changing it 488ms
     ✓ rejects adding seats to persisted unsafe integer inventory without changing it 552ms
     ✓ rejects adding seats to persisted a string inventory without changing it 545ms
     ✓ rejects adding seats to persisted null inventory without changing it 560ms
     ✓ rejects adding seats to persisted a missing field inventory without changing it 480ms
     ✓ rejects adding seats to persisted an object inventory without changing it 516ms
     ✓ rejects adding seats to persisted an array inventory without changing it 515ms
     ✓ rejects an addition exceeding the safe integer limit without changing inventory 499ms
     ✓ allows adding seats exactly up to the safe integer limit 330ms
     ✓ rejects regular-user requests with HTTP 403 302ms
stderr | tests/integration/auth.test.js
◇ injected env (1) from .env.test

 ✓ tests/integration/auth.test.js (21 tests) 10516ms
   ✓ authentication API (21)
     ✓ POST /api/auth/register (16)
       ✓ registers a USER and persists a bcrypt-verifiable password hash 963ms
       ✓ rejects duplicate email addresses with HTTP 409 424ms
       ✓ creates exactly one USER when registrations race for the same normalized email 1369ms
       ✓ keeps one account and the winning role and password when registration races with provisioning 1404ms
       ✓ never promotes an existing USER during concurrent registration and provisioning 907ms
       ✓ accepts a ASCII password of exactly 72 UTF-8 bytes 1269ms
       ✓ accepts a multibyte password of exactly 72 UTF-8 bytes 1083ms
       ✓ rejects case-insensitive duplicate email addresses with HTTP 409 462ms
     ✓ POST /api/auth/login (5)
       ✓ returns a signed JWT containing the user ID and role 886ms
       ✓ uses the same generic error for an incorrect password and unknown email 895ms
stderr | tests/integration/event.search.test.js
◇ injected env (1) from .env.test

 ✓ tests/integration/event.search.test.js (23 tests) 9405ms
   ✓ GET /api/events/search (23)
     ✓ allows authenticated access 325ms
     ✓ matches event names case-insensitively and partially 337ms
     ✓ matches venues case-insensitively and partially 336ms
     ✓ applies inclusive date bounds, including individual bounds 804ms
     ✓ applies date-only UTC day boundaries with start only bounds 476ms
     ✓ applies date-only UTC day boundaries with end only bounds 497ms
     ✓ applies date-only UTC day boundaries with both bounds 464ms
     ✓ applies inclusive price bounds, including individual bounds 844ms
     ✓ combines filters using AND logic 345ms
     ✓ returns all upcoming events when filters are empty 395ms
     ✓ excludes past events but includes sold-out upcoming events 316ms
     ✓ sorts matching events by dateTime ascending and then ID ascending 423ms
stderr | tests/integration/admin.test.js
◇ injected env (1) from .env.test

 ✓ tests/integration/admin.test.js (11 tests) 4987ms
   ✓ admin account provisioning (11)
     ✓ creates an ADMIN with a normalized email and bcrypt password hash 788ms
     ✓ creates one ADMIN when provisioning requests race for the same normalized email 1110ms
     ✓ accepts a ASCII admin password of exactly 72 UTF-8 bytes 802ms
     ✓ accepts a multibyte admin password of exactly 72 UTF-8 bytes 774ms
     ✓ preserves the original hash when repeatedly provisioning an ADMIN with a different password 409ms
stderr | tests/integration/booking.list.test.js
◇ injected env (1) from .env.test

 ✓ tests/integration/booking.list.test.js (6 tests) 3321ms
   ✓ GET /api/bookings/me (6)
     ✓ returns only the authenticated user’s bookings when ownership query parameters are supplied 415ms
     ✓ includes confirmed, cancelled, and past-event bookings with historical prices and populated event details 355ms
     ✓ returns bookings by bookedAt descending and then ID descending 539ms
     ✓ keeps historical booking details accessible after its event is archived 455ms
stderr | tests/integration/event.list.test.js
◇ injected env (1) from .env.test

 ✓ tests/integration/event.list.test.js (8 tests) 3176ms
   ✓ GET /api/events (8)
     ✓ sorts events by dateTime ascending and then ID ascending 425ms
     ✓ returns event details and optional imageUrl 341ms
stderr | tests/integration/event.create.test.js
◇ injected env (1) from .env.test

(node:2460) [MONGOOSE] Warning: Mongoose: `Document.prototype.validateSync()` is deprecated and will be removed in Mongoose 10. Use `Document.prototype.validate()` instead.
(Use `node --trace-warnings ...` to show where the warning was created)
 ✓ tests/integration/event.create.test.js (16 tests) 3146ms
   ✓ POST /api/events (15)
     ✓ creates an event as an admin and persists it in MongoDB 584ms
stderr | tests/integration/event.detail.test.js
◇ injected env (1) from .env.test

 ✓ tests/integration/event.detail.test.js (9 tests) 2753ms
stderr | tests/integration/authorization.test.js
◇ injected env (1) from .env.test

 ✓ tests/integration/authorization.test.js (20 tests) 2103ms
   ✓ JWT authentication and role authorization (20)
     ✓ allows a valid USER JWT to access a protected route 430ms
stderr | tests/integration/database.test.js
◇ injected env (1) from .env.test

 ✓ tests/integration/database.test.js (3 tests) 930ms
 ✓ tests/integration/api.contract.test.js (3 tests) 54ms
 ✓ tests/integration/health.test.js (1 test) 31ms

 Test Files  15 passed (15)
      Tests  227 passed (227)
   Start at  11:41:31
   Duration  117.11s (tests 87%, import 12%)

 % Coverage report from v8
-|---------|----------|---------|---------|-------------------
 | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-|---------|----------|---------|---------|-------------------
 |   87.26 |     85.3 |   88.15 |   87.25 |                   
  |   21.27 |    16.66 |    12.5 |   22.22 |                   
   |     100 |      100 |     100 |     100 |                   
   |       0 |        0 |       0 |       0 | 10-67             
  |   66.66 |       50 |     100 |   66.66 |                   
   |   66.66 |       50 |     100 |   66.66 | 7,11,22-24        
  |     100 |      100 |     100 |     100 |                   
   |     100 |      100 |     100 |     100 |                   
  |   90.16 |    87.09 |    87.5 |   89.65 |                   
   |      96 |    86.66 |     100 |   95.83 | 53                
   |      80 |       75 |     100 |   77.77 | 5-6               
   |   83.33 |       90 |      50 |   83.33 | 2,7-8             
   |     100 |      100 |     100 |     100 |                   
  |   93.33 |       80 |     100 |   92.85 |                   
   |   93.33 |       80 |     100 |   92.85 | 59,68             
  |   88.88 |    72.22 |    90.9 |   88.13 |                   
   |     100 |      100 |     100 |     100 |                   
   |     100 |      100 |     100 |     100 |                   
   |   82.92 |    68.75 |   85.71 |   81.57 | 14,31-37,68,86    
   |     100 |      100 |     100 |     100 |                   
   |     100 |      100 |     100 |     100 |                   
  |   94.54 |    88.33 |     100 |   94.44 |                   
   |   93.33 |      100 |     100 |   93.33 | 21                
   |     100 |      100 |     100 |     100 |                   
   |     100 |      100 |     100 |     100 |                   
   |   94.04 |    87.93 |     100 |   93.97 | ...50,167,199,214 
   |     100 |      100 |     100 |     100 |                   
   |     100 |      100 |     100 |     100 |                   
  |   97.56 |    95.37 |     100 |   97.52 |                   
   |   97.14 |      100 |     100 |   97.14 | 25                
   |     100 |      100 |     100 |     100 |                   
   |     100 |      100 |     100 |     100 |                   
   |   96.92 |       95 |     100 |   96.89 | 55,244,266,278    
   |     100 |    95.23 |     100 |     100 | 54                
   |     100 |      100 |     100 |     100 |                   
-|---------|----------|---------|---------|-------------------

## 3. Frontend Test Results
Command: `npm --prefix frontend run test:coverage`

 npm run test:coverage

> eventra-frontend@0.1.0 test:coverage
> vitest run --coverage


 RUN  v5.1.2 C:/Users/Asus/Desktop/event-ticket-booking-system/frontend
      Coverage enabled with v8

 ✓ src/app/App.test.jsx (2 tests) 1011ms
   ✓ Eventra application (2)
     ✓ renders the application shell and discovery route 855ms
 ✓ src/features/events/components/EventCard.test.jsx (6 tests) 1278ms
   ✓ Reusable event cards (6)
     ✓ formats a ticket price of 1500 with appropriate INR decimals 457ms
 ✓ src/features/events/pages/EventSelectionPage.test.jsx (9 tests) 2841ms
   ✓ Direct event links (9)
     ✓ loads a direct event URL without navigation state (booking: false) 757ms
     ✓ loads a direct event URL without navigation state (booking: true) 517ms
     ✓ reloads event details after a page refresh without router state 543ms
     ✓ previews navigation state, then revalidates event details before booking 349ms
 ✓ src/app/routing.test.jsx (22 tests) 4534ms
   ✓ Protected routes (12)
     ✓ redirects a restored ADMIN session from the shared login page to the admin workspace 619ms
     ✓ restores a session before resolving a protected booking route after remount 340ms
     ✓ navigates to login on logout and cannot reopen protected content through browser history 400ms
 ✓ src/features/discovery/discovery.test.jsx (12 tests) 4787ms
   ✓ Explore homepage (12)
     ✓ loads upcoming events with the current session and displays the API event details 1123ms
     ✓ selects the featured event from the current response and includes subsequent events 500ms
     ✓ opens the event catalog from the hero call to action 318ms
     ✓ opens the catalog with the category selected on Explore 552ms
     ✓ filters the catalog from an Explore category and restores all events when cleared 937ms
     ✓ offers a retry after an API failure and shows events when the retry succeeds 413ms
 ✓ src/features/events/pages/EventsPage.test.jsx (13 tests) 5152ms
   ✓ Event catalog at /events (13)
     ✓ requests upcoming events and lists the full response in API order 1249ms
     ✓ displays the poster, name, category, venue, date and time, price, and available seats 522ms
     ✓ formats Indian digit grouping and displays a zero-price ticket as Free 410ms
     ✓ uses distinct local fallbacks for missing posters in different categories 416ms
     ✓ uses distinct local fallbacks for broken posters in different categories 351ms
     ✓ keeps a sold-out event visible and disables its booking action 405ms
     ✓ opens the selected event by ID 309ms
     ✓ opens booking for the correct available event by ID 494ms
 ✓ src/features/auth/auth.test.jsx (21 tests) 5062ms
   ✓ Authentication forms (17)
     ✓ renders an accessible login form and a link to registration 681ms
     ✓ registers with the backend contract and navigates to login without authenticating 370ms
   ✓ Session lifecycle and authenticated requests (4)
     ✓ logs out, removes persisted authentication, and stays signed out after remounting 314ms
 ✓ src/features/events/pages/EventBooking.test.jsx (21 tests) 7356ms
   ✓ Event ticket booking dialog (21)
     ✓ opens from the selected event and shows the event, price and available seats 1221ms
     ✓ closes with Escape and restores focus to the booking trigger 535ms
     ✓ closes using its accessible close control without sending a request 319ms
     ✓ limits ticket quantity to available inventory and updates the total in paise 438ms
     ✓ rejects invalid quantity 0 before requesting a booking 322ms
     ✓ rejects invalid quantity -1 before requesting a booking 367ms
     ✓ rejects invalid quantity 1.5 before requesting a booking 331ms
     ✓ rejects invalid quantity 4 before requesting a booking 311ms
     ✓ rejects invalid quantity  before requesting a booking 434ms
     ✓ posts only the requested ticket count using the signed-in session 310ms
     ✓ confirms a successful booking with the server total and updates availability 388ms
     ✓ handles a concurrent seat conflict and refreshes availability 427ms
     ✓ restores focus to the catalog booking link when the dialog was opened there 404ms
 ✓ src/features/bookings/pages/MyBookingsPage.test.jsx (18 tests) 7570ms
   ✓ copies the booking reference and identifies past confirmed events 1493ms
   ✓ My Bookings history and cancellation (17)
     ✓ loads only the authenticated account’s booking history through the protected API 382ms
     ✓ shows populated event details and the historical booking price, quantity, total and status 379ms
     ✓ filters Upcoming, Past and Cancelled bookings without new API requests 539ms
     ✓ explains full-booking cancellation and dismisses without a POST 545ms
     ✓ posts cancellation, keeps the historical price and moves the booking to Cancelled 651ms
     ✓ prevents duplicate cancellation requests while the first is pending 340ms
     ✓ handles a conflict response without falsely marking a booking cancelled 420ms
     ✓ handles a forbidden response without falsely marking a booking cancelled 321ms
     ✓ handles a unauthorized response without falsely marking a booking cancelled 335ms
     ✓ reloads history after a conflict and shows a cancellation made in another session 427ms
     ✓ refreshes inventory when returning to an event after cancellation 628ms
     ✓ shows a network error without marking the booking cancelled 315ms
 ✓ src/lib/auth/session.test.js (5 tests) 12ms
 ✓ src/lib/api/client.test.js (2 tests) 22ms
 ✓ src/features/events/eventFilters.test.js (5 tests) 18ms
 ✓ src/features/admin/adminWorkspace.test.jsx (20 tests) 8623ms
   ✓ Eventra admin workspace (20)
     ✓ shows upcoming event count, available seat count and sold-out count from API data 746ms
     ✓ filters management events by search, category and availability and resets them 783ms
     ✓ provides management navigation and keeps unfinished event actions unavailable 851ms
     ✓ closes the floating menu with Escape and restores focus to its trigger 1015ms
     ✓ adds seats once, validates the quantity and refreshes the event list 1051ms
     ✓ keeps an event visible after a deletion conflict and removes it after confirmed success 766ms
     ✓ requires reconciliation after an uncertain seat mutation 552ms
     ✓ prevents duplicate deletion while waiting and reports authorization failures 507ms
     ✓ closes Add seats without sending a mutation 406ms
     ✓ closes Delete event without sending a mutation 361ms
     ✓ creates an event once and reloads management data after success 369ms
 ✓ src/features/events/pages/EventsPage.search.test.jsx (36 tests) 11783ms
   ✓ Event catalog search and filters (36)
     ✓ searches by name using the backend query contract 1987ms
     ✓ searches by venue using the backend query contract 814ms
     ✓ searches by category using the backend query contract 684ms
     ✓ searches by date range using the backend query contract 600ms
     ✓ searches by start date only using the backend query contract 586ms
     ✓ searches by end date only using the backend query contract 396ms
     ✓ searches by price range using the backend query contract 384ms
     ✓ searches by minimum price only using the backend query contract 357ms
     ✓ searches by maximum price only using the backend query contract 463ms
     ✓ combines all filters in one correctly encoded search request 566ms
     ✓ expands and collapses the advanced panel without sending a search request 307ms
     ✓ shows the result count and removes only the selected applied filter 608ms
     ✓ keeps the applied name when switching a category through compact navigation 441ms
     ✓ restores filters and matching results through browser back and forward navigation 377ms

 Test Files  14 passed (14)
      Tests  192 passed (192)
   Start at  11:48:25
   Duration  19.16s (environment 41%, tests 40%, setup 10%, import 5%, transform 2%, worker 1%)

Environment  jsdom was created 14 times · 62.00s total, 41% of tracked time
             create it once per worker with pool: 'vmThreads' (keeps per-file isolation) or isolate: false (shares it across files)
             learn more: https://vitest.dev/guide/improving-performance#test-environments

 % Coverage report from v8
----------------------------------|---------|----------|---------|---------|----------------------
File                              | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s    
----------------------------------|---------|----------|---------|---------|----------------------
All files                         |   86.16 |    85.27 |   86.68 |   91.16 |                      
 src                              |       0 |      100 |     100 |       0 |                      
  main.jsx                        |       0 |      100 |     100 |       0 | 10                   
 src/app                          |     100 |      100 |     100 |     100 |                      
  App.jsx                         |     100 |      100 |     100 |     100 |                      
  ForbiddenPage.jsx               |     100 |      100 |     100 |     100 |                      
  NotFoundPage.jsx                |     100 |      100 |     100 |     100 |                      
 src/app/guards                   |     100 |      100 |     100 |     100 |                      
  AdminRoute.jsx                  |     100 |      100 |     100 |     100 |                      
  AuthenticatedRoute.jsx          |     100 |      100 |     100 |     100 |                      
  PublicRoute.jsx                 |     100 |      100 |     100 |     100 |                      
 src/components/layout            |   90.56 |    87.87 |   90.47 |   91.48 |                      
  AppFooter.jsx                   |     100 |      100 |     100 |     100 |                      
  AppNavbar.jsx                   |   94.11 |    87.87 |   91.66 |   96.77 | 62                   
  AppShell.jsx                    |     100 |      100 |     100 |     100 |                      
  PlaceholderPage.jsx             |       0 |      100 |       0 |       0 | 4-6                  
  useScrolled.js                  |     100 |      100 |     100 |     100 |                      
 src/config                       |     100 |      100 |     100 |     100 |                      
  env.js                          |     100 |      100 |     100 |     100 |                      
 src/features/admin/components    |   75.88 |    73.96 |      70 |   85.24 |                      
  AdminLayout.jsx                 |    57.5 |    53.33 |   58.33 |      70 | 24-25,27-31,70-76    
  EventActionDialog.jsx           |   73.68 |    79.41 |   64.28 |   85.45 | 38,44-48,67,74       
  ManageMenu.jsx                  |   92.59 |    75.67 |   85.71 |   97.29 | 38                   
 src/features/admin/pages         |   83.25 |    81.53 |   76.71 |    93.7 |                      
  AdminEventPage.jsx              |    80.3 |    83.08 |      70 |   96.05 | 53,68,115            
  AdminEventsPage.jsx             |   90.47 |    81.39 |   84.37 |   91.42 | 27,49,55             
  AdminOverviewPage.jsx           |      80 |    68.75 |   72.72 |    87.5 | 17,35                
 src/features/auth                |     100 |      100 |     100 |     100 |                      
  auth.service.js                 |     100 |      100 |     100 |     100 |                      
 src/features/auth/components     |   81.96 |    87.64 |      80 |   86.79 |                      
  AuthField.jsx                   |   66.66 |    88.46 |   33.33 |      80 | 30                   
  AuthForm.jsx                    |   83.63 |     87.3 |     100 |    87.5 | 48,51-55             
 src/features/auth/context        |   91.66 |       75 |     100 |     100 |                      
  AuthContext.js                  |     100 |      100 |     100 |     100 |                      
  AuthProvider.jsx                |     100 |      100 |     100 |     100 |                      
  useAuth.js                      |      75 |       50 |     100 |     100 | 7                    
 src/features/auth/pages          |     100 |      100 |     100 |     100 |                      
  LoginPage.jsx                   |     100 |      100 |     100 |     100 |                      
  RegisterPage.jsx                |     100 |      100 |     100 |     100 |                      
 src/features/bookings            |      75 |    66.66 |     100 |      75 |                      
  bookings.service.js             |      75 |    66.66 |     100 |      75 | 6,14                 
 src/features/bookings/components |   63.88 |    63.15 |      75 |   70.96 |                      
  BookingCard.jsx                 |   88.88 |    90.47 |     100 |   88.88 | 19                   
  CancelBookingDialog.jsx         |   55.55 |    47.22 |   66.66 |   63.63 | 23-34                
 src/features/bookings/pages      |   85.48 |    87.05 |   90.32 |   90.29 |                      
  MyBookingsPage.jsx              |   85.48 |    87.05 |   90.32 |   90.29 | 87-98,115-117        
 src/features/discovery/pages     |     100 |      100 |     100 |     100 |                      
  DiscoveryPage.jsx               |     100 |      100 |     100 |     100 |                      
 src/features/events              |   92.74 |    95.08 |   96.96 |   91.66 |                      
  eventCategories.js              |     100 |      100 |     100 |     100 |                      
  eventFilters.js                 |     100 |      100 |     100 |     100 |                      
  eventFormatting.js              |     100 |      100 |     100 |     100 |                      
  events.service.js               |   73.52 |    83.33 |     100 |   73.52 | 19,27,37-39,55-57,71 
  useUpcomingEvents.js            |     100 |    96.87 |    90.9 |     100 | 38                   
 src/features/events/components   |   95.08 |    92.27 |   97.61 |   96.81 |                      
  BookingReceipt.jsx              |     100 |      100 |     100 |     100 |                      
  CategoryNavigation.jsx          |     100 |      100 |     100 |     100 |                      
  EventBookingAction.jsx          |   89.28 |     87.5 |     100 |   86.95 | 20,42-43             
  EventBookingDialog.jsx          |   93.33 |    86.27 |    92.3 |   97.43 | 111,121              
  EventCard.jsx                   |     100 |      100 |     100 |     100 |                      
  EventFeedStatus.jsx             |     100 |      100 |     100 |     100 |                      
  EventFilters.jsx                |     100 |      100 |     100 |     100 |                      
  EventPoster.jsx                 |     100 |      100 |     100 |     100 |                      
 src/features/events/pages        |   89.47 |    92.95 |     100 |   92.15 |                      
  EventSelectionPage.jsx          |   93.75 |    94.73 |     100 |     100 | 24-29                
  EventsPage.jsx                  |      84 |     90.9 |     100 |   83.33 | 28-30,36             
 src/lib/api                      |      90 |    85.71 |      50 |   96.15 |                      
  client.js                       |      90 |    85.71 |      50 |   96.15 | 43                   
 src/lib/auth                     |   93.93 |    93.75 |     100 |      96 |                      
  session.js                      |   93.93 |    93.75 |     100 |      96 | 38                   
----------------------------------|---------|----------|---------|---------|----------------------

## 4. Code Quality Verification
- ESLint: 
npm run lint

> eventra-frontend@0.1.0 lint
> eslint . --max-warnings=0

- Production build:
npm run build

> eventra-frontend@0.1.0 build
> vite build

vite v8.4.2 building client environment for production...
✓ 2264 modules transformed.
computing gzip size...
dist/index.html                                              0.55 kB │ gzip:   0.34 kB
dist/assets/manrope-vietnamese-wght-normal-CYN2vEce.woff2    8.38 kB
dist/assets/manrope-greek-wght-normal-DYTlBpHj.woff2         9.26 kB
dist/assets/inter-vietnamese-wght-normal-CBcvBZtf.woff2     10.25 kB
dist/assets/inter-greek-ext-wght-normal-DlzME5K_.woff2      11.23 kB
dist/assets/manrope-cyrillic-wght-normal-DfGDO6bq.woff2     14.35 kB
dist/assets/manrope-latin-ext-wght-normal-C-cYlMBm.woff2    15.16 kB
dist/assets/inter-cyrillic-wght-normal-DqGufNeO.woff2       18.74 kB
dist/assets/inter-greek-wght-normal-CkhJZR-_.woff2          18.99 kB
dist/assets/manrope-latin-wght-normal-B6Sd7_ZV.woff2        24.53 kB
dist/assets/inter-cyrillic-ext-wght-normal-BOeWTOD4.woff2   25.96 kB
dist/assets/inter-latin-wght-normal-Dx4kXJAl.woff2          48.25 kB
dist/assets/inter-latin-ext-wght-normal-DO1Apj_S.woff2      85.06 kB
dist/assets/index-B1A-X11w.css                              45.85 kB │ gzip:  12.05 kB
dist/assets/index-DI5J9_11.js                              362.63 kB │ gzip: 110.15 kB