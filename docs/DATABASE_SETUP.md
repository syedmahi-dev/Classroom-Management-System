# Database Setup & Configuration Guide

This guide covers everything required to provision, configure, and maintain the PostgreSQL database for the **Classroom Management System**.

---

## 1. Database Requirements

- **Database Engine**: PostgreSQL 14, 15, or 16
- **Extensions**: None required (standard vanilla PostgreSQL)
- **Supported Managed Providers**:
  - [Supabase](https://supabase.com) (Recommended, generous free tier)
  - [Neon](https://neon.tech) (Serverless PostgreSQL with connection pooling)
  - Self-hosted PostgreSQL (Docker or bare-metal VPS)

---

## 2. Setting Up a Managed Database on Supabase

Supabase is the recommended provider for serverless deployments on platforms such as Vercel.

### Step 2.1: Create a Supabase Project

1. Navigate to [Supabase](https://supabase.com) and create an account.
2. Click **New Project** and configure the following:
   - **Name**: `classroom-portal-db` (or your preferred name)
   - **Database Password**: Generate a secure password and store it safely.
   - **Region**: Select the region closest to your students (e.g., `ap-southeast-1` or `eu-central-1`).
3. Click **Create new project** and wait 1-2 minutes for provisioning to finish.

### Step 2.2: Obtain Connection Strings

In serverless environments (like Vercel functions), connection pooling is necessary to prevent exhaustion of PostgreSQL connection limits.

1. In the Supabase Dashboard, click the **Settings** gear icon in the left sidebar, then select **Database**.
2. Scroll to the **Connection parameters** section.
3. Switch between the connection modes:
   - **Transaction Pooler (Port 6543)**:
     - Use this as your primary `DATABASE_URL`.
     - Connection string pattern:
       ```
       postgresql://postgres.[project-ref]:[password]@aws-0-[region].pooler.supabase.com:6543/postgres?pgbouncer=true
       ```
     - Make sure `?pgbouncer=true` is appended to enable connection pooling compatibility with Prisma.
   - **Direct Connection / Session Pooler (Port 5432)**:
     - Use this as your `DIRECT_URL`.
     - Prisma uses this URL for migrations, schema pushes, and seed scripts.
     - Connection string pattern:
       ```
       postgresql://postgres.[project-ref]:[password]@aws-0-[region].pooler.supabase.com:5432/postgres
       ```

---

## 3. Alternative: Setting Up a Local Docker Database

If you are developing locally or hosting on a private server:

### Run via Docker CLI
```bash
docker run -d \
  --name classroom-postgres \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=classroom_db \
  -p 5432:5432 \
  postgres:16-alpine
```

### Corresponding Local Environment Variables
```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/classroom_db"
DIRECT_URL="postgresql://postgres:postgres@localhost:5432/classroom_db"
```

---

## 4. Initializing the Database Schema

Prisma ORM is used to manage database models. The schema is located at `prisma/schema.prisma`.

### Step 4.1: Generate Prisma Client
Generates TypeScript types and client artifacts matching your schema:
```bash
npx prisma generate
```

### Step 4.2: Push Schema to Database
Pushes the schema structure directly to your database without generating migration files:
```bash
npx prisma db push
```

For production deployments with strict version-controlled migrations:
```bash
npx prisma migrate deploy
```

---

## 5. Seeding Initial System Data

The project includes an idempotent seed script at `prisma/seed.ts` that initializes:
1. The **Super Administrator** account based on `SUPER_ADMIN_EMAIL`.
2. Default **System Configurations** (branding, institution title, domain restrictions, licensing keys).
3. Foundational **Courses** and academic subjects.
4. Initial **Student Enrollment Roster** entries.

### Run the Seed Script
```bash
npx tsx prisma/seed.ts
```

The output will confirm created or verified records:
```
Seeding database...
Super Admin verified: admin@university.edu
System config initialized: branding_config
Seed completed successfully.
```

---

## 6. Core Database Models Reference

| Model | Purpose |
|---|---|
| `User` | User profiles, student IDs, encrypted passwords, roles, TOTP secrets |
| `StudentEnrollment` | Access gatekeeper roster; records valid student IDs, emails, and names |
| `SystemConfig` | Key-value store for visual branding, institutional settings, white-label keys |
| `Course` | Academic courses, credit values, course codes, and color codes |
| `RoutineSlot` | Weekly class schedules, periods, room numbers, parity rules (odd/even weeks) |
| `RoutineOverride` | Daily rescheduling overrides, cancellations, room swaps, and time shifts |
| `Announcement` | Central notifications with urgency tags, rich text content, and course references |
| `Exam` | Upcoming quizzes, midterms, and final exam countdown schedules |
| `File` | Metadata registry for lecture slides, notes, and past papers stored in Google Drive |
| `ConnectedDrive` | Connected Google Drive storage accounts, refresh tokens, and capacity tracking |
| `SharedDrive` | Sync configurations for public Google Drive shared folders |
| `PushToken` | FCM device registration tokens for student mobile phones and browsers |
| `AuditLog` | Immutable audit trail recording administrative actions |

---

## 7. Database Maintenance & Backups

### Automated Backups
If using Supabase or Neon, daily automated snapshots are included on all tiers.

### Manual SQL Dump
To create a manual backup before performing major updates:
```bash
pg_dump -d "postgresql://postgres:[PASSWORD]@[HOST]:5432/postgres" -F c -b -v -f classroom_db_backup.dump
```

To restore from a dump:
```bash
pg_restore -d "postgresql://postgres:[PASSWORD]@[HOST]:5432/postgres" -v classroom_db_backup.dump
```
