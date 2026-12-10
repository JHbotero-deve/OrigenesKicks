const CACHE_NAME = "origenes-kicks-v3";
const CORE_ASSETS = [
  "/",
    "/products",
  "/manifest.json",
  "/placeholder-shoe.svg"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key.startsWith("origenes-kicks-") && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);

  if (request.method !== "GET") return;
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/auth/") || url.pathname.startsWith("/dashboard") || url.pathname === "/login" || url.searchParams.has("_rsc")) return;

  const isPublicPage =
    url.pathname === "/" ||
    url.pathname === "/login" ||
    url.pathname === "/products" ||
    url.pathname.startsWith("/products/");

  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        });
      })
    );
    return;
  }

  event.respondWith(
    fetch(request)
      .then((response) => {
        const canCache =
          response.ok &&
          response.headers.get("Cache-Control")?.includes("no-store") !== true &&
          ((request.mode === "navigate" && isPublicPage) ||
            url.pathname.startsWith("/products"));

        if (canCache) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return response;
      })
      .catch(async () => {
        const cached = await caches.match(request);
        if (cached) return cached;

        if (request.mode === "navigate") {
          const fallback = (await caches.match("/products")) || (await caches.match("/"));
          if (fallback) return fallback;
        }

        return new Response(
          JSON.stringify({ offline: true, error: "Sin conexion a internet." }),
          {
            status: 503,
            headers: { "Content-Type": "application/json" }
          }
        );
      })
  );
});