# Database

The database is PostgreSQL, hosted on **Neon** in the standard deployment. The **source of truth** is [`prisma/schema.prisma`](../prisma/schema.prisma); [`database/setup.sql`](../database/setup.sql) is the same schema generated as SQL. Any Postgres 14+ works (Neon, Supabase, a local Docker container); nothing in the app is Neon-specific.

---

## Setting it up

**New Neon project:** open **Neon Console → your project → SQL Editor**, paste [`database/setup.sql`](../database/setup.sql) and click **Run**. Or run it from a terminal:

```bash
psql "$DIRECT_URL" -f database/setup.sql
```

It:
1. Creates the tables, enums, indexes and foreign keys.
2. Enables Row Level Security on every table and revokes all privileges from public data-API roles (Neon Data API: `anonymous`, `authenticated`; Supabase: `anon`, `authenticated`) when they exist.

It runs as one transaction, so a failure changes nothing. If the tables already exist, it stops with a clear message instead of half-applying.

| File | When to run it |
|---|---|
| [`database/setup.sql`](../database/setup.sql) | Once, on a new database |
| [`database/security.sql`](../database/security.sql) | Any time (rerunnable): after schema changes, after enabling Neon's Data API, or on a database created with an older setup file |
| [`database/verify-security.sql`](../database/verify-security.sql) | Any time (read-only): every row should show `rls_enabled = true` and `public_api_access = false` |
| [`database/performance-indexes.sql`](../database/performance-indexes.sql) | Once, on a database created with an older `setup.sql` (rerunnable) |

**Developers:** with `DATABASE_URL` and `DIRECT_URL` set, `npx prisma db push` creates the same tables and indexes, but not the lockdown. Run `database/security.sql` afterwards.

---

## Who can change data

| Who | Access | Why |
|---|---|---|
| The app server (Vercel) | Full | Connects as the database owner (`neondb_owner`) through `DATABASE_URL`. The owner isn't blocked by Row Level Security. |
| People with the connection string, or with access to your Neon account or project | Full | Keep these limited to the super admin. Rotate the role password in **Neon → Roles** if a string leaks. |
| Anyone using a public data API (Neon Data API or Supabase REST/GraphQL) | **None** | RLS is on with no policies, and every privilege is revoked |
| Students and CRs | Only through the app | Each API route checks the signed-in user's role before touching the database |

Neon exposes no public HTTP API unless you turn on its **Data API**. Even then, the lockdown keeps it closed; run `database/security.sql` again after enabling it.

---

## Tables

### People & access
| Table | Contents |
|---|---|
| `users` | Everyone who has signed in or been added by an admin. `role` is `student`, `admin` or `super_admin`. Also holds the profile (student ID, phone, …), the optional password hash and the 2FA secret. |
| `accounts`, `sessions` | Standard NextAuth tables. |
| `audit_logs` | Who did what: actor, action, target type and ID, and JSON metadata. |
| `push_tokens` | Firebase device tokens per user, for push notifications. |
| `notifications` | In-app notifications per user, with read/unread state. |

### Academics
| Table | Contents |
|---|---|
| `courses` | Course code (unique), name, credit hours, teacher, semester, type (theory/lab/sessional). |
| `announcements` | Title, rich-text body, type, published flag, author. |
| `announcement_courses` | Many-to-many link between announcements and courses. |
| `exams` | Exams **and** assignments (`type`): date, duration, room, syllabus, submission link/method, archive date. |
| `assignment_submissions` | A student's "submitted" tick for an exam/assignment (unique per student). |
| `polls`, `poll_votes` | Poll question with JSON options; one vote per user per poll. |
| `study_groups`, `study_group_members` | Groups with a member limit, meeting time and location, and optional lab-group targeting. |

### Class routine
| Table | Contents |
|---|---|
| `base_routines` | The weekly timetable: course, `dayOfWeek`, times, room, teacher, `targetGroup` (ALL/ODD/EVEN), `weekParity` (ALL/ODD/EVEN), `isLab`, semester, archive date. |
| `routine_overrides` | Date-specific changes: `CANCELLED`, `MAKEUP`, `ROOM_CHANGE`, `TIME_CHANGE`, optionally linked to a base routine. |
| `routine_weeks` | One row per calendar week: working-week number, A/B type, skipped flag and reason. |

### Files
| Table | Contents |
|---|---|
| `file_uploads` | Drive file ID/URL, MIME type, size, category, course, uploader, and the drive it lives on. |
| `connected_drives` | Google accounts connected by the super admin (label, email, refresh token). |
| `shared_drive_folders`, `shared_drive_subfolders` | Linked Google Drive folders (optionally per course) and their synced subfolders. |

### Configuration
| Table | Contents |
|---|---|
| `system_configs` | Key/value settings. `appSettings` holds the Platform Setup JSON; `currentSemester` holds the active semester. |

**Archiving:** the semester transition sets `archivedAt` on routines, overrides, exams and study groups. Every student and admin list filters on `archivedAt IS NULL`, so old semesters disappear from view without being deleted.

---

## Backups & safe changes with Neon branches

A Neon **branch** is an instant copy of the database that shares storage with the original.

- **Before a semester transition or a schema change:** Neon Console → **Branches** → **Create branch** from `main` (e.g. `before-2026-summer`). If something goes wrong, restore from it or point `DATABASE_URL` at it.
- **Point-in-time restore:** Neon keeps a short history window, and the free plan's is limited. **Restore** can rewind `main` within it.
- **Plain SQL export:** `pg_dump "$DIRECT_URL" > backup.sql`.

---

## Changing the schema

1. Edit `prisma/schema.prisma`.
2. Apply it to a **development branch**, not `main`: create a Neon branch, put its connection strings in your local `.env`, then run `npx prisma db push`.
3. Regenerate the SQL file so new deployers get the change:

   ```bash
   npm run db:setup-sql
   ```

   This rebuilds `database/setup.sql` from the Prisma schema, with the transaction, the "already set up" guard and the lockdown from `database/security.sql`. The lockdown loops over every table, so new tables are covered automatically.
4. Existing deployments need the change too. Put the `ALTER TABLE …` / `CREATE INDEX IF NOT EXISTS …` SQL in your release notes, or generate it against a copy of production:

   ```bash
   npx prisma migrate diff --from-url "$DIRECT_URL" --to-schema-datamodel prisma/schema.prisma --script
   ```

## Useful commands

```bash
npm run db:generate   # regenerate the Prisma client after schema changes
npm run db:setup-sql  # rebuild database/setup.sql from the schema
npm run db:studio     # browse and edit data in a local web UI
npm run db:seed       # optional: create the super admin user and three sample courses
```
