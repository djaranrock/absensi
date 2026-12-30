// ===== BACKUP, IMPORT, PENGINGAT (langkah 3b) =====
// Backup = satu file JSON berisi SEMUA tahun, nama bertanggal: absensi_2027-06-15.json
// Import bisa membaca backup lama (format sebelum langkah 3) dan backup baru.

const HARI_PENGINGAT_BACKUP = 14;  // ingatkan kalau sudah segini hari belum backup
const HARI_TUNDA_PENGINGAT = 3;    // tombol "Nanti" menunda segini hari
const NAMA_BULAN_PENDEK = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

function dua(n) { return String(n).padStart(2, "0"); }
function tglLokal(d) { return d.getFullYear() + "-" + dua(d.getMonth() + 1) + "-" + dua(d.getDate()); }
function jamLokal(d) { return dua(d.getHours()) + dua(d.getMinutes()); }

function namaBerkasBackup(ekstensi) {
  const ext = ekstensi || "json";
  const sekarang = new Date();
  const info = (typeof ambilInfo === "function" ? ambilInfo() : {}) || {};
  const tgl = tglLokal(sekarang);
  // Backup kedua di hari yang sama diberi jam supaya tidak menimpa/bertabrakan.
  return info.backupTanggal === tgl
    ? "absensi_" + tgl + "_" + jamLokal(sekarang) + "." + ext
    : "absensi_" + tgl + "." + ext;
}

function buatPaketBackup() {
  return {
    app: "absensi-jam-kerja",
    format: "absensi-backup",
    schemaVersion: "v4.4.5",
    versiData: VERSI_DATA,
    exportedAt: new Date().toISOString(),
    state: appState
  };
}

async function catatBackupSelesai() {
  const sekarang = new Date();
  await ubahInfo({ backupTerakhir: sekarang.toISOString(), backupTanggal: tglLokal(sekarang), ingatkanLagi: null });
  sembunyikanPengingat();
  perbaruiInfoBackup();
}

