# How it works

A tour of the system for people who want to understand, customize or contribute to it.

---

## Big picture

The whole product is **one Next.js 14 application** (App Router) deployed on Vercel.

- **Pages** live in `src/app`, grouped by audience:
  - `(student)` holds the dashboard, routine, announcements, exams, resources, polls, study groups, profile and settings.
  - `(admin)` holds the class representative and super admin tools.
  - `(auth)` holds the login and error pages.
- **The API** lives in `src/app/api/v1/**`. Pages fetch data from it with SWR.
- **Data** is stored in PostgreSQL (Neon), accessed with Prisma (`prisma/schema.prisma`). `src/lib/database-url.ts` adds Neon's pooling and wake-up timeout options to `DATABASE_URL`.
- **Public pages** (landing, login, robots, sitemap) are pre-rendered and served from Vercel's CDN; signed-in pages render per request.
- **Files** are stored in Google Drive; only their metadata is stored in the database.
- **Platform settings** (branding, access rules, routine rules) are stored as one JSON row in the `system_configs` table. The server loads them with `getAppSettings()` in `src/lib/app-settings.ts`, and client components read them through `useAppSettings()`.

---

## Roles

| Role | Who | Can do |
|---|---|---|
| `student` | Everyone who signs in | View the routine, announcements, exams and resources; vote in polls; join study groups; tick off submissions |
| `admin` | Class representatives | Everything a student can, plus manage announcements, files, exams, the routine and routine changes, polls and courses |
| `super_admin` | The account in `SUPER_ADMIN_EMAIL` | Everything an admin can, plus Users & roles, Audit log, Drives, Platform Setup and semester transition |

Promote students to admin under **Admin → Users**. The super admin role can't be granted from the UI; it comes only from `SUPER_ADMIN_EMAIL`.

---

## Sign-in flow

Sign-in is implemented in `src/lib/auth.ts` with NextAuth v5.

1. **Google sign-in (everyone).** When Google returns the user:
   - The `SUPER_ADMIN_EMAIL` account is always allowed in and is saved with the `super_admin` role.
   - For everyone else, the **allowed email domain** and **roster mode** from Platform Setup are checked. A rejected user is sent to `/auth/error` with the reason.
   - The user row is created or updated (name, avatar, last login).
2. **Email + password (admins).** An admin who has set a password in Settings → Security can use the *Admin* tab. When 2FA is on, the TOTP code is checked too. Students can't use this route in production unless listed in `TEST_ACCOUNT_EMAILS`.
3. Sessions are JWTs stored in a cookie. `src/middleware.ts` sends visitors without a session to `/login`, and the page layouts re-check the role against the database.

**Onboarding:** while Platform Setup has never been saved, the student layout redirects the super admin to `/admin/setup`.

---

## Class routine engine

This is the most distinctive part of the app. The code is in `src/lib/routine-logic.ts` (pure functions, unit-tested in `test/unit/routine-logic.test.ts`) and `src/lib/routine-queries.ts`.

### Building blocks

- **Base routine** (`base_routines`): the repeating weekly timetable. Each entry has a course, a day of the week, times, a room, and two targeting fields:
  - `targetGroup`: `ALL`, `ODD` or `EVEN`, saying which lab group attends.
  - `weekParity`: `ALL`, `ODD` or `EVEN`, saying which rotation week the class runs in.
- **Overrides** (`routine_overrides`): one-off changes on a specific date: `CANCELLED`, `MAKEUP`, `ROOM_CHANGE`, `TIME_CHANGE`.
- **Routine weeks** (`routine_weeks`): one row per calendar week, holding its working-week number, its type (`A` or `B`), and whether it is skipped (e.g. a holiday).

### How a student's week is built

