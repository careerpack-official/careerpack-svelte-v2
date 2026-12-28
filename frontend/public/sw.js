// CareerPack service worker — stale-while-revalidate for static GETs,
// network-first for navigations with `/offline` fallback. Versioned
// cache name evicts old assets on each release.
//
// IMPORTANT: bump this string on EVERY release. The activate handler
// purges any cache whose name doesn't match. Keep the suffix in lockstep
// with deploys; "-vN" or a date hash both work.

const CACHE = "careerpack-v26-2026-12-28-flight";
const PRECACHE = [
  "/",
  "/offline",
  "/manifest.webmanifest",
  "/icon.png",
  "/apple-touch-icon.png",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/brand/logo.svg",
  "/brand/logo-mono-dark.svg",
  "/brand/mark.svg",
  "/brand/mark-mono-dark.svg",
];

function canStore(response) {
  return response.ok && response.type === "basic" &&
    !/(?:^|,)\s*(?:private|no-store|no-cache)\b/i.test(response.headers.get("Cache-Control") || "") &&
    !/^text\/x-component\b/i.test(response.headers.get("Content-Type") || "");
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) =>
      Promise.allSettled(PRECACHE.map(async (path) => {
        const response = await fetch(path, { credentials: "omit" });
        if (canStore(response)) await cache.put(path, response);
      }))
    )
  );
  // SWUpdatePrompt coordinates SKIP_WAITING and the guarded reload.
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => /^careerpack-v\d+-/.test(k) && k !== CACHE).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;

  // Only handle same-origin GETs; let everything else fall through to network.
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) {
    return;
  }

  const url = new URL(request.url);

  // The same Flight key can span Next builds. Never use the asset cache
  // for App Router data, including prefetches and header-only requests.
  if (
    url.searchParams.has("_rsc") ||
    request.headers.has("RSC") ||
    request.headers.has("Next-Router-State-Tree") ||
    request.headers.has("Next-Router-Prefetch") ||
    request.headers.has("Next-Router-Segment-Prefetch") ||
    request.headers.has("Authorization") ||
    /\btext\/x-component\b/i.test(request.headers.get("Accept") || "") ||
    request.cache === "no-store" ||
    url.pathname === "/api" ||
    url.pathname.startsWith("/api/") ||
    url.pathname.startsWith("/_next/data/") ||
    url.pathname.startsWith("/_next/image")
  ) {
    return;
  }

  // Keep reads scoped to this release, even while the old cache is retiring.
  const match = (key) => caches.match(key, { cacheName: CACHE });

  // Navigation requests: network-first, falling back to a cached
  // response, then the precached `/offline` page if neither works. This
  // keeps the app installable + usable when offline without serving a
  // stale dashboard to online users.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          // Cache successful navigations so the same URL works offline next time.
          if (canStore(response)) {
            const copy = response.clone();
            event.waitUntil(caches.open(CACHE).then((cache) => cache.put(request, copy)));
          }
          return response;
        })
        .catch(async () => {
          const cached = await match(request);
          if (cached) return cached;

          const offline = await match("/offline");
          return offline || Response.error();
        }),
    );
    return;
  }

  // Static assets: stale-while-revalidate. Serve from cache instantly,
  // refresh in the background. A cache miss plus a failed network request
  // must still resolve to a Response: returning undefined from respondWith()
  // causes "Failed to convert value to 'Response'" in the browser.
  event.respondWith(
    match(request).then((cached) => {
      const networkFetch = fetch(request)
        .then((response) => {
          if (canStore(response)) {
            const copy = response.clone();
            event.waitUntil(caches.open(CACHE).then((cache) => cache.put(request, copy)));
          }
          return response;
        })
        .catch(() => cached || Response.error());

      return cached || networkFetch;
    })
  );
});
