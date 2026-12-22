// 每次更新任何檔案，都要改這個版本號
const VERSION = 'v1.4.0';
const PREFIX = 'network-rescue-';
const CACHE = PREFIX + VERSION;
const FILES = ['./', 'index.html', 'manifest.json', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => e.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  await Promise.all(FILES.map(async file => {
    let res = await fetch(file, { cache: 'reload' });
    if (!res.ok) throw new Error(file + ' ' + res.status);
    // 有些主機會把 index.html 轉址到 /，需重新包裝才能用於頁面導覽
    if (res.redirected) res = new Response(await res.blob(), { headers: res.headers });
    await cache.put(file, res);
  }));
  await self.skipWaiting();
})()));

self.addEventListener('activate', e => e.waitUntil((async () => {
  const keys = await caches.keys();
  await Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k)));
  await self.clients.claim();
})()));

// Cache First
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(req, { ignoreSearch: true });
    return hit || fetch(req);
  })());
});
