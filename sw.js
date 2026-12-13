const CACHE = 'vb-v1';
const FILES = [
  './', 'index.html', 'manifest.webmanifest', 'css/app.css',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png',
  'js/app.js', 'js/constants.js', 'js/model.js', 'js/scoring.js', 'js/stats.js', 'js/exportImport.js',
  'js/charts.js', 'js/store.js', 'js/report.js', 'js/dom.js',
  'js/views/roster.js', 'js/views/matchSetup.js', 'js/views/live.js', 'js/views/actions.js',
  'js/views/analysis.js', 'js/views/season.js', 'js/views/backup.js', 'js/views/shared.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request).catch(() => caches.match('index.html'))));
});
