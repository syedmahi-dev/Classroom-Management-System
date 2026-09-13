/* eslint-disable no-undef */
importScripts('https://www.gstatic.com/firebasejs/12.12.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/12.12.0/firebase-messaging-compat.js');

// DEPLOYERS: Replace these placeholder values with your Firebase project config.
// Service workers cannot read process.env at runtime — these are configured here.
// See docs/PUSH_NOTIFICATIONS_SETUP.md for complete step-by-step setup instructions.
const firebaseConfig = {
  apiKey: 'YOUR_FIREBASE_API_KEY',
  authDomain: 'YOUR_PROJECT.firebaseapp.com',
  projectId: 'YOUR_PROJECT_ID',
  storageBucket: 'YOUR_PROJECT.firebasestorage.app',
  messagingSenderId: 'YOUR_SENDER_ID',
  appId: 'YOUR_APP_ID',
};

if (firebaseConfig.apiKey !== 'YOUR_FIREBASE_API_KEY') {
  firebase.initializeApp(firebaseConfig);
  const messaging = firebase.messaging();

  messaging.onBackgroundMessage((payload) => {
    const notificationTitle = payload.notification?.title || 'Classroom Update';
    const notificationOptions = {
      body: payload.notification?.body || 'New announcement published.',
      icon: '/icons/icon-192.png',
      badge: '/icons/icon-72.png',
      data: {
        link: payload.fcmOptions?.link || payload.data?.link || '/',
      },
    };

    self.registration.showNotification(notificationTitle, notificationOptions);
  });
}

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const link = event.notification.data?.link || '/';

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if (client.url === link && 'focus' in client) {
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(link);
      }
    })
  );
});
