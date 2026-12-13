# Eventra — Event Ticket Booking System

Eventra is a full-stack event ticket booking application developed for the Incubyte Software Craftsperson assessment. It allows customers to discover events, reserve tickets and manage their bookings, while administrators can manage events and ticket availability through a dedicated workspace.

The project focuses on reliable booking operations, role-based access control, meaningful automated tests and a responsive user experience.

## Features

### Customer experience

- Register and sign in using email and password.
- Browse upcoming events and search by name, venue, category, date range and price range.
- Open event details directly using a URL.
- Book a valid quantity of tickets and view the booking confirmation.
- View upcoming, past and cancelled bookings, and copy booking references.
- Cancel eligible bookings before the event starts.
- Receive clear feedback for sold-out events, validation failures and uncertain booking outcomes.

### Administrator experience

- Sign in through the shared login page and access a dedicated admin workspace.
- View upcoming event statistics and available ticket inventory.
- Search, filter and manage upcoming events.
- View event details, create events and edit event information.
- Add seats through a structured inventory confirmation dialog.
- Delete eligible events through an explicit confirmation dialog.
- Review schedule changes and receive validation, success and error feedback.

## Technology stack

| Layer | Technologies |
| --- | --- |
| Frontend | React 19, React Router 7, Vite 8, HTML5, CSS3, Tailwind CSS 4 |
| Backend | Node.js, Express 5, JavaScript (ES modules) |
| Database | MongoDB Atlas, Mongoose 9 |
| Authentication | JSON Web Tokens (JWT), bcryptjs |
| Validation | Zod |
| Testing | Vitest, Supertest, React Testing Library, jsdom, V8 coverage |
| Tooling | ESLint, Git, npm |

## Architecture

```mermaid
flowchart TD
    U[Customer SPA] --> API[Express REST API]
    A[Admin workspace] --> API
    API --> M[Authentication, authorization and validation]
    M --> AUTH[Auth module]
    M --> E[Events module]
    M --> B[Bookings module]
    AUTH --> DB[(MongoDB)]
    E --> DB
    B --> DB
```

The React single-page application communicates with the backend through a REST API. Authentication and authorization are enforced on the server, not just through frontend route guards. The backend separates routing, validation, controllers, services and persistence responsibilities.

MongoDB transactions and conditional inventory updates protect booking and cancellation operations against concurrent requests. Booking records retain their original ticket price, and timestamps are stored in UTC.

See [Architecture](docs/architecture.md) for a more detailed explanation of the design decisions.

## Getting started

### Prerequisites

- Node.js 24.x (recommended; see `frontend/package.json` for supported Node versions).
- npm and Git.
- A MongoDB Atlas cluster or a MongoDB deployment that supports transactions (replica set or sharded cluster).
- A MongoDB database user with appropriate access and, for Atlas, network access configured for your environment.

### 1. Clone the repository and install dependencies

Clone this repository using its GitHub URL, open the repository root in a terminal, and run:

```bash
npm --prefix backend install
npm --prefix frontend install
```

### 2. Configure the backend

Copy the example environment file:

```bash
cp backend/.env.example backend/.env
```

On Windows, these commands can be run in Git Bash. Edit `backend/.env` with your own values:

```dotenv
PORT=5000
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-url>/?retryWrites=true&w=majority
MONGODB_DB_NAME=event_ticket_booking
CLIENT_URL=http://localhost:5173
JWT_SECRET=<replace-with-a-long-random-secret>
JWT_EXPIRES_IN=1d
ADMIN_NAME=Initial Admin
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=<replace-with-a-strong-password>
```

| Variable | Purpose |
| --- | --- |
| `PORT` | Backend HTTP port. |
| `MONGODB_URI` | MongoDB connection string. |
| `MONGODB_DB_NAME` | Application database name. |
| `CLIENT_URL` | Allowed frontend origin. |
| `JWT_SECRET` | Private signing secret for authentication tokens. |
| `JWT_EXPIRES_IN` | Token validity period. |
| `ADMIN_NAME` | Initial administrator's name. |
| `ADMIN_EMAIL` | Initial administrator's email. |
| `ADMIN_PASSWORD` | Initial administrator's password. |

Replace all placeholders before running the application. Keep database credentials, JWT secrets and administrator passwords out of Git. Only example environment files should be committed.

### 3. Configure the frontend

```bash
cp frontend/.env.example frontend/.env
```

The default local configuration is:

```dotenv
VITE_API_BASE_URL=http://localhost:5000/api
```

If you change the backend port or frontend origin, update the corresponding environment variables. Do not put secrets into `VITE_` variables, because these are exposed to the browser.

### 4. Create the initial administrator

```bash
npm --prefix backend run seed:admin
```

Use the email and password configured in `backend/.env` to sign in as the initial administrator. Regular customers can register through the application.

The administrator seed is intended to be idempotent. Changing `ADMIN_PASSWORD` in the environment does not reset an existing account's stored password.

### 5. Populate demo events (optional)

To populate the development catalog with sample events, follow the [demo event seeding guide](docs/demo-events.md). The backend provides the following script:

