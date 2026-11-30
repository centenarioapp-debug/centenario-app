// Service worker: guarda a "casca" do app para abrir rápido e funcionar com sinal fraco.
// Dados do Firebase e arquivos do Drive não passam por aqui.
const VERSAO = 'centenario-v14';
const CASCA = [
  './', './index.html', './css/app.css',
  './js/app.js', './js/state.js', './js/config.js', './js/store.js', './js/demo-data.js', './js/util.js',
  './js/media.js', './js/share.js',
  './js/views-main.js', './js/views-media.js', './js/views-time.js', './js/views-admin.js',
  './manifest.webmanifest', './img/escudo.png', './icons/icon-192.png', './icons/apple-touch-icon.png', './og-image.jpg'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSAO).then((c) => c.addAll(CASCA)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== VERSAO).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  // Rede primeiro (sempre a versão nova), cache se estiver sem sinal.
  e.respondWith(
    fetch(e.request)
      .then((r) => {
        const copia = r.clone();
        caches.open(VERSAO).then((c) => c.put(e.request, copia));
        return r;
      })
      .catch(() => caches.match(e.request).then((r) => r || caches.match('./index.html')))
  );
});
