# Backend test report

## Recorded results and evidence

This report describes saved results from the local Vitest 5.1.2 coverage run recorded on 12 December 2026 at 00:17:15 IST. The coverage artifacts were written at approximately 00:18:53 IST. The suite was not rerun while preparing this report.

Sources:

- Vitest's saved results under `backend/node_modules/.vite/vitest/`, recording all 14 integration test files in the same run.
- The developer-provided terminal output for `npm --prefix backend run test:coverage`, confirming individual test totals and a 97.34-second run duration.
- `backend/coverage/coverage-summary.json` and `backend/coverage/lcov.info`.
- The integration tests under `backend/tests/integration/` and their shared helpers.

| Result | Recorded value |
| --- | --- |
| Test files / integration suites | 14 |
| Passing test files | 14 |
| Failing test files | 0 |
| Total individual tests | 218 |
| Passing individual tests | 218 |
| Failing individual tests | 0 |
| Run duration | 97.34 seconds |

The cache stores file outcomes, durations, and failed-test names when applicable. Individual totals above come from the supplied terminal output, rather than inference from passing files or static test declarations.

| Integration test file | Passing tests |
| --- | --- |
| `booking.create.test.js` | 34 |
| `event.manage.test.js` | 29 |
| `auth.test.js` | 21 |
| `booking.cancel.test.js` | 19 |
| `event.seats.test.js` | 24 |
| `event.search.test.js` | 23 |
| `admin.test.js` | 11 |
| `booking.list.test.js` | 6 |
| `event.list.test.js` | 8 |
| `event.create.test.js` | 16 |
| `authorization.test.js` | 20 |
| `database.test.js` | 3 |
| `api.contract.test.js` | 3 |
| `health.test.js` | 1 |
| **Total** | **218** |

## Framework and database strategy

- Vitest runs JavaScript ES module tests in Node.js; Supertest exercises Express applications without starting the standalone server. The installed V8 provider measures coverage.
- Database integration tests use real MongoDB through Mongoose, including multi-document transactions. A transaction-capable replica set or sharded cluster, such as an appropriately configured Atlas deployment, is required. No in-memory database is used.
- `tests/helpers/testDb.js` loads `.env.test` explicitly and accepts `TEST_MONGODB_URI`. There is no fallback to `MONGODB_URI`; missing test configuration fails clearly.
- Connections force the database name to `event_ticket_booking_test`. `getTestDatabase()` checks that name before exposing the database used for fixture setup and cleanup.
- Fixtures use unique IDs, emails, event codes, and run identifiers. Cleanup targets owned documents or recognized stale-fixture namespaces; it does not drop the database. Corrupted fixtures are deliberately written through raw collections to bypass Mongoose validation.
- `fileParallelism: false` prevents integration files from interfering through the shared database. Individual race tests deliberately issue concurrent requests. Database setup, cleanup, and integration tests use 30-second timeouts where needed.
- Authentication tests use dedicated test secrets. Transaction failure injection and synthetic error routes exist only in tests.

## Actual coverage

Coverage includes all production JavaScript under `src/**/*.js`, including untested files. No business modules are excluded. Reports use text, HTML, JSON summary, and LCOV formats.

| Metric | Covered / total | Actual coverage |
| --- | --- | --- |
| Statements | 450 / 522 | 86.20% |
| Branches | 202 / 240 | 84.16% |
| Functions | 65 / 74 | 87.83% |
| Lines | 436 / 506 | 86.16% |

Coverage percentages describe executed code, not the proportion of business requirements proven correct.

### Coverage thresholds

The following quality targets were explicitly agreed with the developer and configured as global percentage thresholds in `backend/vitest.config.js`:

| Metric | Agreed threshold | Recorded baseline |
| --- | --- | --- |
| Statements | 86% | 86.20% |
| Branches | 84% | 84.16% |
| Functions | 87% | 87.83% |
| Lines | 86% | 86.16% |

These thresholds round down the verified baseline and allow little regression. They apply to the complete `src/**/*.js` scope, including startup code, rather than individually to each file. The saved baseline exceeds all four targets; the threshold-enabled command has not been rerun during report preparation. No source exclusions or automatic threshold updates were added.

## Required API endpoint coverage

The following 11 business endpoints have integration tests. All corresponding test files passed in the recorded run.

| Endpoint | Test file(s), relative to `backend/tests/integration/` | Main contracts exercised |
| --- | --- | --- |
| `POST /api/auth/register` | `auth.test.js` | USER creation, persistence, hashing, normalization, duplicates, concurrent creation, validation, rejected role injection |
| `POST /api/auth/login` | `auth.test.js` | Signed token, public user response, generic invalid credentials, missing credentials, password boundary login |
| `POST /api/events` | `event.create.test.js` | ADMIN access, persistence, normalized unique codes, required data, prices, inventory, optional HTTP(S) poster URL |
| `GET /api/events` | `event.list.test.js` | Authenticated USER/ADMIN access, future-only events, sold-out visibility, public details, empty result, date/ID ordering |
| `GET /api/events/search` | `event.search.test.js` | Combined filters, literal regex characters, inclusive prices and timestamps, full UTC date-only days, visibility, validation, date/ID ordering |
| `PUT /api/events/:id` | `event.manage.test.js` | ADMIN access, partial updates, unique codes, poster replacement/clearing, invalid IDs/data, rejected inventory/unknown/empty updates without mutation |
| `DELETE /api/events/:id` | `event.manage.test.js` | ADMIN access, physical deletion without history, confirmed-booking conflicts, archival with cancelled history, booking/deletion race |
| `POST /api/events/:id/add-seats` | `event.seats.test.js` | ADMIN access, atomic accumulation, concurrent additions, quantity validation, malformed persisted inventory, overflow, exact safe-integer limit |
| `POST /api/events/:id/book` | `booking.create.test.js` | Authenticated booking, references, historical prices, atomic inventory deduction, conflicts, overselling protection, rollback and retry |
| `GET /api/bookings/me` | `booking.list.test.js` | Strict ownership despite query parameters, all statuses, past events, original prices, populated posters, archived history, time/ID ordering |
| `POST /api/bookings/:id/cancel` | `booking.cancel.test.js` | Ownership, full cancellation, inventory restoration, time/status conflicts, concurrency, rollback, malformed inventory and overflow |

