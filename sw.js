// Nomor versi aplikasi. Setiap kali kamu ganti file di GitHub,
// naikkan angka ini (misal pwa-2, pwa-3) supaya HP semua orang tahu ada yang baru.
const VERSI = "pwa-65";
const NAMA_CACHE = "absensi-" + VERSI;

const FILE_APP = [
  "./",
  "./index.html",
  "./warna.css", "./style.css", "./tema.css", "./tema.js",
  "./galat.js",
  "./aturan.js",
  "./data.js",
  "./backup.js",
  "./cuti.js",
  "./kalender.js",
  "./slip.js",
  "./job.js",
  "./kpi.js",
  "./revisi.js",
  "./baru.js",
  "./baru.css",
  "./app.js",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-maskable-512.png",
  "./apple-touch-icon.png"
];

// Pasang: simpan semua file app ke memori HP (ambil yang segar dari internet)
self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(NAMA_CACHE).then((cache) =>
      Promise.all(
        FILE_APP.map((url) =>
          fetch(new Request(url, { cache: "reload" })).then((res) => {
            if (!res.ok) throw new Error("Gagal ambil " + url);
            return cache.put(url, res);
          })
        )
      )
    )
  );
});

// Aktif: buang simpanan versi lama
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((names) => Promise.all(
        names.filter((n) => n.startsWith("absensi-") && n !== NAMA_CACHE)
             .map((n) => caches.delete(n))
      ))
      .then(() => self.clients.claim())
  );
});

// Buka file: pakai simpanan dulu (jalan tanpa internet), kalau tidak ada baru ke internet
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request))
  );
});

// Tombol "Muat ulang" di banner mengirim pesan ini
self.addEventListener("message", (e) => {
  if (e.data === "PAKAI_VERSI_BARU") self.skipWaiting();
});
