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

// Module worker URLs carry Turbopack bootstrap config in the URL fragment.
// A cached Response keeps the precached URL and would drop that fragment when
// the worker reads location.href. Rebuilding the Response leaves response.url
// empty so the browser uses the requested URL (fragment included).
async function withoutCachedUrl(response) {
  const body = await response.blob();
  return new Response(body, {
    status: response.status,
    statusText: response.statusText,
    headers: response.headers,
  });
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname === "/sw.js" || url.pathname === "/precache-manifest.js") return;

  const isWorkerScript =
    request.destination === "worker" || url.pathname.includes("/turbopack-worker-");

  event.respondWith(
    (async () => {
      const cache = await caches.open(cacheName);
      const cached = await matchPrecached(cache, request);
      if (cached) {
        return isWorkerScript ? withoutCachedUrl(cached) : cached;
      }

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
