const CACHE = "dashboard-v2";
const FILES = ["./", "index.html", "style.css", "script.js", "firebase-config.js", "manifest.json", "apple-touch-icon.png", "icon-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(
    caches.open(CACHE).then(c => Promise.all(FILES.map(f => c.add(f).catch(() => {}))))
  );
  self.skipWaiting();
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  // only handle our own files and the Firebase scripts; leave all other traffic alone
  if (url.origin !== location.origin && url.hostname !== "www.gstatic.com") return;
  e.respondWith(
    fetch(new Request(e.request.url, { cache: "no-store" }))
      .then(res => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match("index.html")))
  );
});
