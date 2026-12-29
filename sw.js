const CACHE = 'chromasense-5';
const FILES = [
  './', 'index.html', 'manifest.webmanifest',
  'assets/fonts/gsr-bold.woff2', 'assets/fonts/gsr-medium.woff2', 'assets/fonts/gsr-regular.woff2',
  'assets/icons/favicon.svg',
  'css/base.css', 'css/controls.css', 'css/home.css', 'css/layout.css', 'css/motion.css', 'css/plate.css', 'css/results.css', 'css/tokens.css',
  'js/app.bundle.js',
];
self.addEventListener('install', (event) => event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES))));
self.addEventListener('activate', (event) => event.waitUntil(
  caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))),
));
// Network first, so updates show up; the cache covers offline use.
self.addEventListener('fetch', (event) => event.respondWith(fetch(event.request).catch(() => caches.match(event.request))));