Additional suites cover `GET /api/health`, database connectivity/persistence/rollback, reusable JWT authorization, admin provisioning, and API error contracts. Health is additional to the 11 business endpoints.

## Authentication and authorization

- Registration and admin provisioning verify bcrypt hashes and normalized account roles. ASCII and multibyte passwords of exactly 72 UTF-8 bytes are accepted; longer values are rejected.
- Concurrent registrations for one normalized email produce one account and a conflict. Concurrent admin provisioning returns the same ADMIN account. Mixed registration/provisioning races preserve the winning account's role and hash, and an existing USER is never promoted.
- Repeated admin provisioning with a different password preserves the original hash. Public authentication responses exclude password material.
- Test-only protected routes reject missing/malformed headers, invalid, expired, tampered, future-`nbf`, HS384/HS512, missing-ID, string-payload, and malformed-ID tokens. Rejected tokens do not execute protected handlers.
- Deleted users are rejected. Role authorization uses the current database role; a stale ADMIN claim does not grant access to a current USER. Production event mutation endpoints also test unauthenticated and regular-user rejection.

## Booking and inventory integrity

- Competing booking requests cannot oversell the remaining inventory. Booking all remaining seats and repeated bookings are covered.
- Price snapshots remain unchanged when event prices change. Decimal arithmetic, invalid persisted prices, unsafe unit prices in paise, and overflowing booking totals are checked; rejected bookings leave inventory unchanged and create no booking.
- A test-only failure after booking persistence verifies rollback. A separate single labeled transient failure after a transactional write verifies a retry and exactly one committed booking and seat deduction.
- Cancellation preserves the original record, ticket quantity, and historical prices while restoring all booked seats. Double cancellation races restore inventory only once. Injected seat-restoration failure rolls back booking status and inventory.
- Cancellation racing with a new booking checks inventory conservation and both historical records. Cancellation racing with deletion checks that the event reference survives, cancellation history remains accessible, and deletion either conflicts or archives the event.
- Raw fixtures exercise string, null, absent, object, and array inventory across add-seats, booking, and cancellation. Cancellation rejection preserves the full stored booking and event. Numerical corruption tests cover unsafe/fractional counts; seat addition also covers negative counts. Model validation rejects unsafe inventory.
- Add-seats overflow is rejected, addition exactly to `Number.MAX_SAFE_INTEGER` succeeds, and cancellation restoration overflow is rejected without mutation.

## API error contracts

Tests assert JSON errors for malformed JSON (400), generic unhandled non-email duplicate-key conflicts (409), and ordinary validation/authentication/authorization/business failures. Service-level email and event-code conflicts retain their specific messages. Unknown and empty event updates are checked against an unchanged raw event snapshot.

## Reproducing results

Run from the repository root with the backend dependencies installed. Configure `TEST_MONGODB_URI` privately through the environment or `backend/.env.test`, using `backend/.env.test.example` as a guide. Use a dedicated test deployment with transaction support; do not supply development credentials as a substitute. No credentials belong in this report or committed files.

```sh
cd backend
npm test
npm run test:coverage
```

The coverage command writes `coverage/index.html`, `coverage/coverage-summary.json`, and `coverage/lcov.info` beneath `backend/`. Generated coverage files are ignored by Git.

To retain individual test totals for subsequent reports, use the installed JSON reporter as well as the terminal reporter:

```sh
npm test -- --reporter=default --reporter=json --outputFile=coverage/test-results.json
```

The `coverage/` directory should already exist from the coverage command above. Run the JSON-report command after generating coverage, since another coverage run may clean its output directory.

## Known limitations

- Results describe the recorded run, not a fresh execution of the current working tree. The supplied output contains Mongoose deprecation warnings and expected injected-error logs; those did not count as test failures. Subsequent cleanup and this threshold configuration have not been verified by another full database-connected run in this report.
- Remote database latency and deployment configuration affect reproducibility. These tests are not load, soak, failover, or multi-process stress tests. Concurrent requests alone do not prove every possible interleaving; one labeled retry is injected explicitly.
- `src/server.js` has 0% coverage. Standalone startup, signal handling, and process shutdown are not exercised. Several database connection-failure and configuration-error paths are also uncovered.
- Admin duplicate-key recovery remains uncovered in the recorded coverage even though concurrent provisioning tests pass: concurrent calls do not guarantee both reach insertion before either observes the winning account.
- Some database-error propagation, missing historical-event handling, and defensive middleware/service branches remain uncovered. A passing suite is not a security audit.
- Shared-database integration files intentionally run sequentially. Run the suite against a dedicated test database without another independent test process modifying it.
- The `src/**/*.js` coverage scope does not include `scripts/seedAdmin.js` or test helpers. Admin service behavior is tested, but CLI execution and every cleanup failure path are not measured by this report.