1. **Which group is the student in?** With *Two groups by student ID*, an even last digit of the student ID means `EVEN` (Group 1) and an odd one means `ODD` (Group 2). With *No lab groups*, there is no group.
2. **Which week type is it?** Weeks are counted from the first recorded week, skipping weeks marked as skipped. Working week 1 is Type A, week 2 Type B, and so on. When an admin skips a holiday week in **Admin → Routine → Week Manager**, the numbering of later weeks shifts, so the A/B rotation stays correct.
3. **Which lab week applies to this student?** In a Type A week, Group EVEN follows the `EVEN` schedule and Group ODD follows the `ODD` schedule; in Type B they swap. Each group therefore does its lab sessions on alternating weeks.
4. **Filter:** keep classes for `ALL` plus the student's group, and classes whose `weekParity` is `ALL` or matches. With *Same routine every week*, the parity check is skipped.
5. **Apply overrides:** cancelled classes are marked, room and time changes replace the originals (the originals are kept for display), and makeup classes are added.
6. **Sort** by the configured working days, then by start time.

Results are cached per week and group (`routine:*` keys), and the cache is cleared whenever the routine, an override or Platform Setup changes.

---

## Announcements & notifications

- Admins create announcements with a type (general, exam, urgent, …) and optional course tags.
- Publishing an announcement creates **in-app notifications** (`notifications` table, shown under the bell icon) and, if Firebase is configured, sends **push notifications** to every registered device (`push_tokens`). The code is in `src/lib/notifications.ts` and `src/lib/fcm.ts`.
- Routine changes (overrides) notify students the same way.

## Files & Google Drive

- Admins upload files from **Admin → Files**. They go straight from the browser to Google Drive through a resumable upload session, so large files never pass through Vercel's servers. The `file_uploads` table stores the Drive ID, course and category.
- The super admin connects one or more Google accounts under **Admin → Drives**. Each connection's refresh token is stored in `connected_drives`.
- **Shared Drive folders** can be linked to a course, and their subfolders are synced into the resources page.

## Exams, polls, study groups

- `exams` hold both exams and assignments (`type`). Assignments have submission links, and students tick them off in `assignment_submissions`.
- `polls` store their options as JSON; each user gets one `poll_votes` row per poll.
- `study_groups` / `study_group_members` let students create and join groups, optionally limited to one lab group.

## Caching & live updates

- **API cache:** `src/lib/cache.ts` uses Upstash Redis when configured, and otherwise an in-memory cache per server instance.
- **ETags:** API responses carry ETags, so unchanged data returns `304 Not Modified`.
- **Live updates:** routes that change data publish an event (`src/lib/publish-event.ts`). Browsers subscribe through Server-Sent Events at `/api/v1/events` and refresh the affected SWR keys. This needs `REDIS_URL`; without it, updates show up the next time a page loads.
- **Offline:** the PWA service worker (`worker/`, generated by `@ducanh2912/next-pwa`) caches pages and recent API responses.

---

## Project layout

```
prisma/schema.prisma        Database schema (source of truth)
database/setup.sql          The same schema as SQL, for the Neon SQL Editor (plus security, verify and index scripts)
src/
  app/
    page.tsx                Landing page (galaxy background, boot screen, GSAP animations)
    (auth)/                 Login and auth error pages
    (student)/              Student pages
    (admin)/admin/          Admin pages; setup/ is Platform Setup
    api/v1/                 REST API
    api/cron/               Scheduled jobs (see vercel.json)
  components/               UI components (admin/, routine/, layout/, animations/, providers/ …)
  lib/
    app-settings.ts         Platform Setup: load and save settings
    auth.ts                 NextAuth configuration and sign-in rules
    routine-logic.ts        Routine engine (pure functions)
    routine-queries.ts      Routine engine (database + cache)
    google-drive.ts         Google Drive client
    notifications.ts, fcm.ts  In-app and push notifications
  middleware.ts             Redirects visitors without a session
public/                     Logo, PWA icons, service workers
test/, src/**/__tests__/    Vitest unit and integration tests
e2e/                        Playwright end-to-end tests
```
