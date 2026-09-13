# Google Authentication & OAuth 2.0 Setup Guide

This guide walks you through setting up Google OAuth 2.0 authentication for the **Classroom Management System**, enabling students to sign in seamlessly with their institutional Google accounts and granting administrators privileged access.

---

## 1. Authentication Architecture

The system uses [NextAuth v5](https://authjs.dev) with a dual-provider strategy:

- **Google OAuth Provider**: Used by students and administrative staff. It verifies institutional domain constraints and cross-references the student against the pre-configured **Student Enrollment Roster**.
- **Credentials Provider**: Used by administrators and CRs who need password + optional 2-Factor Authentication (TOTP via Google Authenticator).
- **Auto Super-Admin Escalation**: When the email address matching `SUPER_ADMIN_EMAIL` signs in via Google OAuth, the system automatically elevates their role to `super_admin` in the database.

---

## 2. Google Cloud Console Setup

### Step 1: Create a Google Cloud Project
1. Navigate to the [Google Cloud Console](https://console.cloud.google.com).
2. Click the project selector dropdown in the top navigation bar and click **New Project**.
3. Project name: `Classroom Portal Auth` (or your preferred name).
4. Click **Create**.

### Step 2: Configure OAuth Consent Screen
1. In the left-hand navigation menu, select **APIs & Services** -> **OAuth consent screen**.
2. Select User Type:
   - **Internal**: Choose this if your university has a Google Workspace organization and you only want users within your domain to access the app.
   - **External**: Choose this if your institutional emails are hosted on standard Google accounts or you want multi-domain flexibility.
3. Click **Create**.
4. Fill in the required application information:
   - **App name**: `Classroom Management System`
   - **User support email**: Your email address
   - **App logo** (optional): Upload your institution or department crest
   - **Application home page**: `https://your-portal.vercel.app` (or `http://localhost:3000`)
   - **Developer contact information**: Your email address
5. Click **Save and Continue**.
6. On the **Scopes** page, click **Add or Remove Scopes** and select:
   - `.../auth/userinfo.email`
   - `.../auth/userinfo.profile`
   - `openid`
7. Click **Update**, then **Save and Continue**.
8. If your app is in "Testing" status, add your own email and a few student test emails under **Test users**.

### Step 3: Create OAuth 2.0 Client Credentials
1. In the left-hand navigation menu, select **APIs & Services** -> **Credentials**.
2. Click **+ Create Credentials** at the top and choose **OAuth client ID**.
3. In the **Application type** dropdown, select **Web application**.
4. Set Name: `Classroom Web Authentication`.
5. **Authorized JavaScript origins**:
   - For local development: `http://localhost:3000`
   - For production: `https://your-portal.vercel.app` (and custom domains, if applicable)
6. **Authorized redirect URIs**:
   Add the following URIs:
   - `http://localhost:3000/api/auth/callback/google`
   - `http://localhost:3000/api/auth/callback/drive-manager`
   - `https://your-portal.vercel.app/api/auth/callback/google`
   - `https://your-portal.vercel.app/api/auth/callback/drive-manager`
7. Click **Create**. A dialog will display your **Client ID** and **Client Secret**.
8. Copy these values immediately.

---

## 3. Environment Variable Configuration

Add the credentials to your `.env` file (locally) and in your Vercel Environment Variables dashboard:

```env
# Google OAuth 2.0 Credentials
GOOGLE_CLIENT_ID="123456789012-abcdefghijklmnopqrstuvwxyz.apps.googleusercontent.com"
GOOGLE_CLIENT_SECRET="GOCSPX-your_client_secret_here"

# Domain Restrictions
# Restricts Google sign-in to users ending with @university.edu.
# Comma-separated for multiple domains. Leave empty to allow any domain.
ALLOWED_DOMAIN="university.edu"

# Super Admin Designation
# This email is automatically granted super_admin role on initial login.
SUPER_ADMIN_EMAIL="admin@university.edu"

# NextAuth Base URL
NEXTAUTH_URL="https://your-portal.vercel.app"

# NextAuth Encryption Secret (Generate via: openssl rand -hex 32)
NEXTAUTH_SECRET="e9a2b71946c2459e8e58129034fa940e72c842b109384910248c894231b40289"
```

---

## 4. Student Enrollment Roster Verification

By default, the Classroom Management System enforces a **strict pre-enrollment gatekeeper**:

1. Even if a student possesses an email matching `ALLOWED_DOMAIN`, they cannot sign in unless their email has been pre-enrolled by the Super Admin in the Student Roster.
2. If an unenrolled student attempts to sign in, the authentication flow halts and redirects them to:
   `/auth/error?reason=not_enrolled`
   with a clear message explaining that their account must be enrolled by their Class Representative.
3. If you prefer to allow open registration (any student with a valid institutional email can sign in), set the following environment variable:
   ```env
   ALLOW_OPEN_REGISTRATION="true"
   ```
