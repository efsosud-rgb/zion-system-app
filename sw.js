// Zion System — service worker. Cache do shell do app (uso sem internet).
// Versão do cache: mude aqui quando publicar arquivos novos.
const VERSAO = "zion-system-v1";
const ARQUIVOS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./css/estilo.css",
  "./js/app.js",
  "./js/dados.js",
  "./js/dinheiro.js",
  "./js/venda.js",
  "./icon-192.png",
  "./icon-512.png",
];

self.addEventListener("install", (evento) => {
  evento.waitUntil(
    caches.open(VERSAO).then((cache) => cache.addAll(ARQUIVOS)).then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (evento) => {
  evento.waitUntil(
    caches.keys()
      .then((chaves) => Promise.all(chaves.filter((c) => c !== VERSAO).map((c) => caches.delete(c))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (evento) => {
  if (evento.request.method !== "GET") return;
  evento.respondWith(
    caches.match(evento.request, { ignoreSearch: true }).then((resposta) => {
      if (resposta) return resposta;
      return fetch(evento.request).then((rede) => {
        if (rede && rede.ok && new URL(evento.request.url).origin === self.location.origin) {
          const copia = rede.clone();
          caches.open(VERSAO).then((cache) => cache.put(evento.request, copia));
        }
        return rede;
      }).catch(() => caches.match("./index.html"));
    }),
  );
});
