const CACHE = "vc-v2";
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== CACHE).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
const put = (r, res) => { const c = res.clone(); caches.open(CACHE).then((x) => x.put(r, c)); return res; };
self.addEventListener("fetch", (e) => {
  const r = e.request; const u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin) return; // Supabase calls are never cached
  if (r.mode === "navigate") { e.respondWith(fetch(r).then((res) => put(r, res)).catch(() => caches.match(r).then((m) => m || caches.match("/")))); return; }
  if (/^\/(_next\/static|icons|images)/.test(u.pathname)) e.respondWith(caches.match(r).then((m) => m || fetch(r).then((res) => put(r, res))));
});

self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { body: e.data ? e.data.text() : "" }; }
  e.waitUntil(self.registration.showNotification(d.title || "NEXSET", { body: d.body || "", icon: "/icons/icon-192.png", badge: "/icons/icon-192.png", data: { url: d.url || "/" } }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || "/";
  e.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
    for (const c of list) if ("focus" in c) { c.navigate(url).catch(() => undefined); return c.focus(); }
    return clients.openWindow(url);
  }));
});
