// Minimal passthrough Service Worker with Network-First (no-cache) for HTML navigations
self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.mode === 'navigate' || url.pathname.includes('/rpg/')) {
    event.respondWith(
      fetch(event.request, { cache: 'no-cache' }).catch(() => fetch(event.request))
    );
  }
});
