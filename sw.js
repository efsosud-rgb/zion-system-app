/* Service worker do Zion System (GitHub Pages) — fica na raiz do site,
   então controla toda a página e satisfaz o critério de instalabilidade
   do Chrome (manifest + service worker com fetch). */
const CACHE = 'zion-system-v1';
const SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.match(event.request, { ignoreSearch: true }).then((cached) => {
      const rede = fetch(event.request)
        .then((resposta) => {
          if (resposta && resposta.ok && new URL(event.request.url).origin === self.location.origin) {
            const copia = resposta.clone();
            caches.open(CACHE).then((cache) => cache.put(event.request, copia));
          }
          return resposta;
        })
        .catch(() => cached);
      return cached || rede;
    })
  );
});
