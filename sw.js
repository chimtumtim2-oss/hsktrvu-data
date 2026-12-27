// Minimal passthrough Service Worker for PWA installability without stale caching
self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', () => {
  // Passthrough to network without caching stale assets
});
