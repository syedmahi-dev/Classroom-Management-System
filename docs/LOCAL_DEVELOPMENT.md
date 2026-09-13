# Local Development Guide

This guide walks you through setting up and running the **Classroom Management System** on your local development workstation.

---

## 1. Prerequisites

Ensure you have the following software installed on your machine:

- **Node.js**: Version 18.18.0 or higher (Node 20 LTS recommended).
- **Package Manager**: `npm` (included with Node) or `pnpm` / `yarn`.
- **Database**: A running PostgreSQL instance (via Docker or a cloud provider like Supabase/Neon).
- **Git**: For version control.

Verify your installed versions:
```bash
node -v
npm -v
```

---

## 2. Step-by-Step Local Setup

### Step 2.1: Clone and Navigate to the Repository
```bash
git clone <repository-url>
cd Classroom-Management-System
```

### Step 2.2: Install Project Dependencies
```bash
npm install
```

### Step 2.3: Configure Environment Variables
Copy the example environment template to create your local `.env` file:
```bash
# On Linux / macOS / Git Bash:
cp .env.example .env

# On Windows PowerShell:
Copy-Item .env.example .env
```

Open `.env` in your editor and configure the minimal parameters required for local development:
```env
# Database connection
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/classroom_db"
DIRECT_URL="postgresql://postgres:postgres@localhost:5432/classroom_db"

# NextAuth configuration
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="insecure-development-secret-change-in-production-min-32-chars"

# Super Admin Designation
SUPER_ADMIN_EMAIL="admin@university.edu"

# Google OAuth Credentials (see docs/GOOGLE_AUTH_SETUP.md)
GOOGLE_CLIENT_ID="your-google-client-id.apps.googleusercontent.com"
GOOGLE_CLIENT_SECRET="your-google-client-secret"

# Domain & Registration Policy
ALLOWED_DOMAIN=""
ALLOW_OPEN_REGISTRATION="true"
```

### Step 2.4: Prepare Database Schema
Generate the Prisma Client types:
```bash
npx prisma generate
```

Push the database schema to your local database:
```bash
npx prisma db push
```

### Step 2.5: Seed Initial Data
Run the database seed script to populate courses, default branding, and your initial administrator account:
```bash
npx tsx prisma/seed.ts
```

### Step 2.6: Start Development Server
```bash
npm run dev
```

Open your browser and navigate to:
```
http://localhost:3000
```

---

## 3. Project Scripts Reference

The following npm scripts are defined in `package.json`:

| Script | Command | Description |
|---|---|---|
| `npm run dev` | `next dev` | Launches the Next.js development server with hot module reloading on port 3000 |
| `npm run build` | `prisma generate && next build` | Compiles the production application bundle and generates PWA assets |
| `npm run start` | `next start` | Starts the production server locally after running `npm run build` |
| `npm run lint` | `next lint` | Executes ESLint to check for formatting and code quality issues |
| `npm run type-check` | `tsc --noEmit` | Runs the TypeScript compiler to verify static types without emitting files |
| `npm run db:generate` | `prisma generate` | Rebuilds Prisma client types after editing `prisma/schema.prisma` |
| `npm run db:push` | `prisma db push` | Pushes schema changes directly to the connected database |
| `npm run db:seed` | `tsx prisma/seed.ts` | Executes the database seed script |
| `npm run db:studio` | `prisma studio` | Opens Prisma Studio (visual database browser) in your browser |

---

## 4. Testing NextAuth Locally Without Google Cloud

If you wish to test administrative features before creating Google Cloud OAuth credentials:

1. The seed script creates the user defined in `SUPER_ADMIN_EMAIL` with role `super_admin`.
2. You can set a password for this user using Prisma Studio (`npm run db:studio`):
   - Navigate to the `User` table.
   - Set a bcrypt hashed password or use the Credentials login flow in a test script.
3. For student authentication testing, Google OAuth is required. Follow the instructions in [GOOGLE_AUTH_SETUP.md](file:///d:/Classroom-Management-System/docs/GOOGLE_AUTH_SETUP.md) to generate free development credentials with `http://localhost:3000` as the authorized origin.
