# Event Ticket Booking System

## About

A web app for booking tickets to concerts, conferences, sports matches and plays. Users sign up, search upcoming events by name, venue, category, date and price, book tickets, and see or cancel their bookings in My Bookings. Admins create, edit and delete events and add seats. Seats are taken with one atomic database update, so two people can't book the same last seat.

## Tech stack

- **Backend:** NestJS 12 (TypeScript, ESM), Prisma ORM 7 with PostgreSQL 16, JWT auth with bcrypt-hashed passwords, `class-validator` DTOs
- **Frontend:** React 19, Vite 8, TypeScript, Tailwind CSS 4
- **Tests:** Vitest and Supertest e2e tests against a separate `ticketing_test` database
- **Database:** PostgreSQL in Docker (`docker-compose.yml`)

## Run locally

You need Node.js 22 or later and Docker.

```bash
# 1. Start PostgreSQL
docker compose up -d

# 2. Backend setup
cd backend
cp .env.example .env          # DATABASE_URL matches docker-compose.yml; set JWT_SECRET to any long random string
npm install
npx prisma generate           # writes the Prisma Client to src/generated/prisma
npx prisma migrate deploy     # creates the tables
npx prisma db seed            # demo admin and demo events

# 3. Start the backend (http://localhost:3000/api)
npm run start:dev

# 4. Start the frontend in a second terminal (http://localhost:5173)
cd frontend
npm install
npm run dev
```

The frontend proxies `/api` to the backend on port 3000, so no CORS setup is needed.

To run the tests: `cd backend && npm run test:e2e`. They create and empty their own `ticketing_test` database, so your app data stays as it is.

## Admin login

The seed ([`backend/prisma/seed.ts`](backend/prisma/seed.ts)) creates this admin account:

- **Email:** `admin@demo.test`
- **Password:** `demo-pass-123`

New accounts from the sign-up page are regular users. The seed also adds 9 demo events: 8 upcoming (one sold out, one with only 7 seats left) and one from yesterday, which the app hides.

## Screenshots

| | |
|---|---|
| Sign in ![Sign in](docs/screenshots/01-login.png) | Sign up ![Sign up](docs/screenshots/01b-signup.png) |
| Events dashboard ![Events dashboard](docs/screenshots/02-events-dashboard.png) | Search as you type ![Search](docs/screenshots/03-events-search.png) |
| Booking drawer ![Booking](docs/screenshots/04-booking-dialog.png) | My Bookings ![My Bookings](docs/screenshots/05-my-bookings.png) |
| Admin: events and new event ![Admin events](docs/screenshots/06-admin-manage-events.png) | Admin: edit event and add seats ![Admin edit](docs/screenshots/07-admin-edit-event.png) |

## Test report

The full output of the last run, with coverage, is in [`docs/test-report.txt`](docs/test-report.txt): 4 test files and 65 tests pass, with 98.43% statement coverage.

![Test summary](docs/screenshots/08-test-summary.png)

## My AI Usage

### AI tools used

- **Claude Code** (Anthropic) in VS Code.
- **NestJS agent skills** (`@nestjs/skills` v0.1.4), installed in [`backend/.claude/skills/`](backend/.claude/skills/):
  - `nestjs` – project setup, layout and module system
  - `nestjs-feature` – modules, controllers, services, validation, error responses
  - `nestjs-auth` – registration, login, JWT and role-based access
  - `nestjs-data` – database setup, entities, migrations, transactions
  - `nestjs-testing` – unit and e2e tests with `@nestjs/testing`
  - `nestjs-production` – config, logging, health checks, OpenAPI

