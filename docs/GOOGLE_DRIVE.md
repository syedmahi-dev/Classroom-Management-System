# Google Drive (optional)

Course files (lecture notes, past papers, lab manuals) are stored in Google Drive rather than on the portal's server. That keeps hosting free, and Drive's free storage is generous. The rest of the portal works without it.

---

## 1. Enable the Drive API

Use the same Google Cloud project as for sign-in ([DEPLOYMENT.md, Step 3](./DEPLOYMENT.md#step-3-create-google-sign-in-google-cloud)).

1. **APIs & Services → Library** → search for **Google Drive API** → **Enable**.
2. **APIs & Services → Credentials** → open your OAuth client and add this redirect URI:
   `https://YOUR-APP.vercel.app/api/auth/callback/drive-manager`

## 2. Connect a Google account

1. Sign in as the super admin and open **Admin → Drives**.
2. Click **Connect** and choose the Google account whose Drive should hold the files. It can be a separate account created just for the class.
3. Approve the permissions. You're sent back to the Drives page and the account is listed. Its access token is stored in the `connected_drives` table.

> **"Google hasn't verified this app"**: full Drive access is a sensitive scope, so Google shows this warning until your app goes through verification. Only the super admin sees it, and only while connecting a drive. Click **Advanced → Go to (your app)**.

## 3. (Optional) choose a default folder

Create a folder in that Drive, open it, and copy the ID from the URL:
`https://drive.google.com/drive/folders/THIS_PART_IS_THE_ID`

Add it to Vercel as `GOOGLE_DRIVE_FOLDER_ID` and redeploy. Uploads go into this folder.

## 4. Use it

- **Admin → Files → Upload**: pick a course and category, then upload. Files go straight from the browser to Drive, so large files are fine.
- **Shared folders**: link an existing Drive folder (for example one your teacher shares) to a course. Its subfolders are synced and shown on the Resources page.

---

## Fallback credentials (advanced)

If no drive is connected from the admin panel, the app falls back to one of these environment variables:

- `GOOGLE_REFRESH_TOKEN`: an OAuth refresh token for the Drive account.
- `GOOGLE_SERVICE_ACCOUNT_KEY`: a Google service account key JSON, **base64-encoded** (`base64 -w 0 key.json`). Share the target folder with the service account's email.

Connecting from **Admin → Drives** is the recommended way; it needs no redeploy and supports several accounts.
