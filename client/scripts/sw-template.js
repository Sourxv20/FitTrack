// Cache public assets only. API responses, location tiles and user exports stay out.
const name = "fittrack-shell-__BUILD__";
const assets = __ASSETS__;
self.addEventListener("install", (event) =>
  event.waitUntil(
    caches
      .open(name)
      .then((c) => c.addAll(["/", ...assets.filter((path) => !/(RouteMap-|maplibre-gl-worker)/.test(path))]))
  )
);
self.addEventListener("activate", (event) =>
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k.startsWith("fittrack-shell-") && k !== name).map((k) => caches.delete(k))
        )
      )
  )
);
self.addEventListener("fetch", (event) => {
  const req = event.request,
    url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin || url.pathname.startsWith("/api")) return;
  if (req.mode === "navigate") event.respondWith(fetch(req).catch(() => caches.match("/", { ignoreVary: true })));
  else if (assets.includes(url.pathname))
    event.respondWith(
      caches.open(name).then(async (c) => {
        const hit = await c.match(url.pathname, { ignoreVary: true });
        if (hit) return hit;
        const response = await fetch(req);
        if (response.ok) await c.put(url.pathname, response.clone()).catch(() => {});
        return response;
      })
    );
});
