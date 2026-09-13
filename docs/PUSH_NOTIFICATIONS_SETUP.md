# Push Notifications Setup Guide (Firebase Cloud Messaging)

This guide explains how to set up and configure **Push Notifications** so that when an administrator or Class Representative (CR) publishes an urgent announcement or updates the routine, all students receive instant push notifications directly on their mobile phones and desktop devices.

---

## 1. How Push Notifications Work

```
┌────────────────────────┐      POST Announcement     ┌────────────────────────┐
│      Admin / CR        │ ─────────────────────────> │   Next.js API Server   │
│ (/admin/announcements) │                            │   (Firebase Admin SDK) │
└────────────────────────┘                            └───────────┬────────────┘
                                                                  │
                                                                  │ Batch Push (HTTP v1)
                                                                  ▼
┌────────────────────────┐      Display Alert         ┌────────────────────────┐
│  Student Mobile Phone  │ <───────────────────────── │  Firebase Cloud        │
│   (Service Worker)     │                            │  Messaging (FCM)       │
└────────────────────────┘                            └────────────────────────┘
```

1. **Student Opt-In**: When a student opens the portal on their phone (or desktop), an opt-in banner appears asking to enable notifications.
2. **Token Registration**: The browser registers with FCM via the service worker and transmits an encrypted device token to `/api/v1/push/register`, associating it with the student in the database (`push_tokens` table).
3. **Instant Broadcast**: When an administrator publishes an announcement or routine override, the backend invokes `broadcastPushNotification()` from `src/lib/fcm.ts`.
4. **Device Delivery**: Firebase sends the alert to all registered student tokens. The service worker (`public/firebase-messaging-sw.js`) catches the event and displays the notification on the device lock screen or banner—even when the browser is closed.

---

## 2. Setting Up Firebase Console

### Step 2.1: Create Firebase Project
1. Go to the [Firebase Console](https://console.firebase.google.com).
2. Click **Add project**.
3. Name your project (e.g. `Classroom-Portal-Push`).
4. Disable Google Analytics (optional, to simplify setup) and click **Create project**.

### Step 2.2: Register a Web Application
1. On the Project Overview page, click the **Web icon** (`</>`) to add a web application.
2. Enter an App nickname (e.g. `Classroom Web App`).
3. Leave "Also set up Firebase Hosting" unchecked. Click **Register app**.
4. Firebase will display your `firebaseConfig` object containing:
   - `apiKey`
   - `authDomain`
   - `projectId`
   - `storageBucket`
   - `messagingSenderId`
   - `appId`
5. Copy these values.

### Step 2.3: Generate Web Push Certificate (VAPID Key)
1. In Firebase Console, go to **Project Settings** (gear icon next to Project Overview) -> **Cloud Messaging** tab.
2. Scroll down to the **Web configuration** section.
3. Under **Web Push certificates**, click **Generate key pair**.
4. Copy the generated key string. This is your `NEXT_PUBLIC_FCM_VAPID_KEY`.

### Step 2.4: Generate Firebase Admin Private Key
1. In **Project Settings**, switch to the **Service accounts** tab.
2. Ensure **Node.js** is selected.
3. Click **Generate new private key**, then confirm by clicking **Generate key**.
4. A JSON file will download to your computer.
5. Open this JSON file in a text editor. You have two options for configuring this:

#### Option A: Base64 Encoded Single String (Recommended for Vercel)
Convert the entire JSON file into a single base64 string using your terminal:
```bash
# On Linux / macOS / Git Bash:
base64 -w 0 path/to/service-account.json

# On Windows PowerShell:
[Convert]::ToBase64String([IO.File]::ReadAllBytes("path\to\service-account.json"))
```
Copy the resulting string. This will be your `FIREBASE_SERVICE_ACCOUNT_KEY`.

#### Option B: Environment Variables Breakdown
Alternatively, extract the individual fields from the JSON file:
- `projectId` -> `FIREBASE_PROJECT_ID`
- `client_email` -> `FIREBASE_CLIENT_EMAIL`
- `private_key` -> `FIREBASE_PRIVATE_KEY`

---

## 3. Configuring Your Application

### Step 3.1: Update Service Worker Configuration
Service workers execute in an isolated browser context and cannot access `process.env` at runtime. Open `public/firebase-messaging-sw.js` and insert your Firebase web config values:

```javascript
// public/firebase-messaging-sw.js
const firebaseConfig = {
  apiKey: "AIzaSy...",
  authDomain: "your-project.firebaseapp.com",
  projectId: "your-project-id",
  storageBucket: "your-project.appspot.com",
  messagingSenderId: "123456789012",
  appId: "1:123456789012:web:abcdef...",
};
```

### Step 3.2: Set Environment Variables
Add the following keys to your `.env` file (locally) and in your **Vercel Project Settings -> Environment Variables**:

```env
# Client-side configuration
NEXT_PUBLIC_FIREBASE_API_KEY="AIzaSy..."
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN="your-project.firebaseapp.com"
NEXT_PUBLIC_FIREBASE_PROJECT_ID="your-project-id"
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET="your-project.appspot.com"
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID="123456789012"
NEXT_PUBLIC_FIREBASE_APP_ID="1:123456789012:web:abcdef..."
NEXT_PUBLIC_FCM_VAPID_KEY="BNT-your-generated-vapid-key..."

# Server-side configuration (Base64 string from Step 2.4)
FIREBASE_SERVICE_ACCOUNT_KEY="eyJ0eXBlIjoic2VydmljZV9hY2NvdW50Ii..."
```

---

## 4. Student Experience & Mobile Installation

### On Android Devices
1. Students open the portal URL in Google Chrome.
2. Chrome prompts them to install the Progressive Web App (or they tap **Install app** from the browser menu).
3. The in-app banner prompts: *"Turn on push notifications to receive updates on your device"*.
4. Student taps **Enable**. Device token is saved.
5. Whenever an announcement is posted, Android displays a native notification that links directly into the announcement when clicked.

### On Apple iOS (iPhone & iPad)
> Note: iOS requires iOS 16.4 or later for web push notifications.
1. Students open the portal URL in Safari.
2. Students tap the **Share** button and select **Add to Home Screen**.
3. Students launch the portal from their home screen icon (standalone PWA mode).
4. Tap **Enable Notifications** when prompted.
5. Notifications will appear on the iOS lock screen and Notification Center.

---

## 5. Testing Push Notifications

1. Log in with an administrator account on your desktop.
2. Open the portal on your phone, sign in with a student account, and tap **Enable Notifications**.
3. In the admin portal, go to **/admin/announcements**.
4. Create a test announcement with type **Urgent** or **General**.
5. Click **Publish**.
6. Check your phone—a native push alert will appear within 2 seconds.
