// Service worker: cache-first untuk file inti aplikasi, agar aplikasi tetap bisa
// dibuka walau tanpa koneksi internet. Data transaksi tetap tersimpan lewat
// localStorage / Google Sheets sesuai pengaturan di dalam aplikasi.
const CACHE_NAME = "kas-kanaan-laloa-v1";
const CORE_ASSETS = [
  "./index.html",
  "./manifest.json",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-192.png",
  "./icons/icon-maskable-512.png"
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
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;

  // Untuk file inti aplikasi (HTML/manifest/ikon): cache-first, lalu perbarui di latar belakang.
  if (req.method === "GET" && req.url.startsWith(self.location.origin)) {
    event.respondWith(
      caches.match(req).then((cached) => {
        const fetchPromise = fetch(req)
          .then((networkRes) => {
            if (networkRes && networkRes.status === 200) {
              const clone = networkRes.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
            }
            return networkRes;
          })
          .catch(() => cached);
        return cached || fetchPromise;
      })
    );
    return;
  }

  // Untuk permintaan lain (CDN Tailwind/Google Fonts, sinkron Google Sheets):
  // langsung ke jaringan seperti biasa, tidak perlu di-cache oleh service worker ini.
});
