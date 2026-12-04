// CampusOS prototype service worker (RESPONSIVE §4): versioned app-shell cache only.
// Navigations: network first, cached shell as offline fallback. No user data, tokens or API responses are cached.
const build = new URL(self.location.href).searchParams.get("build") || "unknown";
const safeBuild = /^[A-Za-z0-9._-]{1,100}$/.test(build) ? build : "unknown";
const CACHE = `cos-shell-${safeBuild}`;
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(["/", "/manifest.webmanifest", "/logo-mark.webp", "/icon-192.png", "/icon-512.png"])));
  // No skipWaiting here: the page shows "Versi baru tersedia" and the user decides when to reload.
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("cos-shell-") && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("message", (e) => { if (e.data === "skip-waiting") self.skipWaiting(); });
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  const url = new URL(req.url);
  if (url.pathname === "/api" || url.pathname.startsWith("/api/")) return;
  if (req.mode === "navigate") {
    e.respondWith(fetch(req).catch(() => caches.match("/")));
    return;
  }
  // Static build assets (hashed): cache first, filled at runtime.
  if (/\/_next\/static\//.test(url.pathname)) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (!res.ok || res.headers.get("Cache-Control")?.includes("no-store")) return res;
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(req, copy));
      return res;
    })));
  }
});
