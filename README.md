# Event Ticket Booking System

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

### Log

- **Repository cleanup and `.gitignore`.** I gave Claude Code the assessment brief and asked it to remove anything not needed for the project. Only Claude Code is used here, so it deleted the copies of the agent skills that the tooling had made for other AI tools (Cursor, Devin, Windsurf and generic `.agents/` folders). It also wrote a root [`.gitignore`](.gitignore) for dependencies, build output, test coverage, `.env` files, logs, other AI tools' folders, the generated Prisma Client and editor files. I checked that `.env` is ignored and the assessment PDF stays out of the repository.
- **Registration e2e test (red).** I asked Claude Code for boilerplate for the registration end-to-end test. It wrote [`backend/test/auth.e2e-spec.ts`](backend/test/auth.e2e-spec.ts) with one real test (`POST /api/auth/register` returns the new user without the password) and placeholder `todo` tests for duplicate emails, invalid input and blocking self-registration as ADMIN. It also added [`backend/src/app.setup.ts`](backend/src/app.setup.ts) so the app and the tests use the same `/api` prefix. The test fails with 404 because the endpoint doesn't exist yet, which is the "red" step.
- **Prisma service.** I asked Claude Code for only the boilerplate of [`backend/src/prisma/prisma.service.ts`](backend/src/prisma/prisma.service.ts). It wrote a Nest service that extends the generated Prisma Client. The service connects through the `@prisma/adapter-pg` adapter that Prisma 7 requires, reads `DATABASE_URL` through `ConfigService`, and connects or disconnects when the app starts and stops.
- **Prisma module.** I asked Claude Code for only the boilerplate of [`backend/src/prisma/prisma.module.ts`](backend/src/prisma/prisma.module.ts), with no logic. It wrote a Nest module that provides and exports `PrismaService`, so other modules can import it.
- **Auth service and controller.** I asked Claude Code for boilerplate for [`auth.service.ts`](backend/src/auth/auth.service.ts) and [`auth.controller.ts`](backend/src/auth/auth.controller.ts), with no logic. It added a `POST /api/auth/register` route that passes my `RegisterDto` to `AuthService.register()`. For now that method only throws `501 Not Implemented`. It also made `AuthModule` import `PrismaModule` so the service can use the database. The registration test now fails with 501 instead of 404, so the route is reached and only the logic is missing.
- **Login DTO.** I asked Claude Code to create [`login.dto.ts`](backend/src/auth/dto/login.dto.ts). It wrote a `LoginDto` with `email` (`@IsEmail`) and `password` (`@IsString`), in the same style as my `RegisterDto`.
- **Login validation tests.** I wrote the login e2e tests myself and asked Claude Code to finish the last `todo` in the same style. It replaced it with two tests: `POST /api/auth/login` without an email returns 400, and without a password returns 400.
- **Events e2e test setup.** I asked Claude Code to create the events test file with only the setup and no test cases. It wrote [`backend/test/events.e2e-spec.ts`](backend/test/events.e2e-spec.ts), which starts the app in `beforeAll` (using `configureApp`, the same way as the auth tests) and closes it in `afterAll`.
- **JWT auth guard.** I asked Claude Code to make a JWT auth guard. It wrote [`backend/src/auth/jwt-auth.guard.ts`](backend/src/auth/jwt-auth.guard.ts). The guard reads the `Authorization: Bearer <token>` header and checks the token with the `JwtService` my `AuthModule` already registers. It returns 401 when the token is missing or invalid, and otherwise puts the token's contents (`sub`, `role`) on `request.user`. It also wrote a small unit test, [`jwt-auth.guard.spec.ts`](backend/src/auth/jwt-auth.guard.spec.ts), with three cases: no token, an invalid token and a valid token. While doing this it found that I had installed `@nestjs/jwt` in the repository root instead of `backend/`, so it added it to `backend/package.json`.
- **Events test login helper.** I asked Claude Code to add a helper inside the events test suite. It wrote `registerAndLogin()` in [`events.e2e-spec.ts`](backend/test/events.e2e-spec.ts). The helper registers a user with a unique email and the same fixed password as the auth tests, logs in, and returns the access token for calling protected event routes.
- **Valid event helper.** I asked Claude Code to add a `validEvent()` helper below `registerAndLogin()` and use it in my last test. The helper returns a valid event body with every field the brief lists (code, name, venue, category, date and time, ticket price, seats available). Each call gets a unique code, and the date is 30 days ahead so the event is upcoming. My "block user from POST /api/events with 403" test now sends this body. Claude Code also had that test log in first, because without a token the guard returns 401 before the role check that gives 403 ever runs.
- **Admin guard.** I asked Claude Code to create an admin guard in the auth folder. It wrote [`backend/src/auth/admin.guard.ts`](backend/src/auth/admin.guard.ts), which lets a request through only when `request.user.role` is `ADMIN` and otherwise returns 403. It's meant to run after `JwtAuthGuard`, which sets `request.user`. It also wrote [`admin.guard.spec.ts`](backend/src/auth/admin.guard.spec.ts) with three cases: an admin, a regular user and a request with no user.
- **Event table.** I asked Claude Code to add an events table to [`schema.prisma`](backend/prisma/schema.prisma) with id, code, name, venue, category, date and time, ticket price, seats available, and created and updated times. It added an `Event` model with a unique `code`. It also added a `Category` enum (`CONCERT`, `CONFERENCE`, `SPORTS`, `THEATRE`, the examples in the brief) and stored `ticketPrice` as `Decimal(10, 2)` so prices are never rounded. Then it created and applied the `add_events` migration.
- **Create event DTO.** I asked Claude Code to create [`create-event.dto.ts`](backend/src/events/dto/create-event.dto.ts). It wrote a `CreateEventDto` in the same `class-validator` style as my auth DTOs. Code, name and venue must be non-empty text. The category must be one of the `Category` values. The date must be an ISO date string. The ticket price must be a number of 0 or more with at most 2 decimal places, and seats available must be a whole number of 0 or more.
- **Invalid event tests.** I asked Claude Code for an events test that expects 400 for invalid data, such as negative seats. It wrote one `it.each` test in [`events.e2e-spec.ts`](backend/test/events.e2e-spec.ts) that sends `validEvent()` with one bad field each time, as an admin. The bad fields are negative seats, fractional seats, a negative ticket price, an unknown category, an invalid date and an empty name. Each must get a 400.
- **Upcoming events test (red).** I asked Claude Code for a test that `GET /api/events` returns only upcoming events. The test creates one event 30 days ahead and one from yesterday, then checks the response body contains the future event's code and not the past one's. It fails for now, because my `findall()` still returns an empty list.
- **Search, update and delete events (TDD).** I gave Claude Code the requirements for these three endpoints and asked for the same red-green commits as before. For each endpoint it first committed failing e2e tests, then the code that makes them pass:
  - `GET /api/events/search` is for logged-in users. It has optional filters for name and venue (part of the text, any case), category, a date range (`from`/`to`) and a price range (`minPrice`/`maxPrice`), and an invalid filter gets 400. The tests give each event a unique venue or name, so leftover events from earlier runs can't affect the results.
  - `PUT /api/events/:id` is admin only and takes a full event body checked by `CreateEventDto`. Another event's code gets 409 and an unknown id gets 404.
  - `DELETE /api/events/:id` is admin only and returns 204. An unknown id gets 404.

  Claude Code moved the Prisma error handling (duplicate code → 409, not found → 404) into one helper that create, update and delete share. The two "unknown id gets 404" tests already passed before their routes existed, because any missing route also returns 404, so they only prove something now. All 36 e2e tests pass.

### Reflection
- Prisma@latest pulled the newest version so i switchec back to a stable version 8
- claude code added more than just boiler plate code for reg testing so i understood the code line by line
- test was failing due to catching wrong error in db p2002 instead of P2002
