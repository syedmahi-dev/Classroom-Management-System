<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/cms-wordmark-dark.svg">
  <img src="docs/assets/cms-wordmark-light.svg" alt="Classroom Management System Logo" width="480">
</picture>

<br/>
<br/>

**A self-hostable, installable open-source class operating system for university cohorts and Class Representatives (CRs).**  
Dynamic alternating odd/even lab routines · Real-time cancellations & makeup overrides · Direct-to-Google-Drive course storage · Exams, polls, study groups, SSE live sync & FCM push alerts.

[![Deploy Guide](https://img.shields.io/badge/Self--Host_Guide-30_Min_Zero--Code_Deploy-2563EB?style=for-the-badge&logo=vercel&logoColor=white)](docs/DEPLOYMENT.md)

<br/>

[![License: GPL v3](https://img.shields.io/badge/License-GPL--3.0-blue.svg?style=flat-square)](LICENSE)
[![Next.js 14](https://img.shields.io/badge/Next.js-14_App_Router-000000?style=flat-square&logo=next.js&logoColor=white)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.5-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Prisma + Neon](https://img.shields.io/badge/PostgreSQL-Neon_%2B_Prisma_5-00E599?style=flat-square&logo=postgresql&logoColor=white)](https://neon.tech/)
[![NextAuth v5](https://img.shields.io/badge/Auth-NextAuth_v5_%2B_TOTP_2FA-4F46E5?style=flat-square)](#roles--security-model)
[![PWA Ready](https://img.shields.io/badge/PWA-Offline_Installable-5A0FC8?style=flat-square)](#caching-real-time-sse--offline-pwa)

<br/>

[Overview](#what-problem-does-classroom-management-system-solve) · [Routine Engine](#dynamic-odd--even-lab-routine-engine) · [Architecture](#system-architecture) · [RBAC & Security](#roles--security-model) · [Database Schema](#database-schema-23-models) · [30-Min Deployment](#deploy-your-own-about-30-minutes) · [Local Dev & Tests](#local-development--testing) · [Docs Hub](#documentation-hub) · [License](#license)

</div>

---

<div align="center">
  <img src="docs/assets/portal-preview.png" alt="Classroom Management System Portal Preview" width="880" />
  <br/>
  <sub><i>Production cohort deployment — installable PWA replacing fragmented group chats and static timetable PDFs.</i></sub>
</div>

---

## What Problem Does Classroom Management System Solve?

University batches and Class Representatives (CRs) almost always run academic operations across chaotic WhatsApp/Messenger groups, pinned Google Drive links, and static timetable screenshots. In practice, that breaks down immediately:

- **Alternating Lab Week Confusion**: Engineering and science cohorts split into `ODD` / `EVEN` lab groups on alternating Type A / Type B weeks. A single national holiday shifts the entire rotation—causing students to show up to the wrong lab.
- **Buried Schedule Overrides**: Cancelled classes, sudden room swaps, and makeup sessions get lost under hundreds of chat messages within minutes.
- **Fragmented Course Files & Deadlines**: Lecture slides, lab manuals, exam syllabi, and assignment links live across five different Drive folders with no unified countdown or submission checklist.
- **Zero Operational Governance**: Sharing admin credentials or unmanaged spreadsheets leaves no audit trail when timetables or notices change.

**Classroom Management System** gives any university batch a **single, zero-code-deployable source of truth**: fork the repo, provision a free Neon PostgreSQL database, deploy to Vercel, sign in as Super Admin, and configure branding, allowed student email domains, roster rules, and routine rotations directly from the browser.

---

## Key Capabilities

- **Dynamic Odd/Even Lab Routine Engine**: Resolves each student's exact weekly schedule from `base_routines`, `routine_weeks` (Type A / Type B + skipped holiday weeks), student ID parity (`ODD`/`EVEN`), and date-scoped `routine_overrides` (`CANCELLED`, `MAKEUP`, `ROOM_CHANGE`, `TIME_CHANGE`).
- **Categorized Announcements & Multi-Channel Alerts**: Course-tagged notices (general, exam, urgent) that automatically emit in-app notifications, live Server-Sent Events (`/api/v1/events`), and optional Web/Mobile Push notifications via Firebase Cloud Messaging.
- **Exams & Assignment Checklists**: Live countdowns, syllabi, venues, submission URLs, and per-student completion tracking (`assignment_submissions`).
- **Direct-to-Google-Drive Resumable Storage**: Course materials upload straight from the admin's browser to connected Google Drives via resumable upload sessions—preventing large PDFs/slides from hitting Vercel serverless payload limits—plus automatic shared Drive subfolder syncing.
- **Anonymous Polls & Study Groups**: Cohort polls with one-vote-per-student enforcement (`poll_votes`) and course/lab-group-scoped study groups.
- **Zero-Code Platform Setup Wizard**: On first login, the Super Admin configures portal title, institution name, SEO metadata, allowed Google domain, roster-only enrollment mode, and lab rotation rules in **Admin → Platform Setup** (stored in `system_configs`).
- **Installable Offline-Capable PWA**: Built with `@ducanh2912/next-pwa` so students can install it on Android, iOS, and desktop with cached offline access to recent views.

---

## Dynamic Odd / Even Lab Routine Engine

The routine engine (`src/lib/routine-logic.ts`, pure unit-tested functions + `src/lib/routine-queries.ts`) handles real university rotation edge cases deterministically:

```mermaid
flowchart LR
    A["Student ID Parity (EVEN / ODD / ALL)"] --> D["Filter base_routines (targetGroup & weekParity)"]
    B["routine_weeks Calendar (Type A / Type B, Holiday Skips Shift Count)"] --> C["Map Active Lab Week (Type A: Direct · Type B: Swapped)"]
    C --> D
    D --> E["Overlay Date-Scoped routine_overrides (CANCELLED · MAKEUP · ROOM · TIME)"]
    E --> F["Sort by Working Day & Start Time"]
    F --> G["Cache per Week & Group (routine:* keys · Auto-Invalidated on Mutation)"]
```

1. **Group Resolution**: In *Two groups by student ID* mode, the last digit of a student's ID assigns `EVEN` (Group 1) or `ODD` (Group 2). Cohorts without lab splits can disable grouping entirely in Platform Setup.
2. **Holiday-Aware Week Numbering**: Working weeks increment from the first recorded week, skipping weeks marked as holidays in **Admin → Routine → Week Manager** so alternating Type A / Type B rotations stay accurate all semester.
3. **Override Transparency**: Cancelled classes remain visible with cancellation badges; room and time changes preserve original slot metadata so students see exactly what changed.

---

## System Architecture

```mermaid
graph TD
    subgraph Client ["Student & CR Devices (Browser / Installable PWA)"]
        UI["Next.js 14 App Router UI — (student) · (admin) · (auth)"]
        SW["PWA Service Worker (Offline Cache + FCM Push Receiver)"]
        SWR["SWR Data Layer + SSE EventSource (/api/v1/events)"]
        UI <--> SWR
        UI <--> SW
    end

    subgraph AppServer ["Next.js 14 Serverless Layer (Vercel)"]
        MW["Edge Middleware (Session Gate)"] --> Routes["REST API (/api/v1/**) & Scheduled Jobs (/api/cron/*)"]
        Auth["NextAuth v5 (Google OAuth + Admin Password & TOTP 2FA)"] --> Routes
        Cache["API Cache + ETag 304 Handler (src/lib/cache.ts)"] <--> Routes
        Routine["Pure Routine Engine (routine-logic.ts)"] <--> Routes
    end

    subgraph DataInfra ["Managed Storage & External Services"]
        Prisma["Prisma 5 ORM"] --> Neon[("Neon PostgreSQL (Pooled + Direct)")]
        Redis[("Upstash Redis / SSE PubSub (Optional)")]
        Drive["Google Drive API (Resumable Direct Browser Uploads)"]
        FCM["Firebase Cloud Messaging (Web & Mobile Push)"]
    end

    SWR -->|HTTPS + ETag| MW
    Routes --> Prisma
    Cache -.-> Redis
    UI -.->|Resumable Upload Session| Drive
    Routes -.-> Drive
    Routes -.-> FCM
    FCM -.-> SW
```

---

## Roles & Security Model

| Role | Assigned Via | Permissions |
| :--- | :--- | :--- |
| **`student`** | Default on verified Google sign-in | View resolved routine, announcements, exams, and course Drive files; vote in polls; join study groups; track personal assignment submissions |
| **`admin`** | Promoted by Super Admin in **Admin → Users** | Everything in `student`, plus create/edit announcements, course files, exams/assignments, base routines, routine overrides, polls, and courses |
| **`super_admin`** | Strictly controlled by `SUPER_ADMIN_EMAIL` env var | Everything in `admin`, plus user/role governance, immutable Audit Log viewer, connected Google Drives, **Platform Setup**, and semester transitions |

> [!IMPORTANT]
> **Defense-in-Depth Auth Controls**
> - **Domain & Roster Gates**: Super Admins can restrict Google sign-in to a specific university email domain (`@university.edu`) and/or pre-enrolled student roster emails; rejected accounts are routed cleanly to `/auth/error`.
> - **Admin TOTP 2FA**: Admins enabling password fallback can bind Time-Based One-Time Passwords (`otplib` + QR provisioning) in **Settings → Security**.
> - **Immutable Audit Logging**: Every administrative mutation is persisted to `audit_logs` with actor identity and action context.
> - **Sanitization & Validation**: Request payloads are validated with `zod` and rich text (TipTap) is sanitized with `isomorphic-dompurify`.

---

## Database Schema (23 Models)

Defined in [`prisma/schema.prisma`](prisma/schema.prisma) and mirrored as raw SQL in [`database/setup.sql`](database/setup.sql):

| Domain | Prisma Models |
| :--- | :--- |
| **Identity & Sessions** | `User`, `Session`, `Account` |
| **Routine Engine** | `BaseRoutine`, `RoutineOverride`, `RoutineWeek` |
| **Academics & Storage** | `Course`, `Exam`, `AssignmentSubmission`, `FileUpload`, `ConnectedDrive`, `SharedDriveFolder`, `SharedDriveSubfolder` |
| **Announcements & Alerts** | `Announcement`, `AnnouncementCourse`, `Notification`, `PushToken` |
| **Collaboration** | `Poll`, `PollVote`, `StudyGroup`, `StudyGroupMember` |
| **Governance & Config** | `SystemConfig`, `AuditLog` |

---

## Caching, Real-Time SSE & Offline PWA

- **Multi-Layer API Caching**: Uses Upstash Redis (`UPSTASH_REDIS_REST_*`) across serverless instances when configured, automatically falling back to per-instance in-memory caching for zero-cost deployments.
- **Conditional HTTP (`ETag`)**: Read endpoints emit ETags and return `304 Not Modified` for unchanged cohort state.
- **Instant Live Updates (SSE)**: Mutations publish invalidation events through `REDIS_URL`; connected clients subscribed to `/api/v1/events` refresh affected SWR caches immediately without manual reloads.
- **Offline PWA**: Service worker caches core routes and recent API payloads for reliable access inside lecture halls with weak cellular coverage.

---

## Deploy Your Own (About 30 Minutes)

You can deploy a complete production portal for your university batch without writing any code:

1. **Fork** this repository on GitHub.
2. **Create a [Neon](https://neon.tech) PostgreSQL project** and run [`database/setup.sql`](database/setup.sql) in the Neon SQL Editor.
3. **Create a Google OAuth 2.0 Web Client** in Google Cloud Console (walkthrough in [`docs/GOOGLE_CLOUD_SETUP.md`](docs/GOOGLE_CLOUD_SETUP.md)).
4. **Import your fork into [Vercel](https://vercel.com/new)** and add the required environment variables below.
5. **Sign in** with the Google account configured in `SUPER_ADMIN_EMAIL`. The **Platform Setup** wizard opens automatically so you can set your portal name, sign-in rules, and routine rotation.

### Environment Variable Reference

Copy [`.env.example`](.env.example) to `.env` for local development or configure the same keys in Vercel:

| Variable | Required | Description |
| :--- | :---: | :--- |
| `DATABASE_URL` | **Yes** | Neon pooled PostgreSQL URI (`-pooler` host) used by the running app |
| `DIRECT_URL` | **Yes** | Neon direct/unpooled PostgreSQL URI (`DATABASE_URL_UNPOOLED`) used by Prisma CLI |
| `NEXTAUTH_URL` | **Yes** | Canonical deployment URL with no trailing slash (e.g. `https://your-batch.vercel.app`) |
| `NEXTAUTH_SECRET` | **Yes** | Cryptographic session secret (`openssl rand -base64 32`) |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | **Yes** | Google OAuth 2.0 Web Application credentials |
| `SUPER_ADMIN_EMAIL` | **Yes** | Google email granted `super_admin` access on first sign-in |
| `ALLOWED_DOMAIN` / `TEST_ACCOUNT_EMAILS` | Optional | Initial allowed email domain / password-enabled test student accounts |
| `UPSTASH_REDIS_REST_URL` / `TOKEN` | Optional | Shared serverless API cache across Vercel instances |
| `REDIS_URL` | Optional | `redis://` or `rediss://` URL enabling real-time Server-Sent Events (`/api/v1/events`) |
| `GOOGLE_DRIVE_FOLDER_ID` / `GOOGLE_REFRESH_TOKEN` / `GOOGLE_SERVICE_ACCOUNT_KEY` | Optional | Default Google Drive course file storage & fallback credentials |
| `NEXT_PUBLIC_FIREBASE_*` / `NEXT_PUBLIC_FCM_VAPID_KEY` / `FIREBASE_SERVICE_ACCOUNT_KEY` | Optional | Firebase Cloud Messaging web & mobile push notifications |
| `CRON_SECRET` | Optional | Bearer secret authenticating scheduled `/api/cron/*` routes |
| `NEXT_PUBLIC_DOCS_URL` | Optional | Custom documentation URL linked from the landing page |

---

## Local Development & Testing

### Prerequisites

- **Node.js 20+** and `npm`
- A PostgreSQL database (Neon free tier or local PostgreSQL 15+)

### Local Setup

```bash
git clone https://github.com/syedmahi-dev/Classroom-Management-System.git
cd Classroom-Management-System
npm install
cp .env.example .env
# Populate DATABASE_URL, DIRECT_URL, NEXTAUTH_*, GOOGLE_*, and SUPER_ADMIN_EMAIL
npm run db:generate
npm run db:migrate
npm run dev
```

### Verification & Test Commands

```bash
npm run type-check      # TypeScript compiler verification (tsc --noEmit)
npm run lint            # Next.js ESLint check
npm test                # Vitest unit & integration suite (including routine-logic tests)
npm run test:coverage   # Vitest coverage report
npm run test:e2e        # Playwright end-to-end browser verification
npm run build           # Prisma generate + Next.js production build
```

---

## Project Structure

```text
Classroom-Management-System/
├── database/
│   └── setup.sql                 # One-shot SQL schema, indexes & verification scripts for Neon
├── docs/                         # 11 operational, architecture, deployment & security guides
│   └── assets/                   # README wordmarks and portal preview screenshot
├── prisma/
│   ├── schema.prisma             # 23-model PostgreSQL schema (source of truth)
│   └── seed.ts                   # Development database seeder
├── scripts/
│   ├── create-super-admin.ts     # CLI helper to bootstrap a Super Admin
│   └── generate-setup-sql.mjs    # Regenerates database/setup.sql from Prisma schema
├── src/
│   ├── app/
│   │   ├── page.tsx              # Public landing page
│   │   ├── (auth)/               # Google / Admin 2FA login & auth error pages
│   │   ├── (student)/            # Dashboard, routine, announcements, exams, files, polls, groups
│   │   ├── (admin)/admin/        # CR & Super Admin tools + Platform Setup wizard
│   │   ├── api/v1/               # Versioned REST API + /api/v1/events SSE stream
│   │   └── api/cron/             # Scheduled maintenance & notification jobs
│   ├── components/               # Modular UI components (admin/, routine/, layout/, providers/)
│   ├── lib/                      # Auth, routine engine, Drive client, FCM push, Redis cache, settings
│   └── middleware.ts             # Route authentication guard
├── test/                         # Vitest unit/integration tests & Playwright E2E specs
├── .env.example                  # Documented environment variable template
└── LICENSE                       # Official GNU General Public License v3.0
```

---

## Documentation Hub

| Guide | What It Covers |
| :--- | :--- |
| **[Setup Flow & Credentials](docs/CREDENTIALS.md)** | Start here: full architecture checklist and every credential required |
| **[Deployment Guide](docs/DEPLOYMENT.md)** | Fork → Neon → Google OAuth → Vercel → first Super Admin sign-in |
| **[Google Cloud Setup](docs/GOOGLE_CLOUD_SETUP.md)** | Click-by-click OAuth consent screen, Web Client, Drive API & service accounts |
| **[Configuration Reference](docs/CONFIGURATION.md)** | Every environment variable and Platform Setup toggle explained |
| **[How It Works](docs/HOW_IT_WORKS.md)** | Deep dive into RBAC, sign-in, routine engine math, Drive uploads & caching |
| **[Database Guide](docs/DATABASE.md)** | Tables, relationships, and safe Prisma schema migration workflow |
| **[Performance Tuning](docs/PERFORMANCE.md)** | Upstash Redis caching, regional colocation, and PostgreSQL tuning |
| **[Google Drive Storage](docs/GOOGLE_DRIVE.md)** | Optional multi-account Drive connection and shared folder sync |
| **[Push Notifications](docs/PUSH_NOTIFICATIONS.md)** | Optional Firebase Cloud Messaging setup for web and mobile PWA alerts |
| **[SEO & Discovery](docs/SEO.md)** | Platform Setup SEO metadata, Search Console, and dynamic sitemaps |
| **[Local Development](docs/LOCAL_DEVELOPMENT.md)** | Local seeding, Vitest unit/integration tests, and Playwright E2E suite |

---

## Contributing

Contributions from students, CRs, and open-source maintainers are welcome.

1. Fork the repository and create a branch (`git checkout -b feat/your-improvement`).
2. Keep routine logic pure and covered by unit tests in `test/unit/`.
3. Verify `npm run type-check && npm run lint && npm test` before opening a pull request.

---

## License

> [!IMPORTANT]
> **GNU General Public License v3.0 (Copyleft)**  
> You are free to deploy, modify, and share this portal for personal, university, or institutional use under the terms of the **GNU GPL v3.0**. Any modified distributions must remain open-source under the same GPL-3.0 license and preserve copyright and license notices.

```text
Copyright (C) 2026 Syed Mahi

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.
```

See [LICENSE](LICENSE) for the complete license text.

Developed by **[Syed Mahi](https://github.com/syedmahi-dev)** · **[syedmahi.me](https://syedmahi.me)**
