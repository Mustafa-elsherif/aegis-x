// Only the public, text-only help sheet is cached. No draft or API data.
const cacheName = "ax-help-20261218";
self.addEventListener("install", event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.add("/help.html")));
});
self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(key => key.startsWith("ax-help-") && key !== cacheName).map(key => caches.delete(key))
  )));
});
self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.mode !== "navigate" || request.method !== "GET" || url.origin !== location.origin ||
    !["/", "/index.html", "/help.html"].includes(url.pathname)) return;
  event.respondWith(fetch(request).catch(() => caches.open(cacheName).then(cache => cache.match("/help.html"))));
});