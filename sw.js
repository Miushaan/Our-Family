/* Our Family service worker — push notifications.
   If you already have a sw.js with caching, keep it and just add the two handlers below. */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));

self.addEventListener("push", event => {
  let d = {};
  try { d = event.data ? event.data.json() : {}; } catch (_) { d = { title: "Our Family", body: event.data ? event.data.text() : "" }; }
  event.waitUntil(self.registration.showNotification(d.title || "Our Family", {
    body: d.body || "",
    tag: d.tag || undefined,
    icon: "icons/icon-192.png",
    badge: "icons/favicon-32.png",
    data: { tab: d.tab || "home" },
  }));
});

self.addEventListener("notificationclick", event => {
  event.notification.close();
  const tab = (event.notification.data && event.notification.data.tab) || "home";
  event.waitUntil((async () => {
    const list = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of list) {
      if ("focus" in c) { await c.focus(); c.postMessage({ type: "open-tab", tab }); return; }
    }
    await self.clients.openWindow("./?tab=" + encodeURIComponent(tab));
  })());
});
