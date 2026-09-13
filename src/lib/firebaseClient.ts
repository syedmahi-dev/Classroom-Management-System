import { initializeApp, getApps } from 'firebase/app'
import { getMessaging, isSupported } from 'firebase/messaging'

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
}

let app: ReturnType<typeof initializeApp> | null = null

function getApp() {
  if (typeof window === 'undefined') return null
  if (!app) {
    app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0]
  }
  return app
}

let messaging: ReturnType<typeof getMessaging> | null = null

export const initMessaging = async () => {
  if (typeof window === 'undefined') return null
  try {
    const firebaseApp = getApp()
    if (!firebaseApp) return null
    const supported = await isSupported().catch(() => null)
    if (supported === false) {
      // Some environments report unsupported here while still allowing token flow.
      // We still attempt getMessaging and let getToken decide final support.
      console.warn('[Firebase] messaging isSupported() returned false; attempting getMessaging anyway')
    }
    messaging = getMessaging(firebaseApp)
    return messaging
  } catch (e) {
    console.error('[Firebase] Messaging init failed:', e)
  }
  return null
}

export { getApp }
