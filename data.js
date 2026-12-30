    // Kunci localStorage LAMA. Sekarang hanya dibaca sekali untuk memindahkan data lama ke IndexedDB.
    const STORAGE_KEY = "slip_jam_kerja_v4_3_6";
    // Nomor versi bentuk data. Naikkan hanya kalau menambah "penerjemah" baru di TERJEMAH_DATA.
    const VERSI_DATA = 1;

    function defaultState() {
      const initNow = new Date();
      const initY = initNow.getFullYear();
      const initM = initNow.getMonth();
      const initD = initNow.getDate();
      const initKey = formatDateKey(initY, initM, initD);
      return {
        year: initY,
        month: initM,
        selectedDate: initKey,
        activePeriod: getPeriodOfDay(initD),
        entries: {},
        dateMeta: {},
        shiftPlanner: {
          appliedLabel: "NS",
          shiftChoice: "NS",
          waktuChoice: "PAGI",
          scopeChoice: "1_MINGGU",
          weekNightMap: {}
        },
        cutiData: {
          turunDate: "",
          masaBerlakuDate: "",
          hakCuti: 0,
          markedDates: {}
        },
        config: {
          gpFull: 0, dpi: 0, premi: 0, rice: 0, transport: 0, transportMaxGp: 0,
          spsiSingle: 0, bpjsSingle: 0, jhtSingle: 0, pensionSingle: 0
        },
        rateSnapshots: []
      };
    }

    // Sampai data selesai dimuat dari penyimpanan, appState berisi data awal (kosong).
    let appState = defaultState();

    // PENERJEMAH: mengubah data format lama (atau hasil import) jadi bentuk terbaru.
    // Aturan: boleh menambah isian baru, JANGAN mengubah atau menghapus isian lama.
    function normalisasiState(parsed) {
      try {
        const base = defaultState();
        const parsedCuti = { ...base.cutiData, ...(parsed.cutiData || {}) };
        if (parsedCuti.hakCuti === undefined || parsedCuti.hakCuti === null || parsedCuti.hakCuti === "") {
          parsedCuti.hakCuti = 12;
        }
        const loaded = {
          ...base,
          ...parsed,
          entries: parsed.entries || {},
          dateMeta: parsed.dateMeta || {},
          cutiData: {
            ...parsedCuti,
            markedDates: { ...(parsedCuti.markedDates || {}) }
          },
          shiftPlanner: {
            ...base.shiftPlanner,
            ...(parsed.shiftPlanner || {}),
            weekNightMap: { ...((parsed.shiftPlanner && parsed.shiftPlanner.weekNightMap) || {}) }
          },
          rateSnapshots: Array.isArray(parsed.rateSnapshots) ? parsed.rateSnapshots : [],
          config: { ...base.config, ...(parsed.config || {}) }
        };
        delete loaded.entryHistory;
        delete loaded.dateMetaHistory;
        return loaded;
      } catch {
        return defaultState();
      }
    }

    // Jalur lama (localStorage). Dipakai untuk memindahkan data lama dan untuk mode darurat.
    function loadState() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return defaultState();
        return normalisasiState(JSON.parse(raw));
      } catch {
        return defaultState();
      }
    }

    // ===== PENYIMPANAN: IndexedDB, data dipecah per tahun =====
    // meta  : "global" (pengaturan & isian umum), "info" (versi data, asal data)
    // tahun : satu catatan per tahun ("2026", ...) berisi semua isian bertanggal tahun itu
    const DB_NAMA = "absensi-db";
    const PENANDA_PETA = "__PETA_TANGGAL__";
    const PETA_TANGGAL = [
      { nama: "entries", jalur: ["entries"] },
      { nama: "dateMeta", jalur: ["dateMeta"] },
      { nama: "jobEntries", jalur: ["jobEntries"] },
      { nama: "kpiActOverrides", jalur: ["kpiActOverrides"] },
      { nama: "markedDates", jalur: ["cutiData", "markedDates"] },
      { nama: "weekNightMap", jalur: ["shiftPlanner", "weekNightMap"] }
    ];
    // Penerjemah antar versi data: TERJEMAH_DATA[n] mengubah data versi n jadi versi n+1.
    const TERJEMAH_DATA = {};

    let MODE_SIMPAN = "idb"; // "idb" = IndexedDB (utama), "ls" = localStorage (darurat)
    let _db = null;
    let _siapSimpan = false;
    let _bacaSaja = false;
    let _simpanTimer = null;
    let _simpanRantai = Promise.resolve();
    const _sig = new Map();
    const statusPenyimpanan = { mode: "idb", persisten: null, asal: "", versiData: VERSI_DATA };
    let _info = {}; // catatan "info": versi data, asal data, backup terakhir, dll.

    function ambilInfo() {
      return _info || {};
    }

    // Ubah catatan info (gabungkan dengan yang lama) lalu simpan.
    async function ubahInfo(perubahan) {
      _info = { ...(_info || {}), ...perubahan, k: "info" };
      if (MODE_SIMPAN === "ls") {
        try { localStorage.setItem("absensi_info_ls", JSON.stringify(_info)); } catch (e) { /* abaikan */ }
        return;
      }
      if (_db && !_bacaSaja) await idbTulis(_db, { meta: [_info] });
    }

    function adalahPeta(x) {
      return x !== null && typeof x === "object" && !Array.isArray(x);
    }

    function pecahState(st) {
      const global = { ...st };
      const bucket = {};
      for (const p of PETA_TANGGAL) {
        let induk = st;
        for (let n = 0; n < p.jalur.length - 1; n++) induk = adalahPeta(induk) ? induk[p.jalur[n]] : undefined;
        const kunci = p.jalur[p.jalur.length - 1];
        const peta = adalahPeta(induk) ? induk[kunci] : undefined;
        if (!adalahPeta(peta)) continue;
        if (p.jalur.length === 1) {
          global[kunci] = PENANDA_PETA;
        } else {
          global[p.jalur[0]] = { ...global[p.jalur[0]], [kunci]: PENANDA_PETA };
        }
        for (const k of Object.keys(peta)) {
          const m = /^(\d{4})-/.exec(k);
          const id = m ? m[1] : "_lain";
          const b = bucket[id] || (bucket[id] = {});
          const sub = b[p.nama] || (b[p.nama] = {});
          sub[k] = peta[k];
        }
      }
      return { global, bucket };
    }

    function gabungState(global, daftarTahun) {
      const st = { ...global };
      for (const p of PETA_TANGGAL) {
        let target = null;
        if (p.jalur.length === 1) {
          if (st[p.jalur[0]] !== PENANDA_PETA) continue;
          target = st[p.jalur[0]] = {};
        } else {
          const induk = st[p.jalur[0]];
          if (!adalahPeta(induk) || induk[p.jalur[1]] !== PENANDA_PETA) continue;
          st[p.jalur[0]] = { ...induk };
          target = st[p.jalur[0]][p.jalur[1]] = {};
        }
        for (const t of daftarTahun) {
          const sub = t.data[p.nama];
          if (sub) Object.assign(target, sub);
        }
      }
      return st;
    }

    // JSON dengan urutan kunci tetap, untuk membandingkan dua data tanpa terpengaruh urutan.
    function kanon(x) {
      if (Array.isArray(x)) return "[" + x.map(kanon).join(",") + "]";
      if (x !== null && typeof x === "object") {
        return "{" + Object.keys(x).sort().map((k) => JSON.stringify(k) + ":" + kanon(x[k])).join(",") + "}";
      }
      return JSON.stringify(x);
    }

    function idbBuka() {
      return new Promise((resolve, reject) => {
        if (typeof indexedDB === "undefined" || !indexedDB) {
          reject(new Error("IndexedDB tidak tersedia di browser ini"));
          return;
        }
        let rq;
        try {
          rq = indexedDB.open(DB_NAMA, 1);
        } catch (e) {
          reject(e);
          return;
        }
        rq.onupgradeneeded = () => {
          const db = rq.result;
          if (!db.objectStoreNames.contains("meta")) db.createObjectStore("meta", { keyPath: "k" });
          if (!db.objectStoreNames.contains("tahun")) db.createObjectStore("tahun", { keyPath: "id" });
        };
        rq.onsuccess = () => {
          const db = rq.result;
          db.onversionchange = () => { db.close(); };
          resolve(db);
        };
        rq.onerror = () => reject(rq.error || new Error("Gagal membuka database"));
        rq.onblocked = () => reject(new Error("Database terblokir. Tutup tab lain yang membuka app ini."));
      });
    }

    function idbBacaSemua(db) {
      return new Promise((resolve, reject) => {
        const tx = db.transaction(["meta", "tahun"], "readonly");
        const hasil = { meta: [], tahun: [] };
        tx.objectStore("meta").getAll().onsuccess = (e) => { hasil.meta = e.target.result; };
        tx.objectStore("tahun").getAll().onsuccess = (e) => { hasil.tahun = e.target.result; };
        tx.oncomplete = () => resolve(hasil);
        tx.onerror = () => reject(tx.error || new Error("Gagal membaca database"));
        tx.onabort = () => reject(tx.error || new Error("Pembacaan database dibatalkan"));
      });
    }

    function idbTulis(db, perubahan) {
      return new Promise((resolve, reject) => {
        const tx = db.transaction(["meta", "tahun"], "readwrite");
        const meta = tx.objectStore("meta");
        const tahun = tx.objectStore("tahun");
        (perubahan.meta || []).forEach((r) => meta.put(r));
        (perubahan.tahunPut || []).forEach((r) => tahun.put(r));
        (perubahan.tahunHapus || []).forEach((id) => tahun.delete(id));
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error || new Error("Gagal menulis ke database"));
        tx.onabort = () => reject(tx.error || new Error("Penulisan ke database dibatalkan"));
      });
    }

    // Naikkan data catatan ke versi terbaru lewat rantai penerjemah.
    function terjemahkanCatatan(versi, data) {
      let v = versi || 1;
      let d = data;
      while (v < VERSI_DATA) {
        const fn = TERJEMAH_DATA[v];
        if (!fn) throw new Error("Penerjemah data versi " + v + " tidak ada");
        d = fn(d);
        v += 1;
      }
      return d;
    }

    function susunDariDb(semua) {
      const rGlobal = semua.meta.find((r) => r.k === "global");
      if (!rGlobal) throw new Error("Catatan data utama tidak ditemukan");
      const global = terjemahkanCatatan(rGlobal.versi, JSON.parse(rGlobal.json));
      const daftar = semua.tahun
        .slice()
        .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
        .map((t) => ({ id: t.id, data: terjemahkanCatatan(t.versi, JSON.parse(t.json)) }));
      return gabungState(global, daftar);
    }

    function catatSigDariState() {
      _sig.clear();
      const { global, bucket } = pecahState(appState);
      _sig.set("__global", JSON.stringify(global));
      Object.keys(bucket).forEach((id) => _sig.set(id, JSON.stringify(bucket[id])));
    }

    // Tulis hanya bagian yang berubah (satu transaksi, jadi semuanya atau tidak sama sekali).
    function tulisPerubahan(infoBaru) {
      const { global, bucket } = pecahState(appState);
      const gJson = JSON.stringify(global);
      const meta = [];
      const tahunPut = [];
      const sigBaru = new Map();
      if (_sig.get("__global") !== gJson) {
        meta.push({ k: "global", versi: VERSI_DATA, json: gJson, diubah: new Date().toISOString() });
      }
      sigBaru.set("__global", gJson);
      const idBaru = Object.keys(bucket);
      idBaru.forEach((id) => {
        const j = JSON.stringify(bucket[id]);
        sigBaru.set(id, j);
        if (_sig.get(id) !== j) tahunPut.push({ id, versi: VERSI_DATA, json: j });
      });
      const tahunHapus = [..._sig.keys()].filter((id) => id !== "__global" && !sigBaru.has(id));
      if (infoBaru) meta.push(infoBaru);
      if (!meta.length && !tahunPut.length && !tahunHapus.length) return Promise.resolve();
      return idbTulis(_db, { meta, tahunPut, tahunHapus }).then(() => {
        _sig.clear();
        sigBaru.forEach((v, k) => _sig.set(k, v));
      });
    }

    function simpanSekarang() {
      if (_simpanTimer) {
        clearTimeout(_simpanTimer);
        _simpanTimer = null;
      }
      if (MODE_SIMPAN !== "idb" || !_siapSimpan || _bacaSaja) return _simpanRantai;
      _simpanRantai = _simpanRantai
        .then(() => tulisPerubahan())
        .catch((err) => {
          if (typeof tampilkanGalat === "function") {
            tampilkanGalat("Gagal menyimpan data! Segera lakukan Backup (Olah Data > Export).", err && err.message);
          }
        });
      return _simpanRantai;
    }

    function saveState() {
      if (MODE_SIMPAN === "ls") {
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
        } catch (err) {
          if (typeof tampilkanGalat === "function") {
            tampilkanGalat("Gagal menyimpan data! Segera lakukan Backup (Olah Data > Export).", err && err.message);
          }
        }
        return;
      }
      if (!_siapSimpan || _bacaSaja || _simpanTimer) return;
      _simpanTimer = setTimeout(() => {
        _simpanTimer = null;
        simpanSekarang();
      }, 150);
    }

    // Pastikan perubahan terakhir tertulis saat halaman ditutup atau disembunyikan.
    window.addEventListener("pagehide", () => { if (_simpanTimer) simpanSekarang(); });
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden" && _simpanTimer) simpanSekarang();
    });

    function pakaiModeDarurat(alasan) {
      MODE_SIMPAN = "ls";
      statusPenyimpanan.mode = "ls";
      appState = loadState();
      try { _info = JSON.parse(localStorage.getItem("absensi_info_ls") || "{}") || {}; } catch (e) { _info = {}; }
      if (!_info.dibuat) {
        _info.dibuat = new Date().toISOString();
        try { localStorage.setItem("absensi_info_ls", JSON.stringify({ ..._info, k: "info" })); } catch (e) { /* abaikan */ }
      }
      _siapSimpan = true;
      if (typeof tampilkanGalat === "function") {
        tampilkanGalat("Penyimpanan utama tidak bisa dipakai, app jalan dalam mode darurat. Lakukan Backup secara rutin.", alasan);
      }
    }

    async function muatData() {
      try {
        _db = await idbBuka();
        const semua = await idbBacaSemua(_db);
        const info = semua.meta.find((r) => r.k === "info");
        if (info) {
          if ((info.versiData || 1) > VERSI_DATA) {
            _bacaSaja = true;
            if (typeof tampilkanGalat === "function") {
              tampilkanGalat("Data dibuat oleh versi app yang lebih baru. Muat ulang app untuk memperbarui. Perubahan tidak disimpan.", "");
            }
          }
          appState = normalisasiState(susunDariDb(semua));
          catatSigDariState();
          _info = info;
          statusPenyimpanan.asal = info.asal || "";
        } else {
          // Pertama kali: pindahkan data lama dari localStorage (kalau ada), lalu periksa hasilnya.
          const adaLama = (() => { try { return localStorage.getItem(STORAGE_KEY) !== null; } catch { return false; } })();
          appState = adaLama ? loadState() : defaultState();
          _sig.clear();
          const asal = adaLama ? "localStorage" : "baru";
          const infoBaru = { k: "info", versiData: VERSI_DATA, asal, dibuat: new Date().toISOString() };
          // potret data yang ditulis: tampilan bisa menambah isian bawaan saat proses simpan masih jalan
          const ditulis = kanon(JSON.parse(JSON.stringify(appState)));
          await tulisPerubahan(infoBaru);
          _info = infoBaru;
          const cek = susunDariDb(await idbBacaSemua(_db));
          if (kanon(cek) !== ditulis) {
            throw new Error("Pemeriksaan hasil pemindahan data gagal");
          }
          statusPenyimpanan.asal = asal;
        }
        _siapSimpan = true;
        if (navigator.storage && navigator.storage.persist) {
          navigator.storage.persisted()
            .then((p) => (p ? true : navigator.storage.persist()))
            .then((v) => {
              statusPenyimpanan.persisten = !!v;
              if (typeof perbaruiInfoBackup === "function") perbaruiInfoBackup();
            })
            .catch(() => {});
        }
      } catch (err) {
        pakaiModeDarurat(err && err.message);
      }
    }

    // Muat data dulu, baru jalankan app.js (app.js butuh data yang sudah siap).
    (function mulaiApp() {
      const lapis = document.createElement("div");
      lapis.id = "lapisMemuat";
      lapis.style.cssText = "position:fixed;inset:0;z-index:99997;background:var(--dasar);color:var(--netral-65);" +
        "display:flex;align-items:center;justify-content:center;font:600 14px -apple-system,BlinkMacSystemFont,Roboto,sans-serif";
      lapis.textContent = "Memuat data…";
      document.body.appendChild(lapis);
      // Tunggu data siap DAN semua file skrip lain selesai dimuat (DOMContentLoaded).
      const domSiap = new Promise((res) => {
        if (document.readyState !== "loading") res();
        else document.addEventListener("DOMContentLoaded", () => res());
      });
      Promise.all([muatData().catch(() => {}), domSiap]).then(() => {
        const sk = document.createElement("script");
        sk.src = "app.js";
        sk.onload = () => {
          lapis.remove();
          if (typeof mulaiBackupUI === "function") mulaiBackupUI();
        };
        sk.onerror = () => {
          lapis.textContent = "Gagal memuat app.js. Periksa koneksi lalu muat ulang.";
        };
        document.body.appendChild(sk);
      });
    })();

    let resetAllConfirmTimer = null;

    function disarmResetAllButton() {
      if (resetAllConfirmTimer) {
        clearTimeout(resetAllConfirmTimer);
        resetAllConfirmTimer = null;
      }
      const btn = document.getElementById("resetAllDataBtn");
      const box = document.getElementById("resetAllConfirmBox");
      if (btn) btn.classList.remove("is-confirm-armed");
      if (box) box.classList.remove("open");
    }

    function armResetAllConfirmation() {
      const btn = document.getElementById("resetAllDataBtn");
      const box = document.getElementById("resetAllConfirmBox");
      if (btn) btn.classList.add("is-confirm-armed");
      if (box) box.classList.add("open");
      if (resetAllConfirmTimer) clearTimeout(resetAllConfirmTimer);
      resetAllConfirmTimer = setTimeout(() => {
        disarmResetAllButton();
      }, 6000);
    }

    function executeResetAllData() {
      try { localStorage.removeItem(STORAGE_KEY); } catch (e) { /* abaikan */ }
      appState = defaultState();
      saveState();
      if (typeof hapusSalinanSebelumImport === "function") hapusSalinanSebelumImport();
      disarmResetAllButton();
      disarmResetCutiButton();
      loadConfigInputs();
      syncCalShiftPanel();
      renderAll();

      const confirmYesBtn = document.getElementById("confirmResetAllYesBtn");
      if (confirmYesBtn) {
        const orig = confirmYesBtn.textContent;
        confirmYesBtn.textContent = "Direset ✓";
        setTimeout(() => {
          confirmYesBtn.textContent = orig;
        }, 1200);
      }
    }

    // === OLAH DATA INTERACTIVE HANDLERS (V4.4.2) ===
    function initOlahDataHandlers() {
      const toggleBtn = document.getElementById("olahDataToggleBtn");
      const drawer = document.getElementById("olahDataDrawer");
      const chev = document.getElementById("olahDataChevron");
      const resetBtn = document.getElementById("resetAllDataBtn");
      const resetPanel = document.getElementById("olahResetPanel");
      const yesResetBtn = document.getElementById("confirmResetAllYesBtn");
      const noResetBtn = document.getElementById("confirmResetAllNoBtn");
      const importBtn = document.getElementById("importDataBtn");
      const importFileInp = document.getElementById("importDataFileInput");
      const exportBtn = document.getElementById("exportDataBtn");

      const toastEl = document.getElementById("olahDataStatusToast");

      let selectedHtmlVisualMode = null;

      function showOlahToast(msg, isError) {
        if (!toastEl) return;
        toastEl.textContent = msg || "";
        toastEl.classList.toggle("is-error", Boolean(isError));
        toastEl.classList.toggle("show", Boolean(msg));
      }

      function closeOlahSubpanels() {
        if (resetPanel) resetPanel.classList.remove("open");
        if (resetBtn) resetBtn.classList.remove("armed");
      }

      function setOlahDrawerOpen(open) {
        if (!drawer || !toggleBtn) return;
        drawer.classList.toggle("open", open);
        toggleBtn.classList.toggle("open", open);
        toggleBtn.setAttribute("aria-expanded", open ? "true" : "false");
        if (chev) chev.textContent = open ? "▾" : "▴";
        if (!open) {
          closeOlahSubpanels();
          showOlahToast("");
        }
      }

      if (toggleBtn) {
        toggleBtn.addEventListener("click", (ev) => {
          ev.stopPropagation();
          const nextOpen = !(drawer && drawer.classList.contains("open"));
          setOlahDrawerOpen(nextOpen);
        });
      }

      if (resetBtn) {
        resetBtn.onclick = (ev) => {
          ev.stopPropagation();
          const willOpen = !(resetPanel && resetPanel.classList.contains("open"));
          closeOlahSubpanels();
          if (willOpen) {
            if (resetPanel) resetPanel.classList.add("open");
            resetBtn.classList.add("armed");
          }
        };
      }

      if (noResetBtn) {
        noResetBtn.onclick = (ev) => {
          ev.stopPropagation();
          closeOlahSubpanels();
          showOlahToast("");
        };
      }

      if (yesResetBtn) {
        yesResetBtn.onclick = (ev) => {
          ev.stopPropagation();
          executeResetAllData();
          closeOlahSubpanels();
          showOlahToast("Semua data telah direset ke kondisi awal.", false);
        };
      }

      if (exportBtn) {
        exportBtn.addEventListener("click", (ev) => {
          ev.stopPropagation();
          closeOlahSubpanels();
          unduhBackup()
            .then((nama) => {
              showOlahToast(`Backup diunduh: ${nama}. Simpan juga salinannya di Drive atau email.`, false);
            })
            .catch(() => {
              showOlahToast("Gagal mengekspor data JSON.", true);
            });
        });
      }

      const bagikanBtn = document.getElementById("bagikanBackupBtn");
      if (bagikanBtn) {
        bagikanBtn.addEventListener("click", (ev) => {
          ev.stopPropagation();
          closeOlahSubpanels();
          bagikanBackup()
            .then((hasil) => {
              if (!hasil) return;
              if (hasil.cadangan) {
                showOlahToast(`Menu kirim tidak jalan di browser ini (${hasil.rincian}). Backup diunduh ke hape: ${hasil.nama}. Unggah sendiri ke Drive atau email.`, false);
              } else {
                showOlahToast(`Backup dikirim: ${hasil.nama}. Isinya sama dengan backup .json dan bisa di-import lagi.`, false);
              }
            })
            .catch((err) => {
              showOlahToast(`Gagal mengirim backup (${(err && err.name) || "galat"}).`, true);
            });
        });
      }

      const pulihBtn = document.getElementById("pulihkanImportBtn");
      if (pulihBtn) {
        pulihBtn.addEventListener("click", (ev) => {
          ev.stopPropagation();
          closeOlahSubpanels();
          pulihkanSebelumImport()
            .then(() => {
              showOlahToast("Data sebelum import sudah dikembalikan.", false);
            })
            .catch((err) => {
              showOlahToast((err && err.pesanPengguna) || "Gagal mengembalikan data.", true);
            });
        });
      }

      if (importBtn && importFileInp) {
        importBtn.addEventListener("click", (ev) => {
          ev.stopPropagation();
          closeOlahSubpanels();
          importFileInp.value = "";
          importFileInp.click();
        });

        importFileInp.addEventListener("change", () => {
          const file = importFileInp.files && importFileInp.files[0];
          if (!file) return;
          const reader = new FileReader();
          reader.onload = () => {
            terapkanBackupDariTeks(String(reader.result || ""))
              .then(() => {
                showOlahToast(`Import berhasil dari "${file.name}".`, false);
              })
              .catch((err) => {
                showOlahToast((err && err.pesanPengguna) || "File JSON rusak atau tidak dapat dibaca.", true);
              });
          };
          reader.onerror = () => {
            showOlahToast("Gagal membaca file yang dipilih.", true);
          };
          reader.readAsText(file, "utf-8");
        });
      }

      document.addEventListener("click", (ev) => {
        const dock = document.getElementById("guideCardResetAll");
        if (!dock) return;
        if (!dock.contains(ev.target)) {
          setOlahDrawerOpen(false);
        }
      }, true);
    }
