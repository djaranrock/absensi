// Tampilkan galat (error) di layar app, supaya masalah kelihatan dan bisa dikirim ke pembuat app.
(function () {
  var log = [];
  window._galatLog = log;

  function ambilBar() {
    var b = document.getElementById("galatBar");
    if (b) return b;
    b = document.createElement("div");
    b.id = "galatBar";
    b.style.cssText = "position:fixed;left:8px;right:8px;bottom:84px;z-index:99998;background:#7f1d1d;" +
      "color:#fff;border:1px solid #fca5a5;border-radius:12px;padding:10px 12px;" +
      "font:600 13px -apple-system,BlinkMacSystemFont,Roboto,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.5)";
    (document.body || document.documentElement).appendChild(b);
    return b;
  }

  function gambar() {
    var b = ambilBar();
    while (b.firstChild) b.removeChild(b.firstChild);
    var terakhir = log[log.length - 1];
    var t = document.createElement("div");
    t.textContent = terakhir.pesan;
    b.appendChild(t);
    if (terakhir.detail) {
      var d = document.createElement("div");
      d.style.cssText = "font-weight:400;font-size:11.5px;opacity:.85;margin-top:4px;word-break:break-all";
      d.textContent = terakhir.detail;
      b.appendChild(d);
    }
    var baris = document.createElement("div");
    baris.style.cssText = "display:flex;gap:8px;margin-top:8px";
    var salin = document.createElement("button");
    salin.textContent = "Salin";
    salin.style.cssText = "background:#fecaca;color:#7f1d1d;border:0;border-radius:8px;padding:6px 12px;font-weight:700";
    salin.onclick = function () {
      var teks = JSON.stringify(log, null, 1);
      try {
        navigator.clipboard.writeText(teks);
      } catch (e) {
        var ta = document.createElement("textarea");
        ta.value = teks; document.body.appendChild(ta); ta.select();
        try { document.execCommand("copy"); } catch (e2) {}
        document.body.removeChild(ta);
      }
      salin.textContent = "Tersalin ✓";
    };
    var tutup = document.createElement("button");
    tutup.textContent = "Tutup";
    tutup.style.cssText = "background:transparent;color:#fff;border:1px solid #fca5a5;border-radius:8px;padding:6px 12px;font-weight:700";
    tutup.onclick = function () { if (b.parentNode) b.parentNode.removeChild(b); };
    baris.appendChild(salin); baris.appendChild(tutup);
    b.appendChild(baris);
  }

  window.tampilkanGalat = function (pesan, detail) {
    try {
      log.push({ waktu: new Date().toISOString(), pesan: String(pesan), detail: detail ? String(detail) : "" });
      if (log.length > 20) log.shift();
      gambar();
    } catch (e) { /* jangan sampai penampil galat ikut error */ }
  };

  window.addEventListener("error", function (e) {
    if (e && e.message && /ResizeObserver loop/.test(e.message)) return;
    window.tampilkanGalat("Terjadi galat: " + (e && e.message ? e.message : "tidak diketahui"),
      e && e.filename ? (e.filename.split("/").pop() + ":" + e.lineno) : "");
  });
  window.addEventListener("unhandledrejection", function (e) {
    var r = e && e.reason;
    window.tampilkanGalat("Terjadi galat: " + (r && r.message ? r.message : String(r)), "");
  });
})();
