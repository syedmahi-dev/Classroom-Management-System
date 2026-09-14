# Deployment guide

This guide takes you from nothing to a live class portal. You don't need to write code, but you will copy values between four websites: GitHub, Neon, Google Cloud and Vercel. Keep a notes file open while you work.

**What it costs:** $0 on the free tiers of all four services.
**Time:** about 30 minutes.

> **Start with [CREDENTIALS.md](./CREDENTIALS.md).** It has the whole flow on one page and a checklist of every credential, where it comes from and where it goes.

```
Students' browsers / installed app
            │  HTTPS
            ▼
   Vercel (Next.js app + CDN)  ── Upstash Redis (optional cache)
      │                    │
      │ Prisma             │ Google APIs
      ▼                    ▼
 Neon Postgres        Google sign-in + Google Drive
```

---

## Step 1: Fork the repository

1. Sign in to GitHub and open this repository.
2. Click **Fork** → **Create fork**.

Vercel will deploy from your fork. Whenever you pull in updates, Vercel redeploys automatically.

---

## Step 2: Create the database (Neon)

1. Go to **https://neon.tech** → **Sign up** (GitHub or Google sign-in is fine) → **New project**.
2. Fill in the project:
   - **Project name:** e.g. `class-portal`.
   - **Postgres version:** leave the default.
   - **Region:** the one closest to your students (e.g. *AWS Asia Pacific (Singapore)* for South Asia). Write it down; Vercel should run in the same region ([PERFORMANCE.md](./PERFORMANCE.md#1-run-vercel-in-the-same-region-as-neon)).
3. Click **Create project**.
4. Create the tables:
   - Open **SQL Editor** in the left sidebar.
   - Open [`database/setup.sql`](../database/setup.sql) in your fork, copy the **whole** file into the editor, and click **Run**.
   - This creates all tables and indexes and locks the database down. It runs as one transaction, so if anything fails nothing changes.
   - *(Optional)* Check the lockdown: paste [`database/verify-security.sql`](../database/verify-security.sql) into the editor → **Run**. Every row should show `rls_enabled = true` and `public_api_access = false`.
5. Copy the two connection strings:
   - Go to the project **Dashboard** → click **Connect**. Leave **Branch** `main`, **Database** `neondb`, **Role** `neondb_owner`.
   - With **Connection pooling ON**, copy the string. Its host contains `-pooler`. This is **`DATABASE_URL`**.
   - Switch **Connection pooling OFF** and copy the string again. This is **`DIRECT_URL`**.

> **Why two strings?** The pooled one lets Vercel's many short-lived functions share a few database connections. The direct one is for Prisma command-line tools. Don't add anything to the end of either: the app adds `pgbouncer=true` and a 15-second connection timeout automatically.

> **Neon sleeps when idle.** On the free plan the database compute suspends after about 5 minutes without queries and wakes automatically on the next one, adding a short delay to that first request. The landing and login pages are pre-rendered and never wake it, and Upstash Redis ([PERFORMANCE.md](./PERFORMANCE.md#2-turn-on-upstash-redis-free)) keeps most signed-in page loads off the database too.

**Alternative: create Neon from inside Vercel.** After Step 4, open your Vercel project → **Storage** → **Create Database** → **Neon**. Vercel adds `DATABASE_URL` and `DATABASE_URL_UNPOOLED` for you. Add one more variable, `DIRECT_URL`, with the same value as `DATABASE_URL_UNPOOLED`. Then open the database in Neon (**Storage → your database → Open in Neon**) and run `database/setup.sql` in its SQL Editor.

> Run `setup.sql` only once. If the database is already set up, it stops with a clear message and changes nothing.

---

## Step 3: Create Google sign-in (Google Cloud)

Follow **[GOOGLE_CLOUD_SETUP.md](./GOOGLE_CLOUD_SETUP.md)**, which covers every screen. In short:

1. **Part 1:** create a Google Cloud project.
2. **Part 2:** set up the consent screen (External, scopes `openid` / `email` / `profile`) and click **Publish app**.
3. **Part 3:** create an **OAuth client ID** of type *Web application*:
   - **Authorized JavaScript origins:** `https://YOUR-APP.vercel.app`
   - **Authorized redirect URIs:**
     - `https://YOUR-APP.vercel.app/api/auth/callback/google` (sign-in)
     - `https://YOUR-APP.vercel.app/api/auth/callback/drive-manager` (only if you'll use Google Drive)
4. Copy the **Client ID** and **Client secret** into your notes.
5. *(Optional)* **Part 4:** enable the Google Drive API. **Part 5:** create a service account key.

You won't know your final Vercel URL until Step 4. You can enter a guess now (Vercel uses `https://<project-name>.vercel.app`) and edit these URLs afterwards.

---

## Step 4: Deploy (Vercel)

1. Go to [vercel.com](https://vercel.com) → **Add New… → Project** → import your fork.
2. Leave the framework preset as **Next.js** and the build settings at their defaults. The repo's build command already runs `prisma generate`.
3. Open **Environment Variables** and add these:

| Name | Value |
|---|---|
| `DATABASE_URL` | Neon **pooled** connection string (from Step 2) |
| `DIRECT_URL` | Neon **direct** connection string (from Step 2) |
| `NEXTAUTH_URL` | `https://YOUR-APP.vercel.app` (no trailing slash) |
| `NEXTAUTH_SECRET` | A long random string, e.g. the output of `openssl rand -base64 32` or any password generator |
| `GOOGLE_CLIENT_ID` | From Step 3 |
| `GOOGLE_CLIENT_SECRET` | From Step 3 |
| `SUPER_ADMIN_EMAIL` | The Google account that will run the portal (yours) |

   Everything else in `.env.example` is optional. Upstash Redis is strongly recommended for speed; see [PERFORMANCE.md](./PERFORMANCE.md). All options are in [CONFIGURATION.md](./CONFIGURATION.md).

4. Click **Deploy**.
5. **Match the region.** Open **Settings → Functions → Function Region** and pick the region matching your Neon project (table in [PERFORMANCE.md](./PERFORMANCE.md#1-run-vercel-in-the-same-region-as-neon)). Then **Deployments → ⋯ → Redeploy**.
6. Note the final URL. If it differs from what you entered in Step 3, update the Google OAuth URLs and `NEXTAUTH_URL`, then redeploy.

---

## Step 5: First sign-in and Platform Setup

1. Open your site and click **Sign In** → **Sign in with Google**, using the `SUPER_ADMIN_EMAIL` account.
2. You are taken to **Admin → Platform Setup** automatically. Fill in:
   - **Branding:** portal name, short name, institution, and logo URL.
   - **Search engines (SEO):** search title, description and verification codes ([SEO.md](./SEO.md)).
   - **Sign-in access:** your university email domain, and whether only students you add can sign in (roster mode).
   - **Class routine:** working days, which day the week starts on, lab groups and week rotation.
3. Click **Save & finish setup**. Then work through the **Next steps** list on the same page:
   1. **Courses:** add your semester's courses.
   2. **Routine:** add the weekly classes.
   3. **Users:** add students (needed for roster mode) and promote class representatives to **Admin**.
   4. **Drives:** connect Google Drive for course files (optional; see [GOOGLE_DRIVE.md](./GOOGLE_DRIVE.md)).
   5. **Announcements:** post your first notice.
4. *(Recommended)* Set an admin password and 2FA under **Settings → Security**, so you can also sign in on the *Admin* tab.

You can return to Platform Setup at any time from the admin sidebar.

---

## Updating your deployment

When this repository gets updates, open your fork on GitHub and click **Sync fork**. Vercel redeploys automatically.
If a release notes a database change, run the SQL snippet from the release notes in the Neon SQL Editor. For example, [`database/performance-indexes.sql`](../database/performance-indexes.sql) adds indexes to databases created with an older `setup.sql`.

---

## Troubleshooting

| Problem | Fix |
|---|---|
| Google shows `redirect_uri_mismatch` | The redirect URI in Google Cloud must exactly match `NEXTAUTH_URL` + `/api/auth/callback/google`, including `https` and with no trailing slash. |
| "Domain Mismatch" after signing in | The account isn't on the allowed domain set in Platform Setup. The super admin can always sign in; check `SUPER_ADMIN_EMAIL` for typos. |
| "Not on the Class List" | Roster mode is on and this email hasn't been added under **Admin → Users**. |
| Only some people can sign in with Google | The OAuth consent screen is still in *Testing*. Publish the app ([Google Cloud setup, Part 2](./GOOGLE_CLOUD_SETUP.md#part-2-configure-the-consent-screen-google-auth-platform)). |
| Build fails with `Environment variable not found: DIRECT_URL` | Add `DIRECT_URL` (the Neon direct connection string) in Vercel. |
| `Can't reach database server` after a quiet period | The Neon compute was waking up. The app already waits up to 15 seconds. If it keeps happening, check **Neon Console → Usage** that the project hasn't run out of free compute hours. |
| `password authentication failed` | Copy both strings again from Neon's **Connect** dialog. If you reset the role password, update both variables and redeploy. |
| `prepared statement ... already exists` | `DATABASE_URL` must be the **pooled** (`-pooler`) string; the app adds `pgbouncer=true` to it. With a different pooler, add `?pgbouncer=true` yourself. |
| The super admin isn't sent to Platform Setup | Sign out and back in. The role is saved the first time `SUPER_ADMIN_EMAIL` signs in. |
