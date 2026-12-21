# Classroom Management System

[![License: GPL v3](https://img.shields.io/badge/License-GPLv3-blue.svg?style=flat-square)](LICENSE)
[![Next.js 14](https://img.shields.io/badge/Next.js-14-000000?style=flat-square)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.5-3178C6?style=flat-square)](https://www.typescriptlang.org/)
[![Prisma + PostgreSQL](https://img.shields.io/badge/PostgreSQL-Neon-00E599?style=flat-square)](https://neon.tech/)
[![PWA Ready](https://img.shields.io/badge/PWA-Installable-5A0FC8?style=flat-square)](docs/HOW_IT_WORKS.md)

An open-source, self-hostable university classroom portal built for student cohorts and Class Representatives (CRs). It unifies dynamic class routines (including alternating Type A / Type B lab weeks and holiday skips), categorized announcements, exam/assignment trackers, Google Drive course libraries, anonymous polls, study groups, and push notifications in an installable PWA.

Deploy a complete instance for free without writing code: fork the repository, provision a Neon PostgreSQL database, deploy to Vercel, sign in as Super Admin, and configure branding, sign-in rules, and routine rules directly from the browser.

---

## Key Capabilities

- **Dynamic Routine Engine** — Weekly timetables supporting split lab groups, alternating odd/even (Type A / Type B) lab weeks, and skipped holiday weeks. Admins can publish real-time one-off overrides (cancellations, makeup sessions, room swaps, and time changes).
- **Announcements & Multi-Channel Alerts** — Course-tagged notices with in-app notification feeds, Server-Sent Events (SSE) live updates (via Redis), and optional Web Push notifications through Firebase Cloud Messaging (FCM).
- **Exams & Assignment Tracker** — Live countdowns, syllabi, venues, submission links, and per-student completion checklists.
- **Google Drive Resource Library** — Course files organized by category with shared Drive folder synchronization and zero binary storage bloat on your database.
- **Polls & Study Groups** — Anonymous batch polls and course-scoped collaborative study groups.
- **Role-Based Access & Audit Trail** — Three-tier permissions (`Student`, `Admin / CR`, `Super Admin`) backed by NextAuth v5 (Google OAuth, optional domain/roster restrictions, password + TOTP 2FA for admins) with immutable admin audit logging.
- **Zero-Code Platform Setup** — Super Admins configure portal name, institution branding, SEO fields, allowed email domains, roster enforcement, and routine cycles in **Admin → Platform Setup**.
- **Installable PWA with Offline Fallback** — Installs cleanly on Android, iOS, and desktop with cached access to recently viewed pages.

---

## Architecture

```mermaid
flowchart LR
    Client["Student / CR Browser & PWA (Next.js 14 App Router + SWR)"] --> Auth["NextAuth v5 (Google OAuth + Admin TOTP 2FA)"]
    Client --> API["Next.js Route Handlers & Server Actions"]
    API --> Prisma["Prisma ORM"]
    Prisma --> Neon["PostgreSQL (Neon Pooled / Direct)"]
    API -.-> Redis["Upstash Redis Cache & SSE Live Updates (Optional)"]
    API -.-> Drive["Google Drive API Course Storage (Optional)"]
    API -.-> FCM["Firebase Cloud Messaging Push Alerts (Optional)"]
```

---

## Quick Deployment (~30 Minutes)

1. **Fork** this repository on GitHub.
2. **Provision PostgreSQL on [Neon](https://neon.tech)** and execute [`database/setup.sql`](database/setup.sql) in the Neon SQL Editor.
3. **Create a Google OAuth 2.0 Client** (Web application) in Google Cloud Console for student sign-in.
4. **Deploy to [Vercel](https://vercel.com/new)** and configure the required variables from [`.env.example`](.env.example).
5. **Sign in** with the Google account set in `SUPER_ADMIN_EMAIL`. The **Platform Setup** wizard launches automatically so you can configure your class name, allowed domain, roster policy, and routine schedule.

For a screen-by-screen walkthrough, start with **[docs/CREDENTIALS.md](docs/CREDENTIALS.md)** and **[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)**.

---

## Environment Variables

Copy `.env.example` to `.env` for local development or configure the same keys in Vercel Project Settings:

| Variable | Required | Purpose |
| :--- | :---: | :--- |
| `DATABASE_URL` | Yes | Neon pooled PostgreSQL connection string (`-pooler`) |
| `DIRECT_URL` | Yes | Neon direct (unpooled) connection string for Prisma CLI |
| `NEXTAUTH_URL` | Yes | Canonical app URL (e.g. `https://your-app.vercel.app`) |
| `NEXTAUTH_SECRET` | Yes | Random secret (`openssl rand -base64 32`) |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Yes | Google OAuth credentials |
| `SUPER_ADMIN_EMAIL` | Yes | First Google account promoted to Super Admin |
| `ALLOWED_DOMAIN` / `TEST_ACCOUNT_EMAILS` | No | Default domain restriction / test password accounts |
| `UPSTASH_REDIS_REST_URL` / `TOKEN` / `REDIS_URL` | No | Shared serverless API cache & SSE live updates |
| `GOOGLE_DRIVE_FOLDER_ID` / `GOOGLE_REFRESH_TOKEN` | No | Course material storage in Google Drive |
| `NEXT_PUBLIC_FIREBASE_*` / `FIREBASE_SERVICE_ACCOUNT_KEY` | No | Web Push notifications via Firebase Cloud Messaging |
| `CRON_SECRET` | No | Bearer token protecting `/api/cron/*` scheduled endpoints |

See **[docs/CONFIGURATION.md](docs/CONFIGURATION.md)** for full details.

---

## Local Development & Testing

### Prerequisites

- **Node.js 20+** and `npm`
- A PostgreSQL database (Neon or local Postgres)

### Setup

```bash
git clone https://github.com/syedmahi-dev/Classroom-Management-System.git
cd Classroom-Management-System
npm install
cp .env.example .env
# Fill in DATABASE_URL, DIRECT_URL, NEXTAUTH_*, GOOGLE_*, and SUPER_ADMIN_EMAIL
npm run db:generate
npm run db:migrate
npm run dev
```

### Verification & Test Suite

```bash
npm run type-check      # TypeScript compiler check
npm run lint            # ESLint (Next.js rules)
npm test                # Vitest unit & integration suite
npm run test:e2e        # Playwright end-to-end browser suite
npm run build           # Production Prisma + Next.js build
```

---

## Documentation

| Guide | Coverage |
| :--- | :--- |
| [Credentials & Setup Flow](docs/CREDENTIALS.md) | End-to-end credential checklist and architecture overview |
| [Deployment Guide](docs/DEPLOYMENT.md) | Fork → Neon → Google OAuth → Vercel → first sign-in |
| [Google Cloud Setup](docs/GOOGLE_CLOUD_SETUP.md) | OAuth consent screen, Web Client, Drive API, service accounts |
| [Configuration Reference](docs/CONFIGURATION.md) | All environment variables and Platform Setup toggles |
| [System Internals](docs/HOW_IT_WORKS.md) | Roles, routine engine, notifications, caching, and project layout |
| [Database Schema](docs/DATABASE.md) | Prisma models, relationships, and safe migration workflow |
| [Performance Tuning](docs/PERFORMANCE.md) | Upstash Redis caching, regional colocation, and Postgres indexes |
| [Google Drive Integration](docs/GOOGLE_DRIVE.md) | Connecting shared folders for course resources |
| [Push Notifications](docs/PUSH_NOTIFICATIONS.md) | Firebase Cloud Messaging setup for web and mobile PWA alerts |
| [SEO Setup](docs/SEO.md) | Platform SEO metadata, Search Console, and dynamic sitemap |
| [Local Development](docs/LOCAL_DEVELOPMENT.md) | Local database seeding, Vitest, and Playwright workflows |

---

## Tech Stack

- **Framework:** Next.js 14 (App Router), React 18, TypeScript
- **Database & ORM:** PostgreSQL (Neon), Prisma 5
- **Auth & Security:** NextAuth v5, TOTP 2FA (`otplib`), `zod`, `isomorphic-dompurify`, `bcryptjs`
- **UI & Motion:** Tailwind CSS, TipTap rich text editor, Lucide Icons, GSAP, Three.js, `@ducanh2912/next-pwa`
- **Integrations:** Google Drive API, Firebase Cloud Messaging, Upstash Redis / `ioredis`
- **Testing:** Vitest, Testing Library, MSW, Playwright

---

## License

Copyright (C) 2026 [Syed Mahi](https://syedmahi.me)

This program is free software: you can redistribute it and/or modify it under the terms of the **GNU General Public License v3.0** as published by the Free Software Foundation. See [LICENSE](LICENSE) for the full license text.
