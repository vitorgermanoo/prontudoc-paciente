// Prontudoc R10.2 · a TV da recepção abre mesmo sem internet. Vale só para tv.html (portal/tv.js liga). Primeiro tenta a rede; se ela falhar ou demorar, usa a cópia guardada.
"use strict";
const CAIXA = "pd-tv-1", PECAS = ["tv.html", "tv.js", "img/montserrat-latin-wght-normal.woff2", "img/prontudoc-simbolo.svg", "img/app-192.png"];
self.addEventListener("install", (e) => e.waitUntil(caches.open(CAIXA).then((c) => c.addAll(PECAS)).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url); if (e.request.method !== "GET" || u.origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(CAIXA), tem = await c.match(e.request, { ignoreSearch: true });
    const rede = fetch(e.request).then((r) => { if (r.ok) c.put(u.origin + u.pathname, r.clone()); return r; });
    if (!tem) return rede;
    return Promise.race([rede.then((r) => (r.ok ? r : tem)), new Promise((ok) => setTimeout(() => ok(tem), 4000))]).catch(() => tem);
  })());
});
