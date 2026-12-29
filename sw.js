// FILTAR FITNESS APP — Service Worker (Web Push + Deep Links)
self.addEventListener("install", (event) => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("push", (event) => {
  let payload = {
    title: "FILTAR FITNESS",
    body: "لديك إشعار جديد",
    target_view: "",
    target_id: "",
    category: "general",
    tag: "filtar-notif",
    vibrate: true
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      payload = Object.assign({}, payload, parsed || {});
    } catch (e) {
      payload.body = event.data.text() || payload.body;
    }
  }

  const options = {
    body: payload.body,
    icon: "https://raw.githubusercontent.com/filtarboy-sudo/filtar-fitness/main/logo.png.png",
    badge: "https://raw.githubusercontent.com/filtarboy-sudo/filtar-fitness/main/logo.png.png",
    dir: "rtl",
    lang: "ar",
    tag: payload.dedupe_key || payload.tag || ("filtar-" + Date.now()),
    renotify: false,
    vibrate: payload.vibrate === false ? [] : [140, 80, 140],
    data: {
      target_view: payload.target_view || "",
      target_id: payload.target_id || "",
      url: payload.url || "./"
    }
  };

  event.waitUntil(self.registration.showNotification(payload.title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const data = event.notification.data || {};
  const targetView = data.target_view || "";
  const targetId = data.target_id || "";

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ("focus" in client) {
          client.focus();
          client.postMessage({
            type: "FILTAR_NOTIF_CLICK",
            target_view: targetView,
            target_id: targetId
          });
          return;
        }
      }
      if (self.clients.openWindow) {
        const hash = targetView ? ("#notif=" + encodeURIComponent(targetView) + (targetId ? ":" + encodeURIComponent(targetId) : "")) : "";
        return self.clients.openWindow("./" + hash);
      }
    })
  );
});
