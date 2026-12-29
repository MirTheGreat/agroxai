/* AgroXAI offline cache.
 * - App shell & static assets: cache-first.
 * - HTML pages and JSON data: network-first (so a retrained model or an updated page
 *   reaches the farmer without bumping the cache name), falling back to cache offline. */
const CACHE_NAME = 'agroxai-v5.0.0';
const ASSETS = [
  './',
  'index.html',
  'engine.html',
  'cities.html',
  'research.html',
  'code.html',
  'crops.html',
  'data.html',
  'css/styles.css',
  'js/i18n.js',
  'js/content.js',
  'js/parsers.js',
  'js/engine.js',
  'js/cf-worker.js',
  'js/notebook.js',
  'js/zip.js',
  'js/bundle-data.js',
  'js/shell.js',
  'js/notebook-view.js',
  'js/app.js',
  'vendor/chart.umd.min.js',
  'vendor/hljs.min.js',
  'vendor/python-hljs.min.js',
  'vendor/pdfjs/pdf.min.js',
  'vendor/pdfjs/pdf.worker.min.js',
  'assets/fonts/Vazirmatn-Regular.woff2',
  'assets/fonts/Vazirmatn-SemiBold.woff2',
  'assets/fonts/Vazirmatn-ExtraBold.woff2',
  'assets/icon.svg',
  'assets/icons/icon-192.png',
  'assets/icons/icon-512.png',
  'manifest.webmanifest',
  'data/models.json',
  'data/meta.json',
  'data/paper.json',
  'data/Crop_recommendation.csv',
  'data/AgroXAI_Article.md',
  'data/AgroXAI_FullText.md',
  'data/AgroXAI_Notebook.ipynb'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => Promise.allSettled(ASSETS.map((url) => cache.add(url))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function networkFirst(request) {
  return fetch(request).then((response) => {
    if (response && response.ok) {
      const copy = response.clone();
      caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
    }
    return response;
  }).catch(() => caches.match(request, { ignoreSearch: true }).then((cached) => cached || caches.match('index.html')));
}

function cacheFirst(request) {
  return caches.match(request, { ignoreSearch: true }).then((cached) => {
    if (cached) return cached;
    return fetch(request).then((response) => {
      if (response && response.ok) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
      }
      return response;
    });
  });
}

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  const isPage = event.request.mode === 'navigate' || url.pathname.endsWith('.html') || url.pathname.endsWith('/');
  const isData = url.pathname.includes('/data/') && url.pathname.endsWith('.json');
  if (isPage || isData) {
    event.respondWith(networkFirst(event.request));
  } else {
    event.respondWith(cacheFirst(event.request));
  }
});
