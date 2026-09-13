# Deploying Classroom Management System on Vercel

This guide provides a comprehensive, step-by-step walkthrough for deploying the **Classroom Management System** to [Vercel](https://vercel.com) using a free [Supabase](https://supabase.com) PostgreSQL database and Google Cloud services.

Following this guide, your entire production portal will run at **$0/month** on free cloud tiers.

---

## Architecture Overview

```
               ┌────────────────────────────────────────────────────────┐
               │                  User Web & Mobile PWA                 │
               └───────────────────────────┬────────────────────────────┘
                                           │ HTTPS
                                           ▼
               ┌────────────────────────────────────────────────────────┐
               │             Vercel Edge & Serverless (Next.js)          │
               │            (Automated CI/CD from Git repository)        │
               └──────────────┬───────────────────────────┬─────────────┘
                              │                           │
                   Prisma ORM │                           │ Google Drive API v3
                              ▼                           ▼
        ┌─────────────────────────────┐        ┌─────────────────────────────┐
        │     Supabase PostgreSQL     │        │     Google Drive Cloud      │
        │   (Users, Routine, Exams)   │        │   (Course PDFs, Materials)  │
        └─────────────────────────────┘        └─────────────────────────────┘
```

---

## Step 1: Set Up Supabase PostgreSQL Database

1. Sign in to [Supabase](https://supabase.com) and click **New Project**.
2. Enter your project name (e.g., `Classroom-DB`) and set a strong database password. Save this password securely.
3. Choose the region closest to your students.
4. Once the project is provisioned, navigate to **Project Settings** -> **Database**.
5. Locate the **Connection parameters** section:
   - **Connection Pooling (Transaction mode, Port 6543)**: Copy this URI. This will be your `DATABASE_URL`.
   - **Direct Connection (Port 5432)**: Copy this URI. This will be your `DIRECT_URL`.
6. Ensure `?pgbouncer=true` is appended to the connection pooling URL if not already present.

---

## Step 2: Configure Google Cloud OAuth Credentials

1. Navigate to the [Google Cloud Console](https://console.cloud.google.com).
2. Create a new project (e.g., `Classroom-Portal`).
3. Under **APIs & Services** -> **Enabled APIs & Services**, click **Enable APIs and Services** and enable:
   - **Google Drive API**
   - **Google People API**
4. Go to **OAuth consent screen**:
   - Choose **External**.
   - Fill in your application name and support email.
   - Under **Scopes**, add: `openid`, `email`, `profile`, and `https://www.googleapis.com/auth/drive.file`.
5. Go to **Credentials** -> **Create Credentials** -> **OAuth Client ID**:
   - Application type: **Web application**.
   - Name: `Classroom Production Client`.
   - **Authorized JavaScript origins**:
     - `https://your-project.vercel.app` (or your custom domain)
   - **Authorized redirect URIs**:
     - `https://your-project.vercel.app/api/auth/callback/google`
     - `https://your-project.vercel.app/api/auth/callback/drive-manager`
6. Note down the **Client ID** and **Client Secret**.

---

## Step 3: Deploy Project to Vercel

1. Push your repository to GitHub or GitLab.
2. Sign in to [Vercel](https://vercel.com) and click **Add New...** -> **Project**.
3. Import your `Classroom-Management-System` repository.
4. Under **Build and Output Settings**:
   - Framework Preset: **Next.js**
   - Root Directory: `./`
   - Build Command: `prisma generate && next build`
5. Expand **Environment Variables** and add the following keys:

| Environment Variable | Value Description |
|---|---|
| `DATABASE_URL` | Pooled connection string from Supabase (Port 6543) |
| `DIRECT_URL` | Direct connection string from Supabase (Port 5432) |
| `NEXTAUTH_URL` | Your Vercel production URL (e.g. `https://your-project.vercel.app`) |
| `NEXTAUTH_SECRET` | 32-byte hex generated via `openssl rand -hex 32` |
| `SUPER_ADMIN_EMAIL` | Your institutional email address (auto-assigned Super Admin) |
| `GOOGLE_CLIENT_ID` | OAuth 2.0 Client ID from Google Cloud |
| `GOOGLE_CLIENT_SECRET` | OAuth 2.0 Client Secret from Google Cloud |
| `ALLOWED_DOMAIN` | Institutional email domain (e.g. `university.edu`) or leave empty |
| `ALLOW_OPEN_REGISTRATION` | `false` (requires pre-enrollment) or `true` (open sign-in) |

6. Click **Deploy**. Vercel will clone, generate Prisma client artifacts, compile the Next.js production bundle, and deploy to global edge networks.

---

## Step 4: Run Initial Database Migration & Seeding

After the deployment succeeds, synchronize the database tables:

### Option A: From your local workstation (Recommended)
In your local project terminal:
```bash
# Point to your production database temporarily in your terminal
DATABASE_URL="your-supabase-pooled-url" DIRECT_URL="your-supabase-direct-url" npx prisma db push

# Seed initial courses and configurations
DATABASE_URL="your-supabase-pooled-url" DIRECT_URL="your-supabase-direct-url" npx tsx prisma/seed.ts
```

### Option B: Via Supabase SQL Editor
If you prefer applying schema via SQL, you can generate the SQL using:
```bash
npx prisma migrate diff --from-empty --to-schema-datamodel prisma/schema.prisma --script
```
and execute the generated SQL statements in the Supabase SQL Editor.

---

## Step 5: Initial Super Admin Onboarding

1. Open your deployed Vercel URL in your browser.
2. Click **Sign In** -> **Sign in with Google**.
3. Log in using the exact email specified in `SUPER_ADMIN_EMAIL`.
4. Because this matches `SUPER_ADMIN_EMAIL`, you will automatically be granted the `super_admin` role.
5. Navigate to `/admin`:
   - Visit **/admin/branding** to configure your university and department logos, title, and domain rules.
   - Visit **/admin/drives** and click **Connect New Drive** to link your Google Drive for zero-cost file hosting.
   - Visit **/admin/users** to pre-enroll students via the **Bulk Roster Import** feature.

Your Classroom Management System is now fully deployed and operational.
