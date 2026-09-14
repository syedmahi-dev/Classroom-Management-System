# Local development

## Requirements

- Node.js 20+
- A PostgreSQL database: a **Neon development branch** (Neon Console → Branches → Create branch, so you never touch production data), or Postgres running locally (e.g. `docker run -e POSTGRES_PASSWORD=postgres -p 5432:5432 postgres:16`)
- A Google OAuth client with `http://localhost:3000` as an authorized origin and `http://localhost:3000/api/auth/callback/google` as a redirect URI

## Setup

```bash
git clone https://github.com/YOUR-USERNAME/Classroom-Management-System.git
cd Classroom-Management-System
npm install
cp .env.example .env
```

Fill in `.env`. The minimum is `DATABASE_URL`, `DIRECT_URL`, `NEXTAUTH_URL=http://localhost:3000`, `NEXTAUTH_SECRET`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` and `SUPER_ADMIN_EMAIL`.
For local Postgres, both database URLs can be the same, e.g. `postgresql://postgres:postgres@localhost:5432/classroom`.

Create the tables:

```bash
psql "$DIRECT_URL" -f database/setup.sql   # or: npx prisma db push (no lockdown)
npm run db:seed         # optional sample data
```

Start the app:

```bash
npm run dev
```

Open http://localhost:3000 and sign in with the `SUPER_ADMIN_EMAIL` Google account. You'll land on Platform Setup.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | `prisma generate` + production build |
| `npm run lint` | ESLint (Next.js rules) |
| `npm run type-check` | TypeScript check |
| `npm test` | Vitest unit and integration tests |
| `npm run test:e2e` | Playwright end-to-end tests (`npx playwright install` first) |
| `npm run db:studio` | Prisma Studio, a UI for browsing data |

## Tests

The Vitest setup refuses to run unless `TEST_DATABASE_URL` is set, and it refuses any hosted Neon or Supabase URL, so tests can never wipe a real database. Point it at a **disposable local** database:

```bash
# macOS / Linux
TEST_DATABASE_URL=postgresql://postgres:postgres@localhost:5432/classroom_test npm test
# Windows PowerShell
$env:TEST_DATABASE_URL="postgresql://postgres:postgres@localhost:5432/classroom_test"; npm test
```

Pure unit tests (for example `test/unit/routine-logic.test.ts`) run without a live database. Integration and RBAC tests need that database to be running, with the schema pushed.

## Where to start reading

See [HOW_IT_WORKS.md](./HOW_IT_WORKS.md) for the architecture, and `src/lib/routine-logic.ts` for the routine engine.
