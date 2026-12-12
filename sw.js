/* Our Family service worker: offline shell + push notifications */
const CACHE = "our-family-v1";
const SHELL = ["./", "./index.html"];

self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).catch(() => {})); self.skipWaiting(); });
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const r = e.request;
  if (r.method !== "GET" || new URL(r.url).origin !== location.origin) return;   // never touch Firebase / Worker calls
  e.respondWith(fetch(r).then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(r, copy)); return res; }).catch(() => caches.match(r).then((m) => m || caches.match("./index.html"))));
});

self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { title: "Our Family", body: e.data ? e.data.text() : "" }; }
  e.waitUntil((async () => {
    await self.registration.showNotification(d.title || "Our Family", {
      body: d.body || "",
      icon: "icons/icon-192.png",
      badge: "icons/favicon-32.png",
      tag: d.tag || undefined,
      data: { tab: d.tab || "home" }
    });
    // App-icon badge: number of notifications still waiting (the app sets the exact unread total when opened)
    try {
      const n = (await self.registration.getNotifications()).length;
      if (self.navigator && self.navigator.setAppBadge) await self.navigator.setAppBadge(Math.max(n, 1));
    } catch (_) {}
  })());
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const tab = (e.notification.data && e.notification.data.tab) || "home";
  e.waitUntil((async () => {
    const list = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of list) { await c.focus(); c.postMessage({ type: "open-tab", tab }); return; }
    await self.clients.openWindow("./?tab=" + encodeURIComponent(tab));
  })());
});
