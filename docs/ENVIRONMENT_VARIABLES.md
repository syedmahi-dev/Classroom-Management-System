# Environment Variables Reference

This document provides a detailed reference for all environment variables used by the **Classroom Management System**.

---

## 1. Database Configuration

| Variable | Required | Default | Description | Example |
|---|---|---|---|---|
| `DATABASE_URL` | Yes | - | PostgreSQL connection string. When using Supabase or Neon, this should point to the connection pooler (port 6543) with `?pgbouncer=true`. | `postgresql://postgres.[id]:[pass]@pooler.supabase.com:6543/postgres?pgbouncer=true` |
| `DIRECT_URL` | Yes | - | Direct non-pooled connection string (port 5432) used for Prisma migrations and schema pushes. | `postgresql://postgres.[id]:[pass]@pooler.supabase.com:5432/postgres` |

---

## 2. Authentication (NextAuth v5)

| Variable | Required | Default | Description | Example |
|---|---|---|---|---|
| `NEXTAUTH_URL` | Yes | - | Canonical base URL of your deployed application. Use `http://localhost:3000` for local development. | `https://classroom.your-university.edu` |
| `NEXTAUTH_SECRET` | Yes | - | 32-byte cryptographic secret used to encrypt session JWT tokens and cookies. | Generate with `openssl rand -hex 32` |
| `AUTH_SECRET` | No | - | Alias for `NEXTAUTH_SECRET` recognized by Auth.js. | - |
| `SUPER_ADMIN_EMAIL` | Yes | - | Primary administrator email. When this user logs in via Google, they are automatically granted the `super_admin` role. | `cr@university.edu` |
| `ALLOWED_DOMAIN` | No | Empty (all domains) | Institutional email domain constraint. Only users with emails matching this domain can sign in. Can be comma-separated for multiple domains. | `university.edu, alumni.university.edu` |
| `ALLOW_OPEN_REGISTRATION` | No | `false` | When `false`, users must be pre-enrolled in the `student_enrollments` roster. When `true`, any user from `ALLOWED_DOMAIN` can register. | `false` |
| `TEST_ACCOUNT_EMAILS` | No | Empty | Comma-separated list of test email addresses allowed to use password credentials login in production. | `test1@example.com,test2@example.com` |

---

## 3. Google Cloud OAuth & Drive Storage

| Variable | Required | Default | Description | Example |
|---|---|---|---|---|
| `GOOGLE_CLIENT_ID` | Yes | - | OAuth 2.0 Web Client ID generated from the Google Cloud Console. | `1234567890-abcdef.apps.googleusercontent.com` |
| `GOOGLE_CLIENT_SECRET` | Yes | - | OAuth 2.0 Web Client Secret generated from Google Cloud Console. | `GOCSPX-yourClientSecret` |
| `GOOGLE_REFRESH_TOKEN` | No | - | Fallback refresh token for automated server-to-drive background sync. | `1//04abcde...` |
| `GOOGLE_DRIVE_FOLDER_ID` | No | - | Root folder ID in Google Drive where class resources and course materials are stored. | `1BxiMVs0XRA5nFMdKvBHK...` |
| `GOOGLE_SERVICE_ACCOUNT_KEY` | No | - | Optional Base64-encoded Google Cloud Service Account JSON for enterprise drive access. | Base64 string |

---

## 4. Push Notifications (Firebase Cloud Messaging)

### Client-Side Variables (Exposed to Browser)

| Variable | Required | Default | Description | Example |
|---|---|---|---|---|
| `NEXT_PUBLIC_FIREBASE_API_KEY` | For Push | - | Firebase web project API key. | `AIzaSy...` |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | For Push | - | Firebase web auth domain. | `your-app.firebaseapp.com` |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | For Push | - | Firebase project identifier. | `your-app-id` |
| `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` | For Push | - | Firebase storage bucket address. | `your-app.appspot.com` |
| `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | For Push | - | Firebase Cloud Messaging numerical sender ID. | `123456789012` |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | For Push | - | Firebase web application identifier. | `1:123456789012:web:abcdef` |
| `NEXT_PUBLIC_FCM_VAPID_KEY` | For Push | - | Web push certificate public key generated in Firebase Cloud Messaging console. | `BNT-your-vapid-key...` |

### Server-Side Variables (Private)

| Variable | Required | Default | Description | Example |
|---|---|---|---|---|
| `FIREBASE_SERVICE_ACCOUNT_KEY` | For Push | - | Base64-encoded Firebase Service Account private key JSON file. | `eyJ0eXBlIjoic2VydmljZV9hY2NvdW50Ii...` |
| `FIREBASE_PROJECT_ID` | Alternative | - | Individual Firebase project ID (if not using Base64 key). | `your-app-id` |
| `FIREBASE_CLIENT_EMAIL` | Alternative | - | Firebase service account client email. | `firebase-adminsdk@...iam.gserviceaccount.com` |
| `FIREBASE_PRIVATE_KEY` | Alternative | - | Firebase service account private key string. | `-----BEGIN PRIVATE KEY-----\nMIIE...` |

---

## 5. Performance Caching & Edge Storage (Optional)

| Variable | Required | Default | Description | Example |
|---|---|---|---|---|
| `UPSTASH_REDIS_REST_URL` | No | - | Upstash Redis REST endpoint for distributed edge caching. | `https://your-redis.upstash.io` |
| `UPSTASH_REDIS_REST_TOKEN` | No | - | Upstash Redis REST authentication token. | `AX6gAS...` |
| `REDIS_URL` | No | - | Standard Redis URI for self-hosted Redis instances (`redis://...`). | `redis://default:password@localhost:6379` |

---

## 6. Dual-Licensing & White-Label Customization

| Variable | Required | Default | Description | Example |
|---|---|---|---|---|
| `WHITE_LABEL_LICENSE_KEY` | No | - | Commercial license key issued by Syed Systems. When present and valid, the "Made with ❤️ by Syed Systems" footer attribution is removed. | `SSL-WL-1234-5678-90AB` |

---

## 7. Security & Scheduled Automation

| Variable | Required | Default | Description | Example |
|---|---|---|---|---|
| `CRON_SECRET` | No | - | Secret bearer token required to invoke scheduled Next.js cron endpoints (e.g., daily schedule notifications). | Generate with `openssl rand -hex 16` |
