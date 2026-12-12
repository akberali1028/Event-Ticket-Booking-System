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

### Reflection
- Prisma@latest pulled the newest version so i switchec back to a stable version 8
- claude code added more than just boiler plate code for reg testing so i understood the code line by line
