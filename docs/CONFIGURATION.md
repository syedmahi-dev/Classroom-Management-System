# Configuration

The portal is configured in two places:

1. **Environment variables**: secrets and connections (database, Google, Firebase). These are set in Vercel, or in `.env` when running locally.
2. **Platform Setup**: everything about *your class* (name, logo, who can sign in, how the routine works). The super admin edits these in the app under **Admin → Platform Setup**, with no redeploy.

---

## 1. Environment variables

The template is [`.env.example`](../.env.example). After changing a variable in Vercel, redeploy for it to take effect.

### Required

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Neon **pooled** connection string (host contains `-pooler`). Used by the running app. The app adds `pgbouncer=true` and `connect_timeout=15` automatically if they're missing. |
| `DIRECT_URL` | Neon **direct** (unpooled) connection string; with Vercel's Neon integration, the value of `DATABASE_URL_UNPOOLED`. Used by Prisma CLI commands. |
| `NEXTAUTH_URL` | Public URL of the site, no trailing slash. Also used to build the Google redirect URIs and the sitemap. |
| `NEXTAUTH_SECRET` | Random secret that signs session cookies. Changing it signs everyone out. |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Google OAuth client, used for sign-in and for connecting Google Drive. |
| `SUPER_ADMIN_EMAIL` | This Google account becomes super admin when it signs in, and it is always allowed to sign in whatever the access rules say. |

### Optional

| Variable | Purpose |
|---|---|
| `ALLOWED_DOMAIN` | Starting value for *Allowed email domain* until Platform Setup is saved. |
| `TEST_ACCOUNT_EMAILS` | Comma-separated **student** emails that may use email + password login in production. Intended for testing only. |
| `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` | **Recommended.** Shared API response cache; cached pages don't wake the Neon database. Without them, each server instance keeps its own short-lived memory cache. See [PERFORMANCE.md](./PERFORMANCE.md). |
| `REDIS_URL` | A `redis://` or `rediss://` URL used for live updates (Server-Sent Events). Without it, pages still refresh their data when opened; changes just don't appear instantly on screens that are already open. Upstash also provides this URL. |
| `GOOGLE_DRIVE_FOLDER_ID` | Default Drive folder for uploads. See [GOOGLE_DRIVE.md](./GOOGLE_DRIVE.md). |
| `GOOGLE_REFRESH_TOKEN` / `GOOGLE_SERVICE_ACCOUNT_KEY` | Fallback Drive credentials when no drive is connected from **Admin → Drives**. |
| `NEXT_PUBLIC_FIREBASE_*`, `NEXT_PUBLIC_FCM_VAPID_KEY`, `FIREBASE_SERVICE_ACCOUNT_KEY` | Push notifications. See [PUSH_NOTIFICATIONS.md](./PUSH_NOTIFICATIONS.md). |
| `CRON_SECRET` | When set, the scheduled job at `/api/cron/invalidate-cache` only accepts requests carrying this secret. Vercel sends it automatically. |
| `NEXT_PUBLIC_DOCS_URL` | Where the landing page **Read the Docs** button points. Defaults to the upstream repository's `docs/` folder; set it to your fork's docs URL if you want. |

---

## 2. Platform Setup (super admin only)

Open **Admin → Platform Setup**. The first time the super admin signs in, they are sent here automatically.

### Branding

| Setting | Where it appears |
|---|---|
| **Portal name** | Landing page headline, sign-in page, browser tab title, installed app name |
| **Short name** | Sidebar, landing page navbar, boot and loading screens, dashboard badge |
| **Institution** | Sign-in page, landing page text and footer (leave empty to hide) |
| **Logo URL** | Landing page, sign-in page, sidebar, browser icon. Use a file in `/public` (e.g. `/logo.svg`) or an `https://` image link. |

To use your own logo file, add it to the `public/` folder of your fork (e.g. `public/my-logo.png`) and set the Logo URL to `/my-logo.png`. The home-screen icons are in `public/icons/`; replace those PNGs (same file names and sizes) if you also want a custom app icon.

### Search engines (SEO)

| Setting | Effect |
|---|---|
| **Allow search engines to list this site** | On: `robots.txt` allows the public pages and the sitemap lists them. Off: every page is marked `noindex` and `robots.txt` blocks everything. |
| **Search result title / description** | The title and snippet in Google results and link previews. Empty falls back to the portal name and a generated description. |
| **Keywords** | Comma-separated `<meta name="keywords">`. |
| **Link preview image URL** | Open Graph / X image (1200 × 630). Empty uses the logo. |
| **Google / Bing verification** | Adds the `google-site-verification` / `msvalidate.01` meta tag. Paste the code or the whole tag. |

Only the landing and login pages are public; step-by-step ranking setup is in [SEO.md](./SEO.md).

### Sign-in access

| Setting | Effect |
|---|---|
| **Allowed email domain** | Only Google accounts ending in `@this-domain` can sign in, e.g. `university.edu`. Leave empty to allow any domain. |
| **Roster mode** | Only users already listed under **Admin → Users** can sign in. Add students there with **Add Student**. |

The two settings combine: with both set, a student needs the right domain **and** must be on the list. With neither set, anyone with a Google account can sign in as a student; the form warns you about this. New users always start as **Student**. Promote class representatives to **Admin** on the Users page.

### Class routine

| Setting | Effect |
|---|---|
| **Working days** | The days shown on the routine page and offered when adding classes. On a non-working day, the dashboard shows the next working day's classes. |
| **Week starts on** | The first day of each routine week. Set this **before** the semester starts, because skipped weeks are stored by their start date. |
| **Time zone** | Used for the dashboard greeting (morning/afternoon/evening). IANA names such as `Asia/Dhaka` or `Europe/London`. |
| **Lab groups** | *Two groups by student ID*: students whose ID ends in an even digit are Group 1, odd digits Group 2. Classes can target *All*, *Odd* or *Even*. *No lab groups*: everyone sees every class. |
| **Week rotation** | *Alternate Type A / Type B weeks*: classes marked "Odd weeks" or "Even weeks" appear every other week, following the Week Manager. *Same routine every week*: those markers are ignored. |

How lab groups and week rotation work together is explained in [HOW_IT_WORKS.md](./HOW_IT_WORKS.md#class-routine-engine).

### Other admin settings

- **Semester transition** (super admin, **Settings** page): switching to a new semester archives current routines, exams and study groups. Courses, polls and announcements are kept.
- **Admin password & 2FA** (**Settings → Security**): admins can add a password and an authenticator app, so they can also sign in on the *Admin* tab of the login page.
