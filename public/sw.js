/* global self, caches, fetch, Response */
importScripts("/precache-manifest.js");

const { cacheName, urls } = self.__SCHEDULER_PRECACHE__;
const CACHE_PREFIX = "scheduler-precache-";
const scope = self.registration.scope;

function cacheUrl(path) {
  return new URL(path, scope).href;
}

function precachedUrls() {
  return urls.map(cacheUrl);
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(cacheName);
      // Cache the complete static export so any route can cold-start offline.
      await cache.addAll(precachedUrls());
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith(CACHE_PREFIX) && key !== cacheName)
          .map((key) => caches.delete(key)),
      );
      await self.clients.claim();
    })(),
  );
});

async function matchPrecached(cache, request) {
  const direct = await cache.match(request, { ignoreSearch: true });
  if (direct) return direct;

  if (request.mode === "navigate") {
    const { pathname } = new URL(request.url);
    const candidates = [];
    if (pathname.endsWith("/")) {
      candidates.push(`${pathname}index.html`);
    } else {
      candidates.push(`${pathname}.html`, `${pathname}/index.html`);
    }
    for (const candidate of candidates) {
      const match = await cache.match(cacheUrl(candidate));
      if (match) return match;
    }
  }

  return undefined;
}

// Serving the cached Response directly is unsafe on hosts like Cloudflare:
// - `/route.html` may redirect to `/route`, leaving response.redirected=true,
//   which the browser rejects with ERR_FAILED for navigation requests.
// - The fetch was compressed, so the cached Response keeps Content-Encoding
//   while Cache API stored the already-decoded body.
// Rebuilding the Response clears response.url/redirected (so module worker
// URL fragments also survive) and strips encoding/length headers.
function fromCache(response) {
  const headers = new Headers(response.headers);
  headers.delete("content-encoding");
  headers.delete("content-length");
  headers.delete("transfer-encoding");
  headers.delete("connection");
  headers.delete("keep-alive");
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname === "/sw.js" || url.pathname === "/precache-manifest.js") return;

  event.respondWith(
    (async () => {
      const cache = await caches.open(cacheName);
      const cached = await matchPrecached(cache, request);
      if (cached) return fromCache(cached);

      try {
        return await fetch(request);
      } catch {
        if (request.mode === "navigate") {
          const fallback = await cache.match(cacheUrl("/index.html"));
          if (fallback) return fallback;
        }
        return new Response("Offline", {
          status: 503,
          statusText: "Offline",
          headers: { "Content-Type": "text/plain; charset=utf-8" },
        });
      }
    })(),
  );
});
