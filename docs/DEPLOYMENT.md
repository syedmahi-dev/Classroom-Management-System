# Deployment guide

This guide takes you from nothing to a live class portal. You don't need to write code, but you will copy values between four websites: GitHub, Supabase, Google Cloud and Vercel. Keep a notes file open while you work.

**What it costs:** $0 on the free tiers of all four services.
**Time:** about 30 minutes.

```
Students' browsers / installed app
            │  HTTPS
            ▼
   Vercel (runs the Next.js app)
      │                    │
      │ Prisma             │ Google APIs
      ▼                    ▼
 Supabase Postgres    Google sign-in + Google Drive
```

---

## Step 1: Fork the repository

1. Sign in to GitHub and open this repository.
2. Click **Fork** → **Create fork**.

Vercel will deploy from your fork. Whenever you pull in updates, Vercel redeploys automatically.

---

## Step 2: Create the database (Supabase)

1. Go to [supabase.com](https://supabase.com) → **New project**.
2. Pick a name, set a **database password** (save it in your notes), and choose the region closest to your students.
3. When the project is ready, open **SQL Editor** → **New query**.
4. Open [`supabase/setup.sql`](../supabase/setup.sql) from your fork, copy the whole file into the editor, and click **Run**. It creates all the tables and turns on Row Level Security.
5. Click **Connect** at the top of the project page → **ORMs** → **Prisma**. You'll see two connection strings:
   - The one on port **6543** goes into `DATABASE_URL`.
   - The one on port **5432** goes into `DIRECT_URL`.

   Replace `[YOUR-PASSWORD]` in both with your database password.

> Run `setup.sql` only once, on an empty project. If it shows "already exists" errors, the tables were created by an earlier run.

---

## Step 3: Create Google sign-in (Google Cloud)

1. Open the [Google Cloud Console](https://console.cloud.google.com) and create a project (for example `class-portal`).
2. Go to **APIs & Services → OAuth consent screen**:
   - User type: **External**.
   - Fill in the app name, support email and developer email.
   - The only scopes needed for sign-in are `openid`, `email` and `profile` (Google adds them by default).
   - When the form is complete, click **Publish app**. While the app is in *Testing* mode, only the test users you add by hand can sign in.
3. Go to **APIs & Services → Credentials → Create credentials → OAuth client ID**:
   - Application type: **Web application**.
   - **Authorized JavaScript origins:** `https://YOUR-APP.vercel.app`
   - **Authorized redirect URIs:**
     - `https://YOUR-APP.vercel.app/api/auth/callback/google` (sign-in)
     - `https://YOUR-APP.vercel.app/api/auth/callback/drive-manager` (only if you'll use Google Drive)
4. Copy the **Client ID** and **Client secret** into your notes.

You won't know your final Vercel URL until Step 4. You can enter a guess now (Vercel uses `https://<project-name>.vercel.app`) and edit these URLs afterwards.

---

## Step 4: Deploy (Vercel)

1. Go to [vercel.com](https://vercel.com) → **Add New… → Project** → import your fork.
2. Leave the framework preset as **Next.js** and the build settings at their defaults. The repo's build command already runs `prisma generate`.
3. Open **Environment Variables** and add these:

| Name | Value |
|---|---|
| `DATABASE_URL` | Supabase connection string on port 6543 (from Step 2) |
| `DIRECT_URL` | Supabase connection string on port 5432 (from Step 2) |
| `NEXTAUTH_URL` | `https://YOUR-APP.vercel.app` (no trailing slash) |
| `NEXTAUTH_SECRET` | A long random string, e.g. the output of `openssl rand -base64 32` or any password generator |
| `GOOGLE_CLIENT_ID` | From Step 3 |
| `GOOGLE_CLIENT_SECRET` | From Step 3 |
| `SUPER_ADMIN_EMAIL` | The Google account that will run the portal (yours) |

   Everything else in `.env.example` is optional. You can add it later; see [CONFIGURATION.md](./CONFIGURATION.md).

4. Click **Deploy**. When it finishes, note the URL. If it differs from what you entered in Step 3, update the Google OAuth URLs and `NEXTAUTH_URL`, then redeploy from **Deployments → ⋯ → Redeploy**.

---

## Step 5: First sign-in and Platform Setup

1. Open your site and click **Sign In** → **Sign in with Google**, using the `SUPER_ADMIN_EMAIL` account.
2. You are taken to **Admin → Platform Setup** automatically. Fill in:
   - **Branding:** portal name, short name, institution, and logo URL.
   - **Sign-in access:** your university email domain, and whether only students you add can sign in (roster mode).
   - **Class routine:** working days, which day the week starts on, lab groups and week rotation.
3. Click **Save & finish setup**. Then work through the **Next steps** list on the same page:
   1. **Courses:** add your semester's courses.
   2. **Routine:** add the weekly classes.
   3. **Users:** add students (needed for roster mode) and promote class representatives to **Admin**.
   4. **Drives:** connect Google Drive for course files (optional; see [GOOGLE_DRIVE.md](./GOOGLE_DRIVE.md)).
   5. **Announcements:** post your first notice.

You can return to Platform Setup at any time from the admin sidebar.

---

## Updating your deployment

When this repository gets updates, open your fork on GitHub and click **Sync fork**. Vercel redeploys automatically.
If a release notes a database change, run the SQL snippet from the release notes in the Supabase SQL Editor.

---

## Troubleshooting

| Problem | Fix |
|---|---|
| Google shows `redirect_uri_mismatch` | The redirect URI in Google Cloud must exactly match `NEXTAUTH_URL` + `/api/auth/callback/google`, including `https` and with no trailing slash. |
| "Domain Mismatch" after signing in | The account isn't on the allowed domain set in Platform Setup. The super admin can always sign in; check `SUPER_ADMIN_EMAIL` for typos. |
| "Not on the Class List" | Roster mode is on and this email hasn't been added under **Admin → Users**. |
| Only some people can sign in with Google | The OAuth consent screen is still in *Testing*. Publish the app (Step 3). |
| Build fails with `Environment variable not found: DIRECT_URL` | Add `DIRECT_URL` in Vercel; Prisma requires it even though the app runs on `DATABASE_URL`. |
| Errors mentioning `prepared statement ... already exists` | `DATABASE_URL` must use port 6543 and end with `?pgbouncer=true`. |
| The super admin isn't sent to Platform Setup | Sign out and back in. The role is saved the first time `SUPER_ADMIN_EMAIL` signs in. |
