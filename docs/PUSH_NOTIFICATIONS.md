# Push notifications (optional)

With Firebase Cloud Messaging (FCM) set up, students who allow notifications get a phone or desktop alert for new announcements and routine changes, even when the portal isn't open. Without it, notifications still appear in the portal's notification bell.

On iPhone, push works only after the student installs the portal to the home screen (Share → Add to Home Screen) on iOS 16.4 or later.

---

## 1. Create a Firebase project

1. Go to [console.firebase.google.com](https://console.firebase.google.com) → **Add project**. You can select your existing Google Cloud project.
2. **Project settings → General → Your apps → Web (</>)**: register a web app. Firebase shows a config object; keep that page open.

## 2. Add the public web config

In Vercel, add these values from the config object:

| Variable | Config field |
|---|---|
| `NEXT_PUBLIC_FIREBASE_API_KEY` | `apiKey` |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | `authDomain` |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | `projectId` |
| `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` | `storageBucket` |
| `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | `messagingSenderId` |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | `appId` |
| `NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID` | `measurementId` (if shown) |

## 3. Add the web push key

**Project settings → Cloud Messaging → Web Push certificates → Generate key pair**. Copy the key into `NEXT_PUBLIC_FCM_VAPID_KEY`.

## 4. Add the server key

**Project settings → Service accounts → Generate new private key**. This downloads a JSON file. Base64-encode it and store the result as `FIREBASE_SERVICE_ACCOUNT_KEY`:

```bash
# macOS / Linux
base64 -i firebase-key.json | tr -d '\n'
# Windows PowerShell
[Convert]::ToBase64String([IO.File]::ReadAllBytes("firebase-key.json"))
```

Instead of the base64 key, you can set `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL` and `FIREBASE_PRIVATE_KEY` separately.
Keep this key secret. Never commit it.

## 5. Put the config in the service worker

Service workers can't read environment variables, so background notifications need the same web config written directly into [`public/firebase-messaging-sw.js`](../public/firebase-messaging-sw.js):

```js
const firebaseConfig = {
  apiKey: '...',
  authDomain: '...',
  projectId: '...',
  storageBucket: '...',
  messagingSenderId: '...',
  appId: '...',
};
```

Edit the file in your fork on GitHub (pencil icon → commit). These values are public web config, not secrets.

## 6. Redeploy and test

Redeploy on Vercel. Sign in, open **Notifications**, and allow notifications when the browser asks. Post a test announcement from **Admin → Announcements**; you should get a push alert.
