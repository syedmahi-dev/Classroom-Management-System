# Database

The database is PostgreSQL, hosted on Supabase in the standard deployment. The **source of truth** is [`prisma/schema.prisma`](../prisma/schema.prisma), and [`supabase/setup.sql`](../supabase/setup.sql) is the same schema generated as SQL.

---

## Setting it up

**Fresh Supabase project:** run `supabase/setup.sql` once in **SQL Editor**. It creates the tables, enums, indexes and foreign keys, and enables Row Level Security on every table.

**Why Row Level Security with no policies?** The app connects directly to Postgres through Prisma, as the `postgres` role, which bypasses RLS. Supabase also exposes every table through its public REST API using the `anon` key. Enabling RLS without policies closes that door, so nobody can read student data through the REST API.

**Alternative (developers):** with `DATABASE_URL` and `DIRECT_URL` set, `npx prisma db push` creates the same schema from `prisma/schema.prisma`.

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

---

## Changing the schema

1. Edit `prisma/schema.prisma`.
2. Apply it to your development database: `npx prisma db push`.
3. Regenerate the SQL file so new deployers get the change:

   ```bash
   npx prisma migrate diff --from-empty --to-schema-datamodel prisma/schema.prisma --script > supabase/setup.sql
   ```

   Then add back the header comment and the `ENABLE ROW LEVEL SECURITY` block at the end, including a line for any new table.
4. Existing deployments need the change applied as well. Include the `ALTER TABLE …` SQL in your release notes, or generate it with `npx prisma migrate diff --from-url "$DIRECT_URL" --to-schema-datamodel prisma/schema.prisma --script`.

## Useful commands

```bash
npm run db:generate   # regenerate the Prisma client after schema changes
npm run db:studio     # browse and edit data in a local web UI
npm run db:seed       # optional: create the super admin user and three sample courses
```
