# Classroom Management System

An open-source, production-ready classroom management portal built for university cohorts, academic departments, and Class Representatives (CRs).

Designed to streamline class communication, daily schedule tracking, exam countdowns, course resource distribution, and instant push notifications—all deployable for free on serverless infrastructure.

---

## Key Features

- **Academic Routine & Timetable Engine**:
  - Supports Odd/Even week parity, laboratory blocks, and split section schedules.
  - Live status ticker highlighting the active class, upcoming periods, and room numbers.
  - One-click daily rescheduling overrides for Class Representatives (reschedule, cancel, swap rooms, shift times).
- **Centralized Announcements & Push Notifications**:
  - Urgent broadcast banners with priority levels and course tags.
  - Native Progressive Web App (PWA) push notifications delivered to student smartphones via Firebase Cloud Messaging (FCM).
- **Zero-Cost Google Drive Cloud Storage**:
  - Connects directly to Google Drive via Drive API v3 for unlimited lecture slide, past paper, and lab manual storage.
  - Direct streaming uploads and downloads without buffering on server disks.
  - One-click shared Google Drive folder sync and subfolder indexing.
- **Exams, Quizzes & Assignment Tracker**:
  - Live countdown timers to quizzes, midterms, and final exam deadlines.
  - Syllabus coverage breakdown, venue information, and student checklist tracking.
- **Security & Enrollment Gatekeeper**:
  - Integrated with NextAuth v5 supporting Google OAuth 2.0 and Credentials with TOTP 2FA.
  - Pre-configured Student Enrollment Roster gatekeeper that restricts access to verified students even within institutional domains.
  - Bulk CSV student roster import for fast semester onboarding.
- **Visual Branding & Identity Suite**:
  - In-app customization of institution name, batch code, department name, university crest, and department logo.
  - Changes are stored dynamically in the database and applied instantly across the entire portal without code rebuilds.
- **Progressive Web App (PWA)**:
  - Installable directly on Android, iOS, Windows, and macOS with native app icons and offline capability.

---

## Technology Stack

- **Framework**: Next.js 14 (App Router, Server Actions, Route Handlers)
- **Language**: TypeScript (Strict Mode)
- **Database & ORM**: PostgreSQL with Prisma ORM
- **Authentication**: NextAuth.js v5 (Google OAuth 2.0, Credentials, TOTP 2FA via otplib)
- **Styling**: Tailwind CSS, Lucide Icons, Glassmorphism UI
- **Storage**: Google Drive API v3 (streaming cloud storage)
- **Notifications**: Firebase Cloud Messaging (Web Push / Service Worker)
- **Caching**: Upstash Redis (REST) / In-memory LRU fallback

---

## Documentation Index

Comprehensive guides for every aspect of configuring, deploying, and maintaining the system are available in the [docs/](./docs) directory:

| Guide | Description |
|---|---|
| [Vercel Deployment Guide](./docs/DEPLOYMENT_VERCEL.md) | Step-by-step deployment on Vercel and Supabase ($0/month hosting stack) |
| [Database Setup Guide](./docs/DATABASE_SETUP.md) | PostgreSQL provisioning, Supabase connection pooling, migrations, and seeding |
| [Database Schema Architecture](./docs/DATABASE_SCHEMA.md) | Entity-relationship diagram, table definitions, columns, enums, and indexes |
| [Google Authentication Guide](./docs/GOOGLE_AUTH_SETUP.md) | Setting up Google Cloud OAuth 2.0, authorized redirect URIs, and domain filters |
| [Push Notifications Guide](./docs/PUSH_NOTIFICATIONS_SETUP.md) | Firebase Cloud Messaging configuration, VAPID keys, and mobile device delivery |
| [Google Drive Storage Guide](./docs/GOOGLE_DRIVE_SETUP.md) | Google Drive API integration, connecting storage accounts, and folder syncing |
| [Branding & Student Roster Guide](./docs/BRANDING_AND_ROSTER_GUIDE.md) | Visual identity customization and bulk student enrollment via CSV |
| [Local Development Guide](./docs/LOCAL_DEVELOPMENT.md) | Local environment setup, dependencies, development server, and commands |
| [Environment Variables Reference](./docs/ENVIRONMENT_VARIABLES.md) | Exhaustive reference table of all configuration parameters |

---

## Quick Start (Local Setup)

1. **Clone the repository**:
   ```bash
   git clone <repository-url>
   cd Classroom-Management-System
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Configure environment variables**:
   ```bash
   cp .env.example .env
   ```
   Provide your `DATABASE_URL`, `NEXTAUTH_SECRET`, `SUPER_ADMIN_EMAIL`, and Google OAuth credentials in `.env`.

4. **Initialize database schema**:
   ```bash
   npx prisma generate
   npx prisma db push
   npx tsx prisma/seed.ts
   ```

5. **Start development server**:
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000` in your browser.

---

## Deployment Summary

Deploying to Vercel requires approximately 5 minutes:
1. Push this repository to GitHub.
2. Import the repository into [Vercel](https://vercel.com).
3. Connect a free PostgreSQL database from [Supabase](https://supabase.com).
4. Add the required environment variables in the Vercel dashboard.
5. Deploy.

For complete step-by-step instructions, see the [Vercel Deployment Guide](./docs/DEPLOYMENT_VERCEL.md).

---

## Licensing & Dual-License Policy

This project is licensed under a **Dual-Licensing Model**:

### 1. Free Community / Open-Source License
- Available freely to any student batch, university class, academic department, or Class Representative to self-host.
- **Attribution Condition**: Free deployments must retain the persistent footer attribution:
  `Made with ❤️ by Syed Systems`
  (linking to the official Syed Systems website).

### 2. Commercial White-Label License
- For institutions, universities, or organizations that require removal of all vendor attributions and full white-label operation:
- Set the `WHITE_LABEL_LICENSE_KEY` environment variable or configure your key in `/admin/branding`.
- When a valid commercial license key is verified, all footer attributions are automatically suppressed.

See the [LICENSE](./LICENSE) file for complete legal terms.
