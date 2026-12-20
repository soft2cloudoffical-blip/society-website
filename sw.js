/* Propzoria service worker: pages network-first, assets stale-while-revalidate, API never cached */
const V = "pz-v4", CORE = ["/", "/index.html", "/style.css", "/app.js", "/portal.js", "/herofx.js", "/img/brand/propzoria-logo.svg", "/img/brand/propzoria-icon.svg", "/img/brand/icon-192.png", "/offline.html"];
self.addEventListener("install", e => { e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin || u.pathname.startsWith("/api/")) return;
  if (r.mode === "navigate" || r.destination === "document") {
    e.respondWith(fetch(r).then(res => { const c = res.clone(); caches.open(V).then(x => x.put(r, c)); return res; })
      .catch(() => caches.match(r).then(m => m || caches.match("/offline.html")))); return;
  }
  e.respondWith(caches.match(r).then(m => { const net = fetch(r).then(res => { if (res.ok) { const c = res.clone(); caches.open(V).then(x => x.put(r, c)); } return res; }).catch(() => m); return m || net; }));
});

/* new-lead alerts */
self.addEventListener("push", e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) { d = {body: e.data && e.data.text()}; }
  e.waitUntil(self.registration.showNotification(d.title || "Propzoria", {body: d.body || "", icon: "/img/brand/icon-192.png", badge: "/img/brand/icon-192.png", data: {url: d.url || "/dashboard.html#leads"}, tag: "gz-lead", renotify: true}));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || "/dashboard.html#leads", self.location.origin);
  if (url.origin !== self.location.origin) return;
  e.waitUntil(self.clients.matchAll({type: "window", includeUncontrolled: true}).then(list => {
    const w = list.find(c => c.url.startsWith(self.location.origin)); return w ? w.navigate(url.href).then(c => (c || w).focus()) : self.clients.openWindow(url.href);
  }));
});
