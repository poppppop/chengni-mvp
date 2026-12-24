// 網絡優先、離線用快取。改版時加大 CACHE 版本號。
const CACHE = 'chengni-v18';
const ASSETS = [
  './',
  './index.html',
  './css/style.css',
  './js/app.js',
  './js/analytics.js',
  './js/codec.js',
  './js/store.js',
  './js/cards.js',
  './js/fx.js',
  './js/config.js',
  './js/sync.js',
  './js/zh.js',
  './js/qr.js',
  './js/data/characters.js',
  './js/data/stickers.js',
  './js/data/questions.js',
  './js/data/words.js',
  './js/data/wingman.js',
  './js/data/slang.js',
  './manifest.webmanifest',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './img/stickers/eat-full.webp',
  './img/stickers/eat-half.webp',
  './img/stickers/eat-low.webp',
  './img/stickers/eat-empty.webp',
  './img/stickers/space-full.webp',
  './img/stickers/space-half.webp',
  './img/stickers/space-low.webp',
  './img/stickers/space-empty.webp',
  './img/stickers/advice-full.webp',
  './img/stickers/advice-half.webp',
  './img/stickers/advice-low.webp',
  './img/stickers/advice-empty.webp',
  './img/stickers/cheer-full.webp',
  './img/stickers/cheer-half.webp',
  './img/stickers/cheer-low.webp',
  './img/stickers/cheer-empty.webp',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const u = new URL(req.url);
  if (req.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  e.respondWith(
    fetch(req, { cache: 'no-cache' })
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy));
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true }).then((r) => r || caches.match('./index.html'))),
  );
});
