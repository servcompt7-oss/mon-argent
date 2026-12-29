// Mon Argent — service worker : l'app fonctionne sans Internet
const CACHE = "monargent-v20";
const FILES = ["./", "./index.html", "./manifest.webmanifest", "./icon-180.png?v=3", "./icon-192.png?v=3", "./icon-512.png?v=3"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))); self.clients.claim(); });
// Réseau d'abord (pour recevoir les mises à jour), mais si le réseau est lent (> 3 s) ou absent, on ouvre la copie locale
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || !e.request.url.startsWith(self.location.origin)) return;
  const fromCache = () => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match("./index.html"));
  const net = fetch(e.request).then(r => { if (r && r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return r; });
  e.respondWith(new Promise(resolve => {
    let done = false; const finish = r => { if (!done && r) { done = true; resolve(r); } };
    const t = setTimeout(() => fromCache().then(r => r ? finish(r) : null), 3000);
    net.then(r => { clearTimeout(t); if (r && r.ok) finish(r); else fromCache().then(c => finish(c || r)); })
       .catch(() => { clearTimeout(t); fromCache().then(c => finish(c || Response.error())); });
  }));
});
