# Google Cloud setup: Google sign-in, Drive API and service accounts

This guide walks through every screen in the **Google Cloud Console**. Follow it once per deployment.

By the end you will have:

| You get | Goes into | Needed for |
|---|---|---|
| OAuth **Client ID** | `GOOGLE_CLIENT_ID` | Sign in with Google (**required**) |
| OAuth **Client secret** | `GOOGLE_CLIENT_SECRET` | Sign in with Google (**required**) |
| Drive API enabled | *(no variable)* | Course files in Google Drive (optional) |
| Service account key, base64 | `GOOGLE_SERVICE_ACCOUNT_KEY` | Drive without connecting a personal account (optional, advanced) |

> Before you start, know your site URL, e.g. `https://my-class.vercel.app`. If you haven't deployed yet, use `https://<your-vercel-project-name>.vercel.app` and correct it later. Everything below writes it as `https://YOUR-APP.vercel.app`.

---

## Part 1: Create a Google Cloud project

1. Open **https://console.cloud.google.com** and sign in with the Google account that will own the app. A dedicated class or department account is a good choice.
2. Click the **project picker** in the top bar, then **New project**.
3. **Project name:** e.g. `class-portal`. **Organization / Location:** leave as is, or pick your university's organization if you have one.
4. Click **Create**, then select the new project in the project picker. Every step below must happen inside this project.

---

## Part 2: Configure the consent screen (Google Auth Platform)

This is the screen students see when they click *Sign in with Google*.

1. Open **☰ Menu → APIs & Services → OAuth consent screen**. In the current console this opens **Google Auth Platform**. Click **Get started** if asked.
2. **App information**
   - **App name:** your portal name, e.g. `CSE-26 Class Portal`.
   - **User support email:** your email.
   - Click **Next**.
3. **Audience**
   - Choose **External**. Pick **Internal** only if everyone is on the same Google Workspace organization as this project, e.g. a university Workspace you administer.
   - Click **Next**.
4. **Contact information:** your email. Click **Next**, agree to the policy, click **Create**.
5. Open **Data Access** (left sidebar) → **Add or remove scopes** and tick:
   - `.../auth/userinfo.email`
   - `.../auth/userinfo.profile`
   - `openid`

   Click **Update**, then **Save**. These are non-sensitive scopes, so sign-in needs no Google review.
6. Open **Branding** (optional but recommended). Add your **App logo** and set **Application home page** to `https://YOUR-APP.vercel.app`. Under **Authorized domains**, add `vercel.app` or your custom domain.
7. Open **Audience** → **Publishing status** → click **Publish app** → **Confirm**.

   > While the app stays in **Testing**, only up to 100 manually added *test users* can sign in, and their sessions expire after 7 days. Publishing removes both limits. Basic sign-in scopes need no verification.

---

## Part 3: Create the OAuth client (Client ID and secret)

