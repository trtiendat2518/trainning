// Có mạng thì lấy bản mới, mất mạng hoặc mạng quá chậm thì dùng bản đã lưu.
const CACHE = 'trainning-v3';
const FILES = [
  './', 'index.html', 'manifest.webmanifest', 'css/app.css',
  'js/app.js', 'js/lesson-view.js', 'js/figure.js', 'js/rig.js', 'js/lessons.js', 'js/store.js', 'js/motions.js', 'js/moves.js', 'js/program.js', 'js/views.js', 'js/progress.js', 'js/sheet.js', 'js/health.js', 'js/audio.js',
  'js/coach.js', 'js/timeline.js',
  'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('trainning-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const saved = await cache.match(request, { ignoreSearch: true });
    const fresh = fetch(request, { cache: 'no-cache' }).then((res) => {
      if (res.ok) cache.put(request, res.clone());
      return res;
    });
    if (!saved) return fresh;
    fresh.catch(() => {});
    const slow = new Promise((resolve) => setTimeout(resolve, 2500, saved));
    return Promise.race([fresh.catch(() => saved), slow]);
  })());
});
