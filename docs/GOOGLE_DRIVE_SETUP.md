# Google Drive Cloud Storage Integration Guide

The **Classroom Management System** uses Google Drive as its centralized file storage engine. This architectural design provides **zero hosting storage costs** and allows university batches to store hundreds of gigabytes of lecture notes, past papers, lab manuals, and datasets without incurring server storage bills.

Students browse, search, preview, and download files directly through the modern web UI, while the system transparently streams files to and from Google Drive.

---

## 1. How It Works

```
┌─────────────────┐       Upload File        ┌──────────────────┐
│   Admin / CR    │ ───────────────────────> │  Next.js Server  │
│  (/admin/files) │                          │  (Memory Stream) │
└─────────────────┘                          └─────────┬────────┘
                                                       │ Direct Pipe
                                                       ▼
┌─────────────────┐      Download Stream     ┌──────────────────┐
│     Student     │ <─────────────────────── │   Google Drive   │
│   (/resources)  │                          │  (Cloud Storage) │
└─────────────────┘                          └──────────────────┘
```

- Files uploaded in `/admin/files` are streamed through Next.js directly into Google Drive via the Drive API v3.
- Files are never saved to server disk, ensuring complete compatibility with serverless environments like Vercel.
- The database stores only file metadata (filename, size, MIME type, category, course association, and Google Drive file ID).
- When a student downloads a file, the server streams the binary content directly with appropriate caching and content-disposition headers.

---

## 2. Google Cloud Console Configuration

### 2.1 Create Google Cloud Project
1. Open the [Google Cloud Console](https://console.cloud.google.com).
2. Click the project dropdown in the top bar and select **New Project**.
3. Name the project (e.g., `Classroom-Portal-Storage`) and click **Create**.

### 2.2 Enable Required APIs
1. In the navigation menu, go to **APIs & Services** -> **Enabled APIs & Services**.
2. Click **+ Enable APIs and Services** at the top.
3. Search for and enable the following APIs:
   - **Google Drive API**
   - **Google People API** (or Google+ API for user identity)

### 2.3 Configure OAuth Consent Screen
1. Go to **APIs & Services** -> **OAuth consent screen**.
2. Select **External** and click **Create**.
3. Fill in the required fields:
   - **App name**: `Classroom Management System`
   - **User support email**: Your email address
   - **Developer contact information**: Your email address
4. Click **Save and Continue** to advance to the **Scopes** step.
5. Click **Add or Remove Scopes** and add:
   - `openid`
   - `.../auth/userinfo.email`
   - `.../auth/userinfo.profile`
   - `https://www.googleapis.com/auth/drive.file` (Per-file access)
   - `https://www.googleapis.com/auth/drive` (Full drive access for folder syncing)
6. Click **Update** and then **Save and Continue**.
7. If your app status is **Testing**, add your administrative Google accounts under **Test users**.

### 2.4 Create OAuth 2.0 Credentials
1. Go to **APIs & Services** -> **Credentials**.
2. Click **+ Create Credentials** -> **OAuth Client ID**.
3. Application type: **Web application**.
4. Name: `Classroom Drive Manager`.
5. **Authorized JavaScript origins**:
   - `http://localhost:3000` (Local development)
   - `https://your-portal.vercel.app` (Production URL)
6. **Authorized redirect URIs**:
   - `http://localhost:3000/api/auth/callback/drive-manager`
   - `https://your-portal.vercel.app/api/auth/callback/drive-manager`
7. Click **Create** and copy your **Client ID** and **Client Secret**.

---

## 3. Connecting Google Drive Accounts in the Portal

The system supports connecting multiple Google Drive accounts (e.g. personal drives, department drives, or batch drives) directly from the visual interface.

1. Sign in to your portal with your `super_admin` account.
2. Navigate to **/admin/drives**.
3. Click **Connect New Drive**.
4. You will be redirected to the Google OAuth consent screen. Sign in with the Google account you wish to use for file storage.
5. Grant the requested Drive permissions.
6. Upon authorization, Google will redirect you back to `/admin/drives`. The account label, email, and active status will appear in the Drive Manager table.

---

## 4. Linking Shared Google Drive Folders

If your class already has existing Google Drive folders with notes, you can link them without re-uploading individual files:

1. In Google Drive, open the folder containing your class materials.
2. Click **Share** -> Set General Access to **"Anyone with the link can view"**.
3. Copy the folder URL or extract the folder ID (the string of characters after `/folders/` in the URL).
4. In your admin portal, go to **/admin/files** or **/admin/shared-drives**.
5. Paste the folder URL, assign a name and course code, and click **Sync Folder**.
6. The portal will traverse the folder hierarchy, indexing all subfolders and files into the student resource explorer (`/resources`).

---

## 5. Security & Soft-Deletion Policy

- **Soft-Hide**: Files marked as hidden in `/admin/files` are immediately concealed from students in `/resources` without deleting the underlying file on Google Drive.
- **Permanent Deletion**: When an administrator permanently deletes a file from the admin portal, the system removes the file from Google Drive first. Only after Google confirms the deletion is the database record removed.
- **Audit Logging**: Every file upload, sync, and deletion is recorded in the administrative audit log (`/admin/audit`).
