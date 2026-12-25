// Toolique service worker
// - Navigations: network-first, offline fallback to the cached app shell.
// - Same-origin static assets: stale-while-revalidate with a size cap.
// - Old cache versions are deleted on activate.
const CACHE_VERSION = 'v6';
const STATIC_CACHE = `toolique-static-${CACHE_VERSION}`;
const RUNTIME_CACHE = `toolique-runtime-${CACHE_VERSION}`;
const SHELL_URL = '/index.html';
const MAX_RUNTIME_ENTRIES = 150;

const ASSETS_TO_CACHE = [
  '/',
  SHELL_URL,
  '/manifest.json',
  '/favicon.ico',
  '/favicon.svg',
  '/favicon-32x32.png',
  '/favicon-48x48.png',
  '/favicon-512x512.png'
];

// Redirected responses cannot be used to answer navigation requests
// (browsers reject them), so store a fresh, non-redirected copy instead.
async function cleanResponse(response) {
  if (!response || !response.redirected) return response;
  const body = await response.blob();
  return new Response(body, {
    status: response.status,
    statusText: response.statusText,
    headers: response.headers
  });
}

async function putClean(cacheName, request, response) {
  try {
    const cache = await caches.open(cacheName);
    await cache.put(request, await cleanResponse(response));
  } catch {
    // quota exceeded or opaque response: caching is best effort
  }
}

// Keep the runtime cache bounded (oldest entries first).
async function trimCache(cacheName, maxEntries) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  const excess = keys.length - maxEntries;
  for (let i = 0; i < excess; i++) {
    await cache.delete(keys[i]);
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then(async (cache) => {
      await Promise.all(
        ASSETS_TO_CACHE.map(async (url) => {
          try {
            const response = await fetch(url, { cache: 'reload' });
            if (response.ok) await cache.put(url, await cleanResponse(response));
          } catch {
            // one missing asset must not block installation
          }
        })
      );
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== STATIC_CACHE && key !== RUNTIME_CACHE)
          .map((key) => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  const sameOrigin = url.origin === self.location.origin;
  const isFont = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (!sameOrigin && !isFont) return;

  // Network-first for page navigations so a new deploy's index.html (with new
  // chunk hashes) is always preferred; offline falls back to the cached shell.
  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const networkResponse = await fetch(request);
          if (networkResponse.ok && !networkResponse.redirected) {
            event.waitUntil(putClean(RUNTIME_CACHE, request, networkResponse.clone()));
          }
          return networkResponse;
        } catch {
          // Await each lookup: a pending Promise is always truthy, so `a || b`
          // on two match() calls would never try the second one.
          const cachedPage = await caches.match(request);
          if (cachedPage) return cachedPage;
          const shell = await caches.match(SHELL_URL);
          if (shell) return shell;
          return new Response('You are offline.', { status: 503, headers: { 'Content-Type': 'text/plain' } });
        }
      })()
    );
    return;
  }

  // Stale-while-revalidate for static assets
  event.respondWith(
    (async () => {
      const cached = await caches.match(request);
      const networkFetch = fetch(request)
        .then((networkResponse) => {
          const cacheable = networkResponse && networkResponse.status === 200 &&
            (networkResponse.type === 'basic' || networkResponse.type === 'cors');
          if (cacheable) {
            event.waitUntil(
              putClean(RUNTIME_CACHE, request, networkResponse.clone())
                .then(() => trimCache(RUNTIME_CACHE, MAX_RUNTIME_ENTRIES))
            );
          }
          return networkResponse;
        });

      if (cached) {
        networkFetch.catch(() => {/* offline: keep serving the cached copy */});
        return cached;
      }
      return networkFetch;
    })()
  );
});
