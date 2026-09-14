# Setup flow & credentials checklist

This is the one-page map of **everything you need to create, where each credential comes from, and where it goes**. Work top to bottom; the linked guides have the click-by-click steps.

---

## The full flow

```
1. GitHub     Fork the repository
      │
2. Neon       Create project → run database/setup.sql in the SQL Editor → copy 2 connection strings
      │
3. Google     Create project → consent screen → OAuth client → copy Client ID + secret
   Cloud      (optional) enable Drive API · (optional) service account key
      │
4. Vercel     Import the fork → paste environment variables → Deploy → match the function region to Neon
      │
5. Google     Put the final Vercel URL into the OAuth client's origins + redirect URIs
   Cloud
      │
6. Portal     Sign in as SUPER_ADMIN_EMAIL → Platform Setup → courses, routine, users
      │
7. Optional   Upstash Redis (recommended for speed) · Admin → Drives (Google Drive) · Firebase push
```

| Step | Guide |
|---|---|
| 1, 2, 4, 6 | [DEPLOYMENT.md](./DEPLOYMENT.md) |
| 3, 5 | [GOOGLE_CLOUD_SETUP.md](./GOOGLE_CLOUD_SETUP.md) |
| 7: Upstash Redis & speed | [PERFORMANCE.md](./PERFORMANCE.md) |
| 7: Drive | [GOOGLE_DRIVE.md](./GOOGLE_DRIVE.md) |
| 7: Push notifications | [PUSH_NOTIFICATIONS.md](./PUSH_NOTIFICATIONS.md) |
| Portal settings | [CONFIGURATION.md](./CONFIGURATION.md) |

---

## Credentials checklist

Tick each one off as you add it in **Vercel → Settings → Environment Variables**.

### Required (the site won't work without these)

| ✓ | Variable | Where it comes from | Guide |
|---|---|---|---|
| ☐ | `DATABASE_URL` | Neon → **Dashboard → Connect** → *Connection pooling* **ON** → copy (host contains `-pooler`) | [Deployment, Step 2](./DEPLOYMENT.md#step-2-create-the-database-neon) |
| ☐ | `DIRECT_URL` | Same dialog → *Connection pooling* **OFF** → copy. With Vercel's Neon integration, the value of `DATABASE_URL_UNPOOLED` | same |
| ☐ | `NEXTAUTH_URL` | Your site URL, e.g. `https://my-class.vercel.app` (no trailing slash) | [Deployment, Step 4](./DEPLOYMENT.md#step-4-deploy-vercel) |
| ☐ | `NEXTAUTH_SECRET` | You generate it: `openssl rand -base64 32` or any 32+ character random string | same |
| ☐ | `GOOGLE_CLIENT_ID` | Google Cloud → **Google Auth Platform → Clients** | [Google Cloud, Part 3](./GOOGLE_CLOUD_SETUP.md#part-3-create-the-oauth-client-client-id-and-secret) |
| ☐ | `GOOGLE_CLIENT_SECRET` | Same client, shown once on creation | same |
| ☐ | `SUPER_ADMIN_EMAIL` | The Google account that will run the portal | [Deployment, Step 4](./DEPLOYMENT.md#step-4-deploy-vercel) |

### Recommended

| ✓ | Variable(s) | Where it comes from | Unlocks |
|---|---|---|---|
| ☐ | `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Upstash → your Redis database → **REST API** | Shared cache across server instances; keeps Neon asleep for cached pages ([Performance](./PERFORMANCE.md#2-turn-on-upstash-redis-free)) |

### Optional

| ✓ | Variable(s) | Where it comes from | Unlocks |
|---|---|---|---|
| ☐ | `REDIS_URL` | Upstash → your Redis database → **Connect → ioredis** (`rediss://…`) | Instant live updates between open screens |
| ☐ | `GOOGLE_DRIVE_FOLDER_ID` | The ID in a Drive folder URL | Default upload folder |
| ☐ | `GOOGLE_SERVICE_ACCOUNT_KEY` | Google Cloud → **IAM & Admin → Service Accounts → Keys**, base64-encoded | Drive without connecting a personal account ([Part 5](./GOOGLE_CLOUD_SETUP.md#part-5-create-a-service-account-key-optional-advanced)) |
| ☐ | `GOOGLE_REFRESH_TOKEN` | Legacy alternative to the above; not needed if you use **Admin → Drives** | Drive fallback |
| ☐ | `NEXT_PUBLIC_FIREBASE_API_KEY`, `..._AUTH_DOMAIN`, `..._PROJECT_ID`, `..._STORAGE_BUCKET`, `..._MESSAGING_SENDER_ID`, `..._APP_ID`, `..._MEASUREMENT_ID` | Firebase → **Project settings → General → Web app config** | Push notifications |
| ☐ | `NEXT_PUBLIC_FCM_VAPID_KEY` | Firebase → **Project settings → Cloud Messaging → Web Push certificates** | Push notifications |
| ☐ | `FIREBASE_SERVICE_ACCOUNT_KEY` | Firebase → **Project settings → Service accounts → Generate new private key**, base64-encoded | Sending push notifications from the server |
| ☐ | `CRON_SECRET` | You generate it (any random string) | Protects the daily cache-refresh job |
| ☐ | `ALLOWED_DOMAIN` | Your email domain, e.g. `university.edu` | Starting value before Platform Setup is saved |
| ☐ | `TEST_ACCOUNT_EMAILS` | Comma-separated student emails | Password login for test students |
| ☐ | `NEXT_PUBLIC_DOCS_URL` | Link to your fork's docs | Where the landing page **Read the Docs** button points |

After adding or changing any variable, redeploy: **Vercel → Deployments → ⋯ → Redeploy**.

---

## Background workers: what you need to create

The portal has three background pieces. **None of them needs its own server.**

| Worker | What it does | What you do |
|---|---|---|
| **App service worker** (`worker/index.ts` → `public/sw.js`) | Makes the portal installable and lets recently viewed pages open offline | **Nothing.** It's generated automatically by `npm run build` (next-pwa) on every Vercel deploy. |
| **Firebase messaging worker** (`public/firebase-messaging-sw.js`) | Shows push notifications while the portal is closed | Only if you use push: paste your Firebase web config into the `firebaseConfig` object in that file and commit ([Push notifications, Step 5](./PUSH_NOTIFICATIONS.md#5-put-the-config-in-the-service-worker)). Service workers can't read environment variables, so this one value set lives in code. These values are public, not secrets. |
| **Scheduled job** (`/api/cron/invalidate-cache`, defined in `vercel.json`) | Clears cached routine, announcements, files and exams every day at 05:00 UTC | **Nothing.** Vercel registers it on deploy (visible under **Settings → Cron Jobs**). Optionally set `CRON_SECRET`. |

---

## Keep these secret

Never commit these, and never paste them into chat or issues: `DATABASE_URL`, `DIRECT_URL`, `NEXTAUTH_SECRET`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_SERVICE_ACCOUNT_KEY`, `GOOGLE_REFRESH_TOKEN`, `FIREBASE_SERVICE_ACCOUNT_KEY`, `UPSTASH_REDIS_REST_TOKEN`, `REDIS_URL`, `CRON_SECRET`.

Values starting with `NEXT_PUBLIC_` are sent to browsers by design and are not secrets.

If a secret leaks, rotate it at its source (reset the role password in **Neon → Roles**, create a new Google client secret or service account key), update it in Vercel, and redeploy.
