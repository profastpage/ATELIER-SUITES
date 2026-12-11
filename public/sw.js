/* ═══════════════════════════════════════════════════════════
   Atelier Suites — Service Worker (PRODUCCIÓN)
   · Precache del shell + estrategias de caché por recurso
   · Modo offline para consultar reservas ya confirmadas
   · Web Push REAL (Web Push API / VAPID): push, notificationclick,
     pushsubscriptionchange (resuscripción automática)
   ═══════════════════════════════════════════════════════════ */

const VERSION = "v1.4.0"; // v1.4.0: notificaciones push persistentes (requireInteraction)
const STATIC_CACHE = `atelier-static-${VERSION}`;
const RUNTIME_CACHE = `atelier-runtime-${VERSION}`;
const OFFLINE_URL = "/offline";

const PRECACHE_URLS = [
  "/",
  "/offline",
  "/manifest.webmanifest",
  "/icons/icon.svg",
];

/* ── Instalación: precache del shell ─────────────────────── */
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      // Un recurso caído no debe impedir que el SW se instale
      .then((cache) =>
        Promise.allSettled(PRECACHE_URLS.map((url) => cache.add(url))),
      )
      .then(() => self.skipWaiting()),
  );
});

/* ── Activación: limpieza de versiones anteriores ────────── */
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k !== STATIC_CACHE && k !== RUNTIME_CACHE)
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

/* ── Estrategias de caché ────────────────────────────────── */
self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  // Nunca cacheamos la API: los datos de disponibilidad/reservas son vivos
  if (url.pathname.startsWith("/api/")) return;

  // Navegación: network-first → caché runtime → /offline
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(RUNTIME_CACHE).then((cache) => cache.put(request, copy));
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          return cached || caches.match(OFFLINE_URL);
        }),
    );
    return;
  }

  // Assets estáticos e imágenes: cache-first
  if (
    /\.(js|css|woff2?|svg|png|jpe?g|webp|avif|ico)$/.test(url.pathname) ||
    url.pathname.startsWith("/_next/static/")
  ) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((response) => {
            if (response.ok) {
              const copy = response.clone();
              caches.open(STATIC_CACHE).then((cache) => cache.put(request, copy));
            }
            return response;
          }),
      ),
    );
  }
});

/* ── WEB PUSH: recepción de notificaciones reales ────────── */
self.addEventListener("push", (event) => {
  let data = {
    title: "Atelier Suites",
    body: "",
    url: "/",
    tag: undefined,
    requireInteraction: true, // persistente por defecto: no se auto-oculta a los ~30 s
  };
  try {
    if (event.data) data = { ...data, ...event.data.json() };
  } catch {
    if (event.data) data.body = event.data.text();
  }

  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: "/icons/icon.svg",
      badge: "/icons/icon.svg",
      tag: data.tag,
      data: { url: data.url || "/" },
      vibrate: [80, 40, 80],
      requireInteraction: data.requireInteraction !== false, // persistente salvo que el payload pida lo contrario
      actions: [{ action: "open", title: "Ver" }],
    }),
  );
});

/* ── Clic en la notificación: abrir/enfocar la app ───────── */
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = event.notification.data?.url || "/";

  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((windowClients) => {
        // Si la app ya está abierta, enfocamos y navegamos
        for (const client of windowClients) {
          if ("focus" in client) {
            client.navigate(target);
            return client.focus();
          }
        }
        return self.clients.openWindow(target);
      }),
  );
});

/* ── Resuscripción automática (chrome expira suscripciones) ── */
self.addEventListener("pushsubscriptionchange", (event) => {
  event.waitUntil(
    self.clients
      .matchAll({ includeUncontrolled: true })
      .then((clients) => {
        clients.forEach((client) =>
          client.postMessage({
            type: "RESUBSCRIBE",
            oldEndpoint: event.oldSubscription?.endpoint ?? null,
          }),
        );
      }),
  );
});

/* ── Background sync: refrescar reservas al volver la red ── */
self.addEventListener("sync", (event) => {
  if (event.tag === "sync-reservations") {
    event.waitUntil(
      self.clients.matchAll({ includeUncontrolled: true }).then((clients) => {
        clients.forEach((c) => c.postMessage({ type: "SYNC_RESERVATIONS" }));
      }),
    );
  }
});