// Unduh file backup ke hape. Mengembalikan nama file.
async function unduhBackup() {
  const nama = namaBerkasBackup();
  const blob = new Blob([JSON.stringify(buatPaketBackup())], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nama;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  await catatBackupSelesai();
  return nama;
}

function dukungBagikan() {
  try {
    if (!navigator.share || !navigator.canShare) return false;
    const f = new File(["{}"], "x.txt", { type: "text/plain" });
    return navigator.canShare({ files: [f] });
  } catch (e) {
    return false;
  }
}

// Kirim backup lewat menu bagikan hape (Drive, Email, WhatsApp, dll).
// Browser berbasis Chrome (termasuk Brave) menolak berkas .json di menu kirim, tapi menerima teks (.txt).
// Isinya sama persis dengan backup .json, dan bisa di-import lagi.
// Hasil: null kalau dibatalkan pengguna; { nama, cadangan:false } kalau terkirim;
// { nama, cadangan:true, rincian } kalau menu kirim gagal dan backup diunduh biasa sebagai gantinya.
async function bagikanBackup() {
  const nama = namaBerkasBackup("txt");
  const file = new File([JSON.stringify(buatPaketBackup())], nama, { type: "text/plain" });
  try {
    await navigator.share({ files: [file] });
  } catch (err) {
    if (err && err.name === "AbortError") return null;
    // Menu kirim tidak jalan di browser ini: unduh biasa supaya backup tetap terbuat.
    const rincian = (err && err.name ? err.name : "Galat") + (err && err.message ? ": " + err.message : "");
    const namaUnduh = await unduhBackup();
    return { nama: namaUnduh, cadangan: true, rincian };
  }
  await catatBackupSelesai();
  return { nama, cadangan: false };
}

// ---------- Import ----------
function galatPengguna(pesan) {
  const e = new Error(pesan);
  e.pesanPengguna = pesan;
  return e;
}

// Membaca isi file backup (format lama, baru, atau data polos). Mengembalikan state mentah.
function bacaBackupDariTeks(teks) {
  let parsed;
  try {
    parsed = JSON.parse(teks);
  } catch (e) {
    throw galatPengguna("File JSON rusak atau tidak dapat dibaca.");
  }
  const kandidat = (parsed && typeof parsed === "object" && parsed.state && typeof parsed.state === "object")
    ? parsed.state
    : parsed;
  if (!kandidat || typeof kandidat !== "object" || Array.isArray(kandidat)) {
    throw galatPengguna("Format file tidak valid. Gunakan file backup JSON aplikasi.");
  }
  const dikenal = ["entries", "dateMeta", "cutiData", "config", "jobEntries", "kpiView"]
    .some((k) => Object.prototype.hasOwnProperty.call(kandidat, k));
  if (!dikenal) throw galatPengguna("Struktur data JSON tidak dikenali.");
  if (parsed && typeof parsed.versiData === "number" && parsed.versiData > VERSI_DATA) {
    throw galatPengguna("Backup ini dibuat oleh versi app yang lebih baru. Perbarui app dulu, lalu coba lagi.");
  }
  return kandidat;
}

function segarkanTampilanSetelahDataBerubah() {
  ensureJobAndKpiState();
  saveState();
  loadConfigInputs();
  syncCalShiftPanel();
  renderAll();
  renderJobView();
  renderKpiView();
}

// Pengaman: sebelum data diganti hasil import, simpan salinan data sekarang (satu slot).
async function buatSalinanSebelumImport() {
  const json = JSON.stringify(appState);
  const waktu = new Date().toISOString();
  if (MODE_SIMPAN === "idb" && _db) {
    await idbTulis(_db, { meta: [{ k: "sebelum-import", json, waktu }] });
  } else {
    localStorage.setItem("absensi_sebelum_import", JSON.stringify({ json, waktu }));
  }
  await ubahInfo({ sebelumImport: waktu });
}

async function bacaSalinanSebelumImport() {
  if (MODE_SIMPAN === "idb" && _db) {
    const semua = await idbBacaSemua(_db);
    const r = semua.meta.find((x) => x.k === "sebelum-import");
    return r ? r.json : null;
  }
  const raw = localStorage.getItem("absensi_sebelum_import");
  return raw ? JSON.parse(raw).json : null;
}

async function hapusSalinanSebelumImport() {
  try {
    if (MODE_SIMPAN === "idb" && _db && !_bacaSaja) {
      await new Promise((resolve, reject) => {
        const tx = _db.transaction("meta", "readwrite");
        tx.objectStore("meta").delete("sebelum-import");
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    }
    localStorage.removeItem("absensi_sebelum_import");
    await ubahInfo({ sebelumImport: null });
  } catch (e) { /* abaikan */ }
  perbaruiInfoBackup();
}

async function terapkanBackupDariTeks(teks) {
  const kandidat = bacaBackupDariTeks(teks); // galat validasi dilempar dari sini
  try {
    await buatSalinanSebelumImport();
  } catch (e) {
    throw galatPengguna("Gagal membuat cadangan pengaman sebelum import, jadi import dibatalkan.");
  }
  appState = normalisasiState(JSON.parse(JSON.stringify(kandidat)));
  segarkanTampilanSetelahDataBerubah();
  perbaruiInfoBackup();
}

async function pulihkanSebelumImport() {
  const json = await bacaSalinanSebelumImport();
  if (!json) throw galatPengguna("Tidak ada data sebelum import yang bisa dikembalikan.");
  appState = normalisasiState(JSON.parse(json));
  segarkanTampilanSetelahDataBerubah();
  await hapusSalinanSebelumImport();
}

// ---------- Info di laci Olah Data ----------
function labelBackupTerakhir() {
  const info = ambilInfo();
  if (!info.backupTerakhir) return "Backup terakhir: belum pernah";
  const t = new Date(info.backupTerakhir);
  const hari = Math.max(0, Math.floor((Date.now() - t.getTime()) / 86400000));
  const tgl = t.getDate() + " " + NAMA_BULAN_PENDEK[t.getMonth()] + " " + t.getFullYear();
  return "Backup terakhir: " + tgl + (hari === 0 ? " (hari ini)" : " (" + hari + " hari lalu)");
}

function perbaruiInfoBackup() {
  const elB = document.getElementById("olahBackupTerakhir");
  const elL = document.getElementById("olahLindungData");
  const info = ambilInfo();
  if (elB) {
    elB.textContent = labelBackupTerakhir();
    elB.className = info.backupTerakhir ? "ok" : "warn";
  }
  if (elL) {
    if (statusPenyimpanan.mode === "ls") {
      elL.textContent = "Mode darurat: data disimpan di cara lama. Rajin backup.";
      elL.className = "warn";
    } else if (statusPenyimpanan.persisten === true) {
      elL.textContent = "Perlindungan data dari browser: aktif ✓";
      elL.className = "ok";
    } else if (statusPenyimpanan.persisten === false) {
      elL.textContent = "Perlindungan data dari browser: belum aktif. Jangan hapus data situs, dan rajin backup.";
      elL.className = "warn";
    } else {
      elL.textContent = "Perlindungan data dari browser: memeriksa…";
      elL.className = "";
    }
  }
  const tombolBagikan = document.getElementById("bagikanBackupBtn");
  const tombolPulih = document.getElementById("pulihkanImportBtn");
  const baris = document.getElementById("olahExtraRow");
  const tampilBagikan = dukungBagikan();
  const tampilPulih = !!info.sebelumImport;
  if (tombolBagikan) tombolBagikan.style.display = tampilBagikan ? "" : "none";
  if (tombolPulih) tombolPulih.style.display = tampilPulih ? "" : "none";
  if (baris) baris.style.display = (tampilBagikan || tampilPulih) ? "" : "none";
}

// ---------- Pengingat ----------
function perluIngatkanBackup() {
  const info = ambilInfo();
  const adaData = Object.keys(appState.entries || {}).length > 0 ||
    Object.keys(appState.jobEntries || {}).length > 0;
  if (!adaData) return false;
  const acuan = Date.parse(info.backupTerakhir || info.dibuat || "");
  if (!acuan) return false;
  const sekarang = Date.now();
  if (info.ingatkanLagi && sekarang < Date.parse(info.ingatkanLagi)) return false;
  return sekarang - acuan >= HARI_PENGINGAT_BACKUP * 86400000;
}

function sembunyikanPengingat() {
  const b = document.getElementById("pengingatBackup");
  if (b && b.parentNode) b.parentNode.removeChild(b);
}

function tampilkanPengingat() {
  if (document.getElementById("pengingatBackup")) return;
  const info = ambilInfo();
  const acuan = Date.parse(info.backupTerakhir || info.dibuat || "");
  const hari = Math.max(HARI_PENGINGAT_BACKUP, Math.floor((Date.now() - acuan) / 86400000));
  const b = document.createElement("div");
  b.id = "pengingatBackup";
  b.style.cssText = "position:fixed;left:10px;right:10px;bottom:84px;z-index:99996;background:var(--netral-17);" +
    "color:var(--netral-96-2);border:1px solid var(--kuning);border-radius:12px;padding:10px 12px;" +
    "font:600 13px -apple-system,BlinkMacSystemFont,Roboto,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.45)";
  const t = document.createElement("div");
  t.textContent = (info.backupTerakhir
    ? "Sudah " + hari + " hari belum backup."
    : "Datamu belum pernah di-backup (sudah " + hari + " hari).") +
    " Simpan backup di luar hape (Drive atau email) supaya data aman.";
  b.appendChild(t);
  const baris = document.createElement("div");
  baris.style.cssText = "display:flex;gap:8px;margin-top:8px";
  const ya = document.createElement("button");
  ya.id = "pengingatBackupYa";
  ya.textContent = "Backup sekarang";
  ya.style.cssText = "background:var(--kuning);color:var(--netral-17);border:0;border-radius:8px;padding:7px 12px;font-weight:700";
  ya.onclick = async () => {
    ya.disabled = true;
    try {
      const nama = await unduhBackup();
      t.textContent = "Backup diunduh: " + nama + ". Simpan juga di Drive atau email.";
      baris.style.display = "none";
      setTimeout(sembunyikanPengingat, 4000);
    } catch (e) {
      ya.disabled = false;
      if (typeof tampilkanGalat === "function") tampilkanGalat("Gagal membuat backup.", e && e.message);
    }
  };
  const nanti = document.createElement("button");
  nanti.id = "pengingatBackupNanti";
  nanti.textContent = "Nanti";
  nanti.style.cssText = "background:transparent;color:var(--netral-96-2);border:1px solid var(--netral-47);border-radius:8px;padding:7px 12px;font-weight:700";
  nanti.onclick = async () => {
    await ubahInfo({ ingatkanLagi: new Date(Date.now() + HARI_TUNDA_PENGINGAT * 86400000).toISOString() });
    sembunyikanPengingat();
  };
  baris.appendChild(ya);
  baris.appendChild(nanti);
  b.appendChild(baris);
  document.body.appendChild(b);
}

function cekPengingatBackup() {
  if (perluIngatkanBackup()) tampilkanPengingat();
}

// Dipanggil sekali setelah app.js selesai dimuat.
function mulaiBackupUI() {
  perbaruiInfoBackup();
  cekPengingatBackup();
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      perbaruiInfoBackup();
      cekPengingatBackup();
    }
  });
}
