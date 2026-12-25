// Offline support for Next Chess Move.
// Pages: the network first, so an upload is seen at once; the saved copy only when there is no connection.
// Everything else the page uses (engine, scripts, fonts, icons): the saved copy first, refreshed in the background.
// Ads and analytics are never saved.
const CACHE = "ncm-v1";
const CORE = ["./", "index.html", "config.js", "manifest.webmanifest", "icon.svg", "icon-192.png", "icon-512.png", "privacy.html"];
const NEVER = /googlesyndication|doubleclick|googleadservices|google-analytics|googletagmanager|cloudflareinsights|adtrafficquality/;

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    // the previous engine (Stockfish 17.1) is no longer used
    .then(() => caches.open(CACHE)).then(async (c) => { for (const k of await c.keys()) if (k.url.includes("/stockfish-17")) await c.delete(k); })
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || NEVER.test(req.url) || !/^https?:/.test(req.url)) return;
  const url = new URL(req.url);
  const isPage = req.mode === "navigate" || (url.origin === location.origin && /\/(index\.html)?$/.test(url.pathname));
  const isConfig = url.origin === location.origin && url.pathname.endsWith("/config.js");
  if (isPage || isConfig) {
    e.respondWith(fetch(req)
      .then((res) => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(isPage ? "index.html" : req, copy)); } return res; })
      .catch(() => caches.match(isPage ? "index.html" : req).then((hit) => hit || caches.match("./"))));
    return;
  }
  e.respondWith(caches.match(req).then((hit) => {
    const fresh = fetch(req).then((res) => {
      if (res.ok || res.type === "opaque") {
        const copy = res.clone();
        caches.open(CACHE).then(async (c) => {
          // Keep only the newest photo reader: each upload gives it a new address
          if (url.pathname.endsWith("/photo-model.js")) for (const k of await c.keys()) if (k.url !== req.url && new URL(k.url).pathname === url.pathname) await c.delete(k);
          await c.put(req, copy);
        });
      }
      return res;
    });
    if (hit) { fresh.catch(() => {}); return hit; }
    return fresh;
  }));
});
