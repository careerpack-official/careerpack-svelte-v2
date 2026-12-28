// CareerPack service worker — stale-while-revalidate for static GETs,
// network-first for navigations with `/offline` fallback. Versioned
// cache name evicts old assets on each release.
//
// IMPORTANT: bump this string on EVERY release. The activate handler
// purges any cache whose name doesn't match. Keep the suffix in lockstep
// with deploys; "-vN" or a date hash both work.

const CACHE = "careerpack-v26-2026-12-28-offline";
const OFFLINE = "/offline";
const PRECACHE = [
  "/",
  OFFLINE,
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

// The Next /offline route hydrates and needs a route-specific JS chunk. A
// missing chunk can trigger stale-bundle recovery and clear caches mid-outage.
// Keep the fallback self-contained. An empty href retries the original URL.
function offlinePage() {
  return new Response(`<!doctype html>
<html lang="id"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>Offline · CareerPack</title>
<style>
  body { margin: 0; font: 1rem/1.6 system-ui,sans-serif; color: #142f2d; background: #f4faf8; }
  main { min-height: 100vh; min-height: 100svh; display: grid; place-content: center;
    box-sizing: border-box; padding: 1.5rem; max-width: 28rem; margin: auto; }
  b { color: #006658; }
  h1 { margin: 1.25rem 0 0; font-size: clamp(1.7rem,6vw,2.25rem); line-height: 1.2; }
  p { margin: .85rem 0 1.5rem; }
  a { justify-self: start; padding: .75rem 1.5rem; border-radius: .65rem;
    background: #006658; color: white; text-decoration: none; font-weight: 650; }
  a:focus-visible { outline: 3px solid currentColor; outline-offset: -6px; }
</style></head>
<body><main><b>CareerPack</b>
<h1>Tidak ada koneksi internet</h1>
<p>Halaman ini belum tersedia offline. Setelah terhubung, coba buka lagi halaman ini.</p>
<a href="">Coba lagi</a>
</main></body></html>`, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
      "Referrer-Policy": "no-referrer",
    },
  });
}

function canStore(response) {
  return response.ok && response.type === "basic" &&
    !/(?:^|,)\s*(?:private|no-store|no-cache)\b/i.test(response.headers.get("Cache-Control") || "") &&
    !/^text\/x-component\b/i.test(response.headers.get("Content-Type") || "");
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) =>
      Promise.allSettled(PRECACHE.map(async (path) => {
        if (path === OFFLINE) return cache.put(path, offlinePage());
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
          if (url.pathname !== OFFLINE && canStore(response)) {
            const copy = response.clone();
            event.waitUntil(caches.open(CACHE).then((cache) => cache.put(request, copy)));
          }
          return response;
        })
        .catch(async () => {
          const cached = await match(request);
          if (cached) return cached;

          return (await match(OFFLINE)) || offlinePage();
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
          if (url.pathname !== OFFLINE && canStore(response)) {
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