```bash
NODE_ENV=development npm --prefix backend run seed:events
```

Use the development database and follow the safety requirements in the seeding guide. Demo events are optional; an administrator can also create events through the UI.

### 6. Start the application

Open two terminals in the repository root.

**Terminal 1 — Backend**

```bash
npm --prefix backend run dev
```

**Terminal 2 — Frontend**

```bash
npm --prefix frontend run dev
```

| Service | Default URL |
| --- | --- |
| Frontend | http://localhost:5173 |
| Backend API base URL | http://localhost:5000/api |

Open the frontend URL in your browser. Customers and administrators use the same login page; the administrator is directed to the admin workspace after authentication.

## API overview

Protected endpoints require the `Authorization: Bearer <token>` header. Administrative mutations additionally require the `ADMIN` role.

| Method | Endpoint | Access |
| --- | --- | --- |
| POST | `/api/auth/register` | Public |
| POST | `/api/auth/login` | Public |
| GET | `/api/events` | Authenticated |
| GET | `/api/events/search` | Authenticated |
| GET | `/api/events/:id` | Authenticated |
| POST | `/api/events` | Admin |
| PUT | `/api/events/:id` | Admin |
| DELETE | `/api/events/:id` | Admin |
| POST | `/api/events/:id/book` | Authenticated |
| POST | `/api/events/:id/add-seats` | Admin |
| GET | `/api/bookings/me` | Authenticated |
| POST | `/api/bookings/:id/cancel` | Booking owner |

The event-details endpoint is an additional endpoint supporting direct navigation and page refresh in the SPA.

See the [API reference](docs/api-reference.md) for request examples and response details.

## Business rules

- Event codes must be unique.
- Ticket quantities must be positive whole numbers and cannot exceed available seats.
- Events that have already started cannot be booked.
- A successful booking reduces available inventory and stores the ticket quantity and price at the time of booking.
- Invalid booking requests must not modify inventory.
- Only the booking owner may cancel a confirmed booking before the event starts.
- A booking cannot be cancelled twice; successful cancellation restores its ticket quantity to available inventory.
- Administrators can add seats through a dedicated operation rather than directly editing inventory through the event form.
- Events with confirmed bookings cannot be deleted. Cancelled booking history is preserved under the existing deletion rules.

## Testing and development approach

Development followed a test-driven approach, particularly for backend business logic. The Git history contains separate Red and Green commits for major backend features, with refactoring where appropriate. Later frontend refinements were grouped into larger implementation batches while retaining focused regression tests.

Backend tests exercise authentication, authorization, validation, event management, booking, cancellation and concurrent inventory operations. Frontend tests cover component behaviour, routing, forms, API interactions and error handling using mocked API responses.

### Run the tests

Configure the backend's isolated test database before running its suite. Use `TEST_MONGODB_URI` for the test connection and keep the test database separate from `event_ticket_booking`. Follow the repository's backend test environment configuration; never run integration tests against development or production data.

```bash
# Backend
npm --prefix backend test
npm --prefix backend run test:coverage

# Frontend
npm --prefix frontend test
npm --prefix frontend run test:coverage
npm --prefix frontend run lint
npm --prefix frontend run build
```

### Final recorded test results

| Metric | Backend | Frontend |
| --- | ---: | ---: |
| Test files passed | 15 | 14 |
| Tests passed | 227 | 192 |
| Tests failed | 0 | 0 |
| Statement coverage | 87.26% | 86.16% |
| Branch coverage | 85.30% | 85.27% |
| Function coverage | 88.15% | 86.68% |
| Line coverage | 87.25% | 91.16% |

**Total: 419 passing tests across 29 test files.**

For the detailed results and testing limitations, see the [test report](docs/test-report.md).

## Application screenshots

<!--
Documentation checklist: replace this comment with the final screenshot gallery once the images have been saved in docs/screenshots/. Use the actual filenames. Suggested examples:

### Customer experience
![Explore homepage](docs/screenshots/user-explore.png)
![Event catalog](docs/screenshots/user-events.png)
![Ticket booking](docs/screenshots/user-booking.png)
![Booking history](docs/screenshots/user-my-bookings.png)

### Administrator experience
![Admin overview](docs/screenshots/admin-overview.png)
![Event management](docs/screenshots/admin-manage-events.png)
![Create event](docs/screenshots/admin-create-event.png)
![Edit event](docs/screenshots/admin-edit-event.png)
![Add seats](docs/screenshots/admin-add-seats.png)

### Responsive layout
![Mobile view](docs/screenshots/mobile-view.png)
-->

## My AI Usage

### Tools used

I used **ChatGPT** and **OpenAI Codex** during the development of Eventra.

### How I used AI

- **ChatGPT:** helped me understand the assessment requirements, plan the development phases, design the API and database structure, reason about booking concurrency, prepare implementation prompts, review test failures, evaluate frontend screenshots and organize documentation.
- **Codex:** assisted with writing implementation code and automated tests, debugging failures, refining frontend components and styles, and running verification commands.