- **Prisma agent skills** for Prisma ORM 7 (from [`prisma/skills`](https://github.com/prisma/skills), recorded in [`backend/skills-lock.json`](backend/skills-lock.json)), also in [`backend/.claude/skills/`](backend/.claude/skills/):
  - `prisma-cli` – `prisma init`, `generate`, `migrate` and `db` commands
  - `prisma-client-api` – Prisma Client queries, filters and CRUD operations

  Claude Code loads these when working in the backend, so the code it writes follows current NestJS and Prisma conventions.

- **frontend-design skill** – used for the design pass of the frontend.
- **Playwright MCP** – Claude Code drove the app in a real browser with it to check each flow and take the screenshots.
- **ponytail plugin** for Claude Code – keeps changes to the smallest complete diff and makes Claude Code end each reply with what it skipped or didn't check.
- **Claude chat** (claude.ai) – outside the editor I used it for the setup commands (Nest CLI, Prisma, Docker), to ask how things work (NestJS modules and guards, Prisma 7, JWT, red-green TDD and so on) and to understand errors before fixing them. Those conversations aren't in `prompts/`.

The full Claude Code transcripts are in [`prompts/claude-code/`](prompts/claude-code/) (JSONL, one file per session, unedited except that my personal email address is redacted).

### Log

- **Repository cleanup and `.gitignore`.** I gave Claude Code the assessment brief and asked it to remove anything not needed for the project. Only Claude Code is used here, so it deleted the copies of the agent skills that the tooling had made for other AI tools (Cursor, Devin, Windsurf and generic `.agents/` folders). It also wrote a root [`.gitignore`](.gitignore) for dependencies, build output, test coverage, `.env` files, logs, other AI tools' folders, the generated Prisma Client and editor files. I checked that `.env` is ignored and the assessment PDF stays out of the repository.
- **Prisma setup, and the switch from Prisma 8 to 7.** I asked Claude Code to run the Prisma setup commands. `prisma@latest` installed a Prisma 8 release candidate, so I asked it to remove everything Prisma 8 had added and set up the stable Prisma 7 instead. It configured the `prisma-client` generator (ESM output to `backend/src/generated/prisma`, which is gitignored), the `@prisma/adapter-pg` driver adapter that Prisma 7 needs, and [`backend/prisma.config.ts`](backend/prisma.config.ts) for the schema path and `DATABASE_URL`. It then added the `User` model with a `Role` enum and the `init` migration. It recreated the Docker database volume to drop the sample tables Prisma 8 had made. `prisma init` had also copied agent skills for other AI tools (`.windsurf/`, `.agents/`), so it deleted those and reinstalled only the two Prisma skills, as plain copies for Claude Code. Two problems came up later:
  - On Windows, the Prisma CLI can't read its config when the path starts with a lowercase drive letter (`c:\` instead of `C:\`). Running it from a `C:\` path fixes this.
  - In Prisma 7, `migrate dev` no longer regenerates the client. After adding the events table, the TypeScript build failed because the `Category` type didn't exist yet, so `npx prisma generate` now runs after every schema change.
- **Registration e2e test (red).** I asked Claude Code for boilerplate for the registration end-to-end test. It wrote [`backend/test/auth.e2e-spec.ts`](backend/test/auth.e2e-spec.ts) with one real test (`POST /api/auth/register` returns the new user without the password) and placeholder `todo` tests for duplicate emails, invalid input and blocking self-registration as ADMIN. It also added [`backend/src/app.setup.ts`](backend/src/app.setup.ts) so the app and the tests use the same `/api` prefix. The test fails with 404 because the endpoint doesn't exist yet, which is the "red" step.
- **Prisma service.** I asked Claude Code for only the boilerplate of [`backend/src/prisma/prisma.service.ts`](backend/src/prisma/prisma.service.ts). It wrote a Nest service that extends the generated Prisma Client. The service connects through the `@prisma/adapter-pg` adapter that Prisma 7 requires, reads `DATABASE_URL` through `ConfigService`, and connects or disconnects when the app starts and stops.
- **Prisma module.** I asked Claude Code for only the boilerplate of [`backend/src/prisma/prisma.module.ts`](backend/src/prisma/prisma.module.ts), with no logic. It wrote a Nest module that provides and exports `PrismaService`, so other modules can import it.
- **Auth service and controller.** I asked Claude Code for boilerplate for [`auth.service.ts`](backend/src/auth/auth.service.ts) and [`auth.controller.ts`](backend/src/auth/auth.controller.ts), with no logic. It added a `POST /api/auth/register` route that passes my `RegisterDto` to `AuthService.register()`. For now that method only throws `501 Not Implemented`. It also made `AuthModule` import `PrismaModule` so the service can use the database. The registration test now fails with 501 instead of 404, so the route is reached and only the logic is missing.
- **Login DTO.** I asked Claude Code to create [`login.dto.ts`](backend/src/auth/dto/login.dto.ts). It wrote a `LoginDto` with `email` (`@IsEmail`) and `password` (`@IsString`), in the same style as my `RegisterDto`.
- **Login validation tests.** I wrote the login e2e tests myself and asked Claude Code to finish the last `todo` in the same style. It replaced it with two tests: `POST /api/auth/login` without an email returns 400, and without a password returns 400.
- **Events e2e test setup.** I asked Claude Code to create the events test file with only the setup and no test cases. It wrote [`backend/test/events.e2e-spec.ts`](backend/test/events.e2e-spec.ts), which starts the app in `beforeAll` (using `configureApp`, the same way as the auth tests) and closes it in `afterAll`.
- **JWT auth guard.** I asked Claude Code to make a JWT auth guard. It wrote [`backend/src/auth/jwt-auth.guard.ts`](backend/src/auth/jwt-auth.guard.ts). The guard reads the `Authorization: Bearer <token>` header and checks the token with the `JwtService` my `AuthModule` already registers. It returns 401 when the token is missing or invalid, and otherwise puts the token's contents (`sub`, `role`) on `request.user`. It also wrote a small unit test with three cases (no token, an invalid token and a valid token), which I removed before committing; the guard is covered by the e2e tests instead. While doing this it found that I had installed `@nestjs/jwt` in the repository root instead of `backend/`, so it added it to `backend/package.json`.
- **Events test login helper.** I asked Claude Code to add a helper inside the events test suite. It wrote `registerAndLogin()` in [`events.e2e-spec.ts`](backend/test/events.e2e-spec.ts). The helper registers a user with a unique email and the same fixed password as the auth tests, logs in, and returns the access token for calling protected event routes.
- **Valid event helper.** I asked Claude Code to add a `validEvent()` helper below `registerAndLogin()` and use it in my last test. The helper returns a valid event body with every field the brief lists (code, name, venue, category, date and time, ticket price, seats available). Each call gets a unique code, and the date is 30 days ahead so the event is upcoming. My "block user from POST /api/events with 403" test now sends this body. Claude Code also had that test log in first, because without a token the guard returns 401 before the role check that gives 403 ever runs.
- **Admin guard.** I asked Claude Code to create an admin guard in the auth folder. It wrote [`backend/src/auth/admin.guard.ts`](backend/src/auth/admin.guard.ts), which lets a request through only when `request.user.role` is `ADMIN` and otherwise returns 403. It's meant to run after `JwtAuthGuard`, which sets `request.user`. It also wrote a unit test with three cases (an admin, a regular user and a request with no user), which I removed as well; the e2e tests check the 403s.
- **Event table.** I asked Claude Code to add an events table to [`schema.prisma`](backend/prisma/schema.prisma) with id, code, name, venue, category, date and time, ticket price, seats available, and created and updated times. It added an `Event` model with a unique `code`. It also added a `Category` enum (`CONCERT`, `CONFERENCE`, `SPORTS`, `THEATRE`, the examples in the brief) and stored `ticketPrice` as `Decimal(10, 2)` so prices are never rounded. Then it created and applied the `add_events` migration.
- **Create event DTO.** I asked Claude Code to create [`create-event.dto.ts`](backend/src/events/dto/create-event.dto.ts). It wrote a `CreateEventDto` in the same `class-validator` style as my auth DTOs. Code, name and venue must be non-empty text. The category must be one of the `Category` values. The date must be an ISO date string. The ticket price must be a number of 0 or more with at most 2 decimal places, and seats available must be a whole number of 0 or more.
- **Invalid event tests.** I asked Claude Code for an events test that expects 400 for invalid data, such as negative seats. It wrote one `it.each` test in [`events.e2e-spec.ts`](backend/test/events.e2e-spec.ts) that sends `validEvent()` with one bad field each time, as an admin. The bad fields are negative seats, fractional seats, a negative ticket price, an unknown category, an invalid date and an empty name. Each must get a 400.
- **Upcoming events test (red).** I asked Claude Code for a test that `GET /api/events` returns only upcoming events. The test creates one event 30 days ahead and one from yesterday, then checks the response body contains the future event's code and not the past one's. It fails for now, because my `findall()` still returns an empty list.
- **Search, update and delete events (TDD).** I gave Claude Code the requirements for these three endpoints and asked for the same red-green commits as before. For each endpoint it first committed failing e2e tests, then the code that makes them pass:
  - `GET /api/events/search` is for logged-in users. It has optional filters for name and venue (part of the text, any case), category, a date range (`from`/`to`) and a price range (`minPrice`/`maxPrice`), and an invalid filter gets 400. The tests give each event a unique venue or name, so leftover events from earlier runs can't affect the results.
  - `PUT /api/events/:id` is admin only and takes a full event body checked by `CreateEventDto`. Another event's code gets 409 and an unknown id gets 404.
  - `DELETE /api/events/:id` is admin only and returns 204. An unknown id gets 404.

  Claude Code moved the Prisma error handling (duplicate code → 409, not found → 404) into one helper that create, update and delete share. The two "unknown id gets 404" tests already passed before their routes existed, because any missing route also returns 404, so they only prove something now. All 36 e2e tests pass.
- **Bookings (TDD).** I asked Claude Code to add booking tickets, adding seats, my bookings and cancelling in the same red-green style, following every booking rule in the brief, with an atomic seat decrement so two people can't overbook. It first moved the shared e2e helpers (login, valid event, create events) into [`backend/test/helpers.ts`](backend/test/helpers.ts), then added a `Booking` table (user, event, tickets, total price, booked-at time, `CONFIRMED`/`CANCELLED` status) and wrote [`backend/test/bookings.e2e-spec.ts`](backend/test/bookings.e2e-spec.ts) one endpoint at a time:
  - `POST /api/events/:id/book` takes `{ tickets }`, which must be a whole number of at least 1. Seats are taken with one conditional database update ("only if the event hasn't started and has enough seats"), so concurrent requests can't oversell. A test fires 10 parallel 1-ticket bookings at a 5-seat event and expects exactly 5 to succeed. Too many tickets or a past event gets 400 and the seats don't change. The total price uses the ticket price at booking time.
  - `POST /api/events/:id/add-seats` is admin only and takes `{ seats }` (a whole number of at least 1). An unknown event gets 404.
  - `GET /api/bookings/me` lists only the user's own bookings, newest first, with each event. A test checks the total price stays the same after an admin changes the ticket price.
  - `POST /api/bookings/:id/cancel` works only for the owner (403 otherwise), only before the event starts (400), and only once (409). It gives the seats back in the same transaction, and a test with two parallel cancels checks the seats come back only once.

  Deleting an event that has bookings now gets 409, so booking history is never lost. The "unknown id gets 404" tests passed before their routes existed, as before. All 65 e2e tests pass.
- **Frontend.** I asked Claude Code to build the frontend in [`frontend/`](frontend/) with Vite, React, TypeScript and Tailwind: sign-in and sign-up, an events dashboard with search and filters, booking with a ticket picker that is disabled when an event is sold out or has started, My Bookings with cancel, and admin screens for events and seats. I asked it to get every page working against the API first and then design it with the frontend-design skill, with a mobile layout completely different from the desktop one.
  - First pass: plain pages wired to the real API through a Vite proxy, so the backend needed no CORS change. Claude Code drove each flow in a real browser with Playwright (sign up, search, book, sold-out and started events, cancel, create, edit, add seats, delete, and the 409 for deleting a booked event).
  - Design pass: each event is a ticket stub with a large date, colour-coded by category, set in Big Shoulders Display and Figtree. Desktop has a header with tabs, a filter sidebar, a ticket grid, a booking drawer and a two-pane admin view. Mobile has a bottom tab bar, category chips, a filter sheet, stacked stubs and bottom sheets for booking and editing. Search updates as you type, and seat counts and bookings refresh after every action.
  - The browser checks caught two bugs that Claude Code fixed: the cancel confirmation stayed on screen after cancelling, and the admin edit form kept an old seat count after "Add seats", so saving would have undone it.
- **Separate test database.** The e2e tests had been writing into the same database the app uses, which left about 480 test events in the app. I asked Claude Code to give the tests their own database and delete the test data. [`backend/vitest.config.e2e.ts`](backend/vitest.config.e2e.ts) now points the tests at the dev database's name plus `_test` (`ticketing_test`). [`backend/test/global-setup.ts`](backend/test/global-setup.ts) runs `prisma migrate deploy` on it, which creates the database the first time, and empties it before each run. It refuses to run on any database whose name doesn't end in `_test`. Claude Code then deleted the test users (`@test.io`), test events (`EVT-…`) and their bookings from the dev database in one transaction, keeping the real accounts and demo events. All 65 e2e tests pass on the new database.
- **Screenshots, seed and README.** I asked Claude Code to take screenshots of every screen with Playwright, then to write the README sections and copy the session transcripts into `prompts/`. There was no seed yet, so it wrote [`backend/prisma/seed.ts`](backend/prisma/seed.ts) (run with `npx prisma db seed`, through `tsx`). The seed creates the demo admin and the demo events the app already used. Running it again resets the admin's password but leaves events that already exist alone. It also added [`backend/.env.example`](backend/.env.example) and a screenshot of the test summary, and copied the transcripts with my email address redacted.
- **Final README pass.** I asked Claude Code to add anything from our sessions that the README was missing. It added the Prisma setup and the switch from Prisma 8 to 7, listed Claude chat and the ponytail plugin under the tools, fixed two links to guard unit tests I had deleted, and refreshed the transcript copy for this session.

### Reflection
- Prisma@latest pulled the newest version so i switchec back to a stable version 8
- claude code added more than just boiler plate code for reg testing so i understood the code line by line
- test was failing due to catching wrong error in db p2002 instead of P2002
