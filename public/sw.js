'use strict';
const CACHE = 'lab-geometrico-pwa-v5';
const ASSETS = ["/","/index.html","/app.js","/aprendizaje.js","/datos.js","/motor.js","/viajes.js","/construccion.js","/vista.js","/estacion.css","/marca.svg","/Outfit-Regular.ttf","/JetBrainsMono-Regular.ttf","/manifest.webmanifest","/pwa.js","/icon-180.png","/icon-192.png","/icon-512.png","/icon-maskable.png"];
const PATHS = new Set(ASSETS);
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS.map(path => new Request(path, {cache:'reload'})))));
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith('lab-geometrico-pwa-') && key !== CACHE) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || !PATHS.has(url.pathname)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const response = await fetch(url.href, {cache: 'no-cache', credentials: 'same-origin'});   // siempre revisa si hay una versión nueva
      if (response.ok && response.type === 'basic') {
        try { await cache.put(url.pathname, response.clone()); } catch (_) {}
      }
      return response;
    } catch (error) {
      const saved = await cache.match(url.pathname);
      if (saved) return saved;
      if (request.mode === 'navigate') {
        const fallback = await cache.match('/index.html');
        if (fallback) return fallback;
      }
      return new Response('Recurso no disponible sin conexión.', {status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
    }
  })());
});