1. Open **Google Auth Platform → Clients** (older console: **APIs & Services → Credentials**).
2. Click **Create client** (or **Create credentials → OAuth client ID**).
3. **Application type:** `Web application`.
4. **Name:** e.g. `Class portal (production)`.
5. **Authorized JavaScript origins:** click **Add URI** for each:
   - `https://YOUR-APP.vercel.app`
   - `http://localhost:3000` (only if you'll run it on your computer)
6. **Authorized redirect URIs:** click **Add URI** for each:

   | URI | Why |
   |---|---|
   | `https://YOUR-APP.vercel.app/api/auth/callback/google` | Student and admin sign-in (**required**) |
   | `https://YOUR-APP.vercel.app/api/auth/callback/drive-manager` | Connecting Google Drive from **Admin → Drives** |
   | `http://localhost:3000/api/auth/callback/google` | Local development only |
   | `http://localhost:3000/api/auth/callback/drive-manager` | Local development only |

   The URIs must match **exactly**: same `https`, same domain, and no trailing slash.
7. Click **Create**. A dialog shows the **Client ID** and **Client secret**. Copy both now; the secret isn't shown again (you can create a new one later).
8. In Vercel → **Settings → Environment Variables**, add:
   - `GOOGLE_CLIENT_ID` = Client ID (ends in `.apps.googleusercontent.com`)
   - `GOOGLE_CLIENT_SECRET` = Client secret (starts with `GOCSPX-`)

   Then redeploy.

**Test it:** open your site → **Sign In** → **Sign in with Google**. If Google shows `Error 400: redirect_uri_mismatch`, the URI in step 6 doesn't match your `NEXTAUTH_URL`. Fix it and try again; changes can take a few minutes to apply.

> **Custom domain later?** Add the new domain to the JavaScript origins and redirect URIs, update `NEXTAUTH_URL` in Vercel, and redeploy.

---

## Part 4: Enable the Google Drive API (optional: course files)

Skip this part if you don't need file storage.

1. Open **☰ Menu → APIs & Services → Library**.
2. Search for **Google Drive API** → open it → click **Enable**.
3. Go back to **Google Auth Platform → Data Access → Add or remove scopes** and add:
   - `https://www.googleapis.com/auth/drive`
   - `https://www.googleapis.com/auth/drive.file`

   Click **Update → Save**. Drive is a *restricted* scope, so Google shows an "unverified app" warning the first time the super admin connects a drive. That's expected: click **Advanced → Go to (app name)**. Students never see it; only the super admin connects drives.
4. Make sure the `.../api/auth/callback/drive-manager` redirect URI from Part 3 is added.
5. In the portal, go to **Admin → Drives → Connect** and choose the Google account that should store the files. Nothing needs to be copied into Vercel.

More detail: [GOOGLE_DRIVE.md](./GOOGLE_DRIVE.md).

---

## Part 5: Create a service account key (optional, advanced)

A service account is a robot Google account that the server uses without anyone signing in. You only need it if you don't want to connect a personal Google account under **Admin → Drives**.

1. Open **☰ Menu → IAM & Admin → Service Accounts** → **Create service account**.
2. **Name:** e.g. `portal-drive`. Click **Create and continue**. Skip the optional role steps and click **Done**.
3. Click the new service account → **Keys** tab → **Add key → Create new key → JSON → Create**. A `.json` file downloads. Treat it like a password.
4. Base64-encode the file:

   ```bash
   # macOS / Linux
   base64 -i key.json | tr -d '\n'
   ```
   ```powershell
   # Windows PowerShell
   [Convert]::ToBase64String([IO.File]::ReadAllBytes("key.json"))
   ```

5. In Vercel, set `GOOGLE_SERVICE_ACCOUNT_KEY` to that base64 text.
6. In Google Drive, **share the target folder** with the service account's email (`portal-drive@PROJECT.iam.gserviceaccount.com`) as **Editor**. Put that folder's ID in `GOOGLE_DRIVE_FOLDER_ID`.
7. Redeploy. Delete the downloaded `key.json` from your computer once it's stored in Vercel.

> **Organization blocks key creation?** Some Google Workspace organizations disable service account keys (`iam.disableServiceAccountKeyCreation`). Use **Admin → Drives → Connect** instead.

---

## Common errors

| Message | Cause | Fix |
|---|---|---|
| `Error 400: redirect_uri_mismatch` | Redirect URI not registered, or differs from `NEXTAUTH_URL` | Add the exact URI from Part 3, step 6 |
| `Error 403: access_denied` + "has not completed the Google verification process" | App still in **Testing** and the user isn't a test user | Publish the app (Part 2, step 7) |
| `Error 401: invalid_client` | Wrong or old client secret, or stray spaces in Vercel | Re-copy the ID and secret, redeploy |
| "This app isn't verified" when connecting Drive | Restricted Drive scope | Expected for the super admin: **Advanced → Go to app** |
| Drive upload says `No valid refresh token or service account available` | No drive connected and no service account key | Connect a drive in **Admin → Drives**, or do Part 5 |
