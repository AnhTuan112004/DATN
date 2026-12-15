const SHELL_CACHE = 'peopleinsight-shell-v3-pulse';
const STATIC_CACHE = 'peopleinsight-static-v3-pulse';
const APP_SHELL = ['/', '/login', '/manifest.json', '/icons/peopleinsight-app.svg', '/icons/peopleinsight-192.png', '/icons/peopleinsight-512.png', '/icons/peopleinsight-maskable-512.png'];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(SHELL_CACHE);
    await cache.addAll(APP_SHELL);
    const shell = await fetch('/');
    const html = await shell.text();
    const entryAssets = [...html.matchAll(/(?:src|href)="([^\"]*\/assets\/[^\"]+)"/g)].map((match) => match[1]);
    if (entryAssets.length) await cache.addAll(entryAssets);
  })());
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key.startsWith('peopleinsight-') && ![SHELL_CACHE, STATIC_CACHE].includes(key)).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/uploads/') || url.pathname.startsWith('/socket.io/') || url.pathname.startsWith('/models/')) return;

  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(async () => (await caches.match('/')) || Response.error()));
    return;
  }

  const isStaticAsset = url.pathname.startsWith('/assets/') || url.pathname.startsWith('/images/') || url.pathname.startsWith('/icons/') || url.pathname === '/manifest.json';
  if (!isStaticAsset) return;
  event.respondWith((async () => {
    const cached = await caches.match(url.href, { ignoreVary: true });
    if (cached) return cached;
    const response = await fetch(request);
    if (response.ok && response.type === 'basic') {
      const cache = await caches.open(STATIC_CACHE);
      await cache.put(request, response.clone());
    }
    return response;
  })());
});

self.addEventListener('push', event => {
  event.waitUntil(self.registration.showNotification('PeopleInsight AI', {
    body: event.data?.text()==='test' ? 'Thông báo thử đã đến thiết bị này.' : 'Bạn có thông báo mới. Mở ứng dụng để xem.', icon: '/icons/peopleinsight-192.png', tag: 'pi-news'
  }));
});
self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow('/'));
});
