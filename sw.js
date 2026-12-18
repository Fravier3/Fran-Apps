'use strict';
const CACHE = 'fran-apps-v7';
const SHELL = ['./', './index.html', './style.css?v=7', './app.js?v=7',  './manifest.webmanifest', './icons/hub-v4-180.png', './icons/hub-v4-192.png', './icons/hub-v4-512.png', './icons/apps/RadioFran.png', './icons/apps/coquidoku.png', './icons/apps/Peseteando.png', './icons/apps/FechasD-F.png', './icons/apps/efectos-sonido.png', './icons/apps/convertidor-cop-usd.png', './icons/apps/pdf-signer-pro.png', './icons/apps/Finanzas.png', './icons/apps/Editor-HTML.png', './icons/apps/Fran-TV-PR.png', './icons/apps/JuegoPao.png', './icons/apps/countdown.webp', './icons/apps/puerto-rico.webp', './icons/apps/miami.webp', './icons/apps/qa-tester.webp', './icons/apps/mascota.png', './icons/apps/Cancionero.png', './icons/apps/BancoMovil.png', './icons/apps/3DPrint.png', './icons/apps/Huellas-de-Jesus.png', './icons/apps/PfknR.png', './icons/apps/Espotifay.png', './icons/apps/MiMusica.png', './icons/apps/Escanercillo.png', './icons/apps/Diseno3D.png', './icons/apps/navajaSuiza.png', './icons/apps/MiCredito.png', './icons/apps/AlertCenter.png'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('fran-apps-') && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  const scope = new URL(self.registration.scope);
  // Never cache or intercept the user's other applications on this origin.
  if (event.request.method !== 'GET' || url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;
  if (url.pathname.startsWith(scope.pathname + 'icons/apps/')) {
    event.respondWith(caches.open(CACHE).then(async cache => (await cache.match(event.request)) || fetch(event.request)));
    return;
  }
  event.respondWith(fetch(event.request).then(response => {
    if (response.ok && SHELL.some(path => new URL(path, scope).pathname === url.pathname)) {
      const copy = response.clone();
      event.waitUntil(caches.open(CACHE).then(cache => cache.put(event.request, copy)));
    }
    return response;
  }).catch(async () => {
    const cached = await caches.match(event.request);
    if (cached) return cached;
    if (event.request.mode === 'navigate') return caches.match('./index.html');
    return Response.error();
  }));
});

