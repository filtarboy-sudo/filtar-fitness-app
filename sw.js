const CACHE_NAME = "filtar-fitness-v3";
const STATIC_ASSETS = [
  "./",
  "./index.html",
  "./manifest.json"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  if (url.hostname.includes("supabase.co")) return;

  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.status === 200 && url.origin === self.location.origin) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req))
  );
});

self.addEventListener("push", (event) => {
  let payload = {
    title: "FILTAR FITNESS",
    body: "لديك إشعار جديد في التطبيق",
    category: "general",
    notificationId: null,
    targetTab: null,
    targetSubtab: null,
    targetClientId: null,
    soundEnabled: true,
    vibrationEnabled: true
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      payload = { ...payload, ...parsed };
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
    tag: payload.notificationId || ("filtar-" + (payload.category || "general")),
    renotify: true,
    silent: payload.soundEnabled === false,
    data: {
      notificationId: payload.notificationId || null,
      targetTab: payload.targetTab || null,
      targetSubtab: payload.targetSubtab || null,
      targetClientId: payload.targetClientId || null
    }
  };

  if (payload.vibrationEnabled !== false) {
    options.vibrate = [180, 90, 180];
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, options)
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const data = event.notification.data || {};
  const targetUrl = new URL("./", self.location.origin + "/filtar-fitness-app/").toString();

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ("focus" in client) {
          client.postMessage({
            type: "FILTAR_NOTIFICATION_CLICK",
            payload: data
          });
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl).then((winClient) => {
          if (winClient && "postMessage" in winClient) {
            setTimeout(() => {
              winClient.postMessage({
                type: "FILTAR_NOTIFICATION_CLICK",
                payload: data
              });
            }, 900);
          }
          return winClient;
        });
      }
    })
  );
});
