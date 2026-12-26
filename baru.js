// Gaya baru: ringkasan minggu, strip tanggal, tab Upah
function minggu(k) {
  const d = new Date((k || getTodayDateKey()) + "T00:00:00");
  d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7));
  const a = new Date(d.getFullYear(), 0, 4);
  return 1 + Math.round(((d - a) / 86400000 - 3 + ((a.getDay() + 6) % 7)) / 7);
}
(() => {
  const el = (tag, cls, html) => { const n = document.createElement(tag); n.className = cls; n.innerHTML = html || ""; return n; };
  const angka = (v) => String(Math.round(v * 100) / 100).replace(".", ",");
  const view = $("view-calendar"), grid = $("calGrid"), kartu = grid.closest(".card");
  const hero = el("div", "hero");
  view.prepend(hero);
  let sebulan = true;
  const alih = el("button", "alih");
  alih.type = "button";
  alih.onclick = () => { sebulan = !sebulan; strip(); };
  kartu.prepend(alih);
  function strip() {
    const sel = grid.querySelector(".selected, .active, .is-selected");
    const sels = [...grid.children];
    const baris = Math.floor(Math.max(0, sels.indexOf(sel)) / 7);
    sels.forEach((c, i) => c.classList.toggle("luar", !sebulan && Math.floor(i / 7) !== baris));
    [...$("calWeekCol").children].forEach((c, i) => c.classList.toggle("luar", !sebulan && i !== baris));
    alih.textContent = sebulan ? "Seminggu ‹" : "Sebulan ›";
  }
  function ringkas() {
    if (typeof appState === "undefined" || typeof getKpiPeriodData !== "function") return;
    let target = 0, aktual = 0, lembur = 0;
    getKpiPeriodData("W", appState.selectedDate).items.forEach((it) => {
      target += Number(it.target) || 0;
      aktual += Number(it.aktual) || 0;
      const e = appState.entries[it.dateKey];
      if (e) lembur += Math.max(0, evaluateEntry(e, it.dateKey).pureHours || 0);
    });
    const pct = target ? Math.round((aktual / target) * 100) : 0;
    const reguler = Math.max(0, aktual - lembur), dasar = Math.max(target, aktual) || 1;
    hero.innerHTML = `<div class="hr"><div><b class="besar">${angka(aktual)}</b> / ${angka(target)} jam</div><span class="wp">W${minggu(appState.selectedDate)}</span></div><div class="garis"><i style="width:${(reguler / dasar) * 100}%"></i><i class="ot" style="width:${(lembur / dasar) * 100}%"></i></div><div class="hr"><span>Reguler ${angka(reguler)} · <span class="ot">Lembur ${angka(lembur)}</span></span><b>${pct}%</b></div>`;
  }
  let antre = 0;
  new MutationObserver(() => { cancelAnimationFrame(antre); antre = requestAnimationFrame(() => { strip(); ringkas(); }); })
    .observe(grid, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
  // observer di atas juga melihat class "luar"; toggle yang tidak berubah tidak memicu lagi
  strip(); ringkas();

  // Upah
  const slip = $("view-slip");
  const lipat = (judul, isi, totalEl) => {
    const d = el("details", "lipat"), s = el("summary", "", `<b>${judul}</b>`);
    if (totalEl) { const t = el("span", "uang"); const salin = () => { t.textContent = totalEl.textContent; }; salin(); new MutationObserver(salin).observe(totalEl, { childList: true, characterData: true, subtree: true }); s.append(t); }
    d.append(s, isi);
    return d;
  };
  const atur = $("saveCfgBtn").closest(".card");
  const tabs = slip.querySelector(".period-tabs");
  const ringkasan = slip.querySelector(".slip-summary-box");
  const rincian = ringkasan.closest(".card");
  const [masuk, potong, hadir] = [...slip.querySelectorAll(".slip-subbox")];
  const mata = el("button", "mata", "👁 Lihat");
  mata.type = "button";
  mata.onclick = () => { const tutup = slip.classList.toggle("sembunyi"); mata.textContent = tutup ? "👁 Lihat" : "👁 Tutup"; };
  ringkasan.prepend(mata);
  slip.classList.add("sembunyi");
  slip.prepend(tabs, ringkasan,
    lipat("Pendapatan", masuk, $("slipGrossTotal")),
    lipat("Potongan", potong, $("slipDeductTotal")),
    lipat("Kehadiran", hadir));
  rincian.querySelector(".slip-grid-2col").style.display = "none";
  rincian.after(lipat("Atur nominal", atur));
})();

// KPI dan Job
(() => {
  const buat = (cls) => { const n = document.createElement("div"); n.className = cls; return n; };
  const angka = (v) => String(Math.round(v * 100) / 100).replace(".", ",");

  const body = $("kpiTableBody");
  const duo = buat("duo");
  body.closest("table").parentElement.before(duo);
  const isiDuo = () => {
    const t = body.querySelector(".kpi-total-row");
    if (!t) return;
    const c = [...t.children].map((x) => x.textContent.trim());
    duo.innerHTML = `<div class="hero"><div><small>Absensi</small><p><b>${c[4]}</b></p><small>${c[3]} / ${c[2]} jam</small></div></div><div class="hero dua"><div><small>Job</small><p><b>${c[6]}</b></p><small>${c[5]} jam</small></div></div>`;
  };
  new MutationObserver(isiDuo).observe(body, { childList: true, subtree: true, characterData: true });
  isiDuo();

  const list = $("job434List");
  const bar = buat("hero jobhero");
  $("view-job").prepend(bar);
  const isiJob = () => {
    const k = appState.jobSelectedDate || appState.selectedDate;
    const it = getKpiPeriodData("W", k).items.find((x) => x.dateKey === k) || {};
    const act = Number(it.jobAct) || 0, jam = Number(it.aktual) || 0;
    bar.innerHTML = `<div><small>Total jam job</small><p><b>${angka(act)}</b> / ${angka(jam)} jam</p><div class="bar"><i style="width:${jam ? Math.min(100, (act / jam) * 100) : 0}%"></i></div></div>`;
  };
  new MutationObserver(isiJob).observe(list, { childList: true, subtree: true });
  list.addEventListener("change", () => setTimeout(isiJob, 0));
  document.querySelector('.nav-btn[data-target="view-job"]').addEventListener("click", () => setTimeout(isiJob, 0));
  isiJob();
})();

// Layar Absensi sesuai konsep
(() => {
  const el = (cls) => { const n = document.createElement("div"); n.className = cls; return n; };
  const view = $("view-calendar"), grid = $("calGrid"), kartu = grid.closest(".card"), hero = view.querySelector(".hero");
  const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
  const kunci = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const judul = el("judul"), atas = el("atas sheet-aman"), strip = el("strip"), hariIni = el("harini");
  view.prepend(judul);
  hero.after(atas, strip);
  kartu.after(hariIni);
  let sebulan = false, pilih = false;
  const svg = (p, w = 2) => `<svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"><path d="${p}"/></svg>`;
  const nilai = (k) => {
    const st = statCell(k).replace(/<[^>]+>/g, "");
    if (st === "OT" || st === "PA") { const h = evaluateEntry(appState.entries[k], k).pureHours; return [(h > 0 ? "+" : "") + String(h).replace(".", ","), h > 0 ? "plus" : "minus", st]; }
    return [st === "-" ? "–" : st, st === "OFF" ? "minus" : "info", st];
  };
  const catatan = el("catatan");
  let n = grid.closest(".cal-body-wrap").nextElementSibling;
  while (n) { const lanjut = n.nextElementSibling; catatan.append(n); n = lanjut; }
  strip.after(catatan);
  const buka = document.createElement("button");
  buka.type = "button";
  buka.className = "buka";
  buka.onclick = () => { sebulan = !sebulan; gambar(); };
  catatan.after(buka);
  // Pindah ke tanggal mana pun lewat pilihan bulan/tahun bawaan app
  function ke(d) {
    const bln = $("monthSelect"), thn = $("yearSelect");
    if (![...thn.options].some((o) => Number(o.value) === d.getFullYear())) return;
    if (Number(thn.value) !== d.getFullYear()) { thn.value = String(d.getFullYear()); thn.dispatchEvent(new Event("change", { bubbles: true })); }
    if (bln.selectedIndex !== d.getMonth()) { bln.selectedIndex = d.getMonth(); bln.dispatchEvent(new Event("change", { bubbles: true })); }
    const cell = [...grid.children].find((x) => parseInt(x.textContent, 10) === d.getDate());
    if (cell) cell.click();
    jadwal();
  }
  window.keTanggal = ke;
  window.ikonSvg = svg;
  const geser = (arah) => {
    const d = new Date(appState.selectedDate + "T00:00:00");
    if (sebulan) { const t = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + arah); d.setDate(Math.min(t, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); }
    else d.setDate(d.getDate() + 7 * arah);
    ke(d);
  };
  const merah = (k) => isCalendarOffDate(k) && !(isSaturdayNightOff(k) && !HOLIDAYS_ID[k] && !(appState.dateMeta[k] && appState.dateMeta[k].color === "red"));
  function gambar() {
    const now = new Date(), sel = new Date((appState.selectedDate || kunci(now)) + "T00:00:00");
    judul.innerHTML = `<div><small>${HARI[now.getDay()]}, ${now.getDate()} ${MONTHS[now.getMonth()]}</small><h1>Absensi</h1></div><span class="ikon"><button type="button" aria-label="Notifikasi (segera)">${svg("M6 16V11a6 6 0 0112 0v5l2 2H4zM10 21h4")}</button><button type="button" aria-label="Ganti tema (segera)">${svg("M20 14A8 8 0 1110 4a7 7 0 0010 10z")}</button></span>`;
    buka.innerHTML = svg(sebulan ? "M5 15l7-7 7 7" : "M5 9l7 7 7-7", 3.5);
    buka.setAttribute("aria-label", sebulan ? "Tutup kalender sebulan" : "Buka kalender sebulan");
    const tahun = [...$("yearSelect").options].map((o) => `<option ${Number(o.value) === sel.getFullYear() ? "selected" : ""}>${o.value}</option>`).join("");
    atas.innerHTML = `<div class="nav"><button type="button" aria-label="Sebelumnya">${svg("M15 5l-7 7 7 7", 3.5)}</button><button type="button">${MONTHS[sel.getMonth()]} ${sel.getFullYear()} ▾</button><button type="button" aria-label="Berikutnya">${svg("M9 5l7 7-7 7", 3.5)}</button></div>` +
      (pilih ? `<div class="pilih"><select aria-label="Bulan">${MONTHS.map((m, i) => `<option value="${i}" ${i === sel.getMonth() ? "selected" : ""}>${m}</option>`).join("")}</select><select aria-label="Tahun">${tahun}</select></div>` : "");
    const [kiri, tengah, kanan] = atas.querySelectorAll(".nav button");
    kiri.onclick = () => geser(-1);
    kanan.onclick = () => geser(1);
    tengah.onclick = () => { pilih = !pilih; gambar(); };
    const [sb, st] = atas.querySelectorAll("select");
    if (sb) sb.onchange = st.onchange = () => ke(new Date(Number(st.value), Number(sb.value), 1));
    kartu.style.display = "none";
    catatan.style.display = sebulan ? "" : "none";
    strip.textContent = "";
    strip.classList.toggle("bulan", sebulan);
    const mulai = sebulan ? new Date(sel.getFullYear(), sel.getMonth(), 1) : new Date(sel);
    mulai.setDate(mulai.getDate() - ((mulai.getDay() + 6) % 7));
    const akhir = new Date(sel.getFullYear(), sel.getMonth() + 1, 0);
    const jumlah = sebulan ? Math.ceil((((new Date(sel.getFullYear(), sel.getMonth(), 1).getDay() + 6) % 7) + akhir.getDate()) / 7) * 7 : 7;
    if (sebulan) strip.innerHTML = "<i></i>" + [1, 2, 3, 4, 5, 6, 0].map((i) => `<i>${HARI[i].slice(0, 3)}</i>`).join("");
    for (let i = 0; i < jumlah; i++) {
      const d = new Date(mulai);
      d.setDate(mulai.getDate() + i);
      const k = kunci(d), luar = d.getMonth() !== sel.getMonth();
      if (sebulan && i % 7 === 0) strip.insertAdjacentHTML("beforeend", `<i class="wk">${minggu(k)}</i>`);
      if (sebulan && luar) { strip.insertAdjacentHTML("beforeend", "<i></i>"); continue; }
      const [t, c] = nilai(k), b = document.createElement("button");
      b.type = "button";
      b.className = k === kunci(sel) ? "on" : isNightWeekForDateKey(k) ? "malam" : "pagi";
      if (k === getTodayDateKey()) b.classList.add("kini");
      b.innerHTML = `${sebulan ? "" : `<small>${HARI[d.getDay()].slice(0, 3)}</small>`}<b${merah(k) ? ' class="minus"' : ""}>${d.getDate()}</b><em class="st-${nilai(k)[2]}">${t}</em>`;
      b.onclick = () => ke(d);
      strip.append(b);
    }
    const k = kunci(sel), stat = nilai(k)[2];
    const shift = ($("jamKerjaSummaryBadge").textContent.match(/S[1-4]/) || [""])[0];
    const e = appState.entries[k];
    let rentang = "–";
    const m = $("jamKerjaScheduleInfo").textContent.match(/(\d{2}:\d{2})\s*[–-]\s*(\d{2}:\d{2})/);
    if (e && m && ["OT", "OW", "PA"].includes(stat)) rentang = `${m[1]} – ${/^\d{2}:\d{2}$/.test(e.presetId) ? e.presetId : e.earlyOutTime || m[2]}`;
    hariIni.innerHTML = `<div class="baris"><div><b>${HARI[sel.getDay()]}, ${sel.getDate()} ${MONTHS[sel.getMonth()].slice(0, 3)}</b><small>${rentang}</small></div><span class="pils">${shift ? `<span class="pil ${shift}">${shift}</span>` : ""}${stat === "-" ? "" : `<span class="pil ${stat}">${stat}</span>`}</span></div><button type="button">Isi jam kerja</button>`;
    hariIni.lastChild.onclick = (ev) => { ev.stopPropagation(); $("toggleJamKerjaBtn").click(); };
  }
  [["toggleCalEditBtn", "Edit tanggal", "M4 20h4L19 9l-4-4L4 16z"], ["toggleCalShiftBtn", "Atur shift", "M12 7v5l3 2M12 3a9 9 0 100 18 9 9 0 000-18z"], ["toggleCalCutiBtn", "Cuti", "M3 11a9 9 0 0118 0zM12 11v9M7 20h10"]].forEach(([id, nama, path]) => {
    const u = el("ubin");
    u.innerHTML = `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2"><path d="${path}"/></svg><span>${nama}</span>`;
    $(id).append(u);
  });
  let antre = 0;
  const jadwal = () => { cancelAnimationFrame(antre); antre = requestAnimationFrame(gambar); };
  new MutationObserver(jadwal).observe(grid, { childList: true, subtree: true });
  new MutationObserver(jadwal).observe($("jamKerjaSummaryBadge"), { childList: true, characterData: true, subtree: true });
  gambar();
})();

// Lonceng notifikasi
(() => {
  const view = $("view-calendar"), judul = view.querySelector(".judul");
  const panel = document.createElement("div");
  panel.id = "notif";
  panel.hidden = true;
  panel.addEventListener("touchstart", (e) => e.stopPropagation());
  document.body.append(panel);
  let dilihat = "";
  const kunci = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  // notif yang dihapus: disimpan, kecuali "Update" yang muncul lagi saat app dibuka ulang
  let hapus = [];
  try { hapus = JSON.parse(localStorage.getItem("notifHapus")) || []; } catch (err) {}
  const idNotif = (x) => `${x[0]}|${x[1]}`;
  const daftar = () => semuaNotif().filter((x) => !hapus.includes(idNotif(x)));
  function semuaNotif() {
    const hasil = [], now = new Date();
    const banner = $("pwaBannerBaru");
    if (banner) hasil.push(["Update tersedia", "Versi baru app udah siap.", "Update sekarang", () => banner.querySelector("button").click()]);
    const adaData = Object.keys(appState.entries || {}).length > 0;
    if (!adaData) return hasil;
    // jadwal backup terakhir yang sudah lewat: tanggal 15 atau akhir bulan
    const akhir = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const jadwal = now.getDate() === akhir ? new Date(now)
      : now.getDate() >= 15 ? new Date(now.getFullYear(), now.getMonth(), 15)
      : new Date(now.getFullYear(), now.getMonth(), 0);
    const info = (typeof ambilInfo === "function" && ambilInfo()) || {};
    if (!info.backupTanggal || info.backupTanggal < kunci(jadwal)) {
      hasil.push(["Waktunya backup", `Jadwal ${jadwal.getDate()} ${MONTHS[jadwal.getMonth()]}.`, "Backup", async () => { await unduhBackup(); tampil(); }]);
    }
    // hari kerja terakhir sebelum hari ini
    for (let i = 1; i <= 7; i++) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const k = kunci(d), e = appState.entries[k];
      if (isCalendarOffDate(k)) continue;
      const cuti = e && (e.presetId === "cuti_sakit" || e.presetId === "permisi_mangkir");
      const job = ((appState.jobEntries || {})[k] || []).length;
      if (!cuti && (!e || !job)) {
        const apa = !e && !job ? "Jam kerja & job" : !e ? "Jam kerja" : "Job";
        hasil.push([`${apa} belum diisi`, formatReadableDateStr(k, true, true), "Isi sekarang", () => {
          window.keTanggal(d);
          if (e) document.querySelector('.nav-btn[data-target="view-job"]').click();
        }]);
      }
      break;
    }
    return hasil;
  }
  function lonceng() {
    document.querySelectorAll(".judul .ikon button:first-child").forEach(cat);
  }
  function cat(b) {
    const n = daftar(), tanda = n.map((x) => x[0]).join();
    let titik = b.querySelector(".titik");
    if (!titik) { titik = document.createElement("span"); titik.className = "titik"; b.append(titik); }
    titik.textContent = n.length;
    titik.hidden = !n.length;
    b.classList.toggle("goyang", Boolean(n.length) && tanda !== dilihat);
    b.setAttribute("aria-label", `Notifikasi, ${n.length}`);
  }
  function tampil() {
    const n = daftar();
    panel.innerHTML = `<b>Notifikasi</b>` + (n.length ? n.map((x, i) => `<div class="pesan"><i class="x" role="button" aria-label="Hapus notifikasi" data-x="${i}">✕</i><b>${x[0]}</b><small>${x[1]}</small><button type="button" data-i="${i}">${x[2]}</button></div>`).join("") : "<p>Semua beres.</p>");
    panel.querySelectorAll("button").forEach((t) => { t.onclick = () => { panel.hidden = true; n[t.dataset.i][3](); }; });
    panel.querySelectorAll(".x").forEach((t) => { t.onclick = (ev) => {
      ev.stopPropagation();
      const x = n[t.dataset.x];
      hapus = [...hapus, idNotif(x)].slice(-30);
      try { localStorage.setItem("notifHapus", JSON.stringify(hapus.filter((h) => !h.startsWith("Update")))); } catch (err) {}
      tampil();
    }; });
    dilihat = n.map((x) => x[0]).join();
    lonceng();
  }
  document.addEventListener("click", (e) => {
    if (e.target.closest(".judul .ikon button:first-child")) { panel.hidden = !panel.hidden; if (!panel.hidden) tampil(); }
    else if (!e.target.closest("#notif")) panel.hidden = true;
  }, true);
  new MutationObserver(lonceng).observe(judul, { childList: true });
  new MutationObserver(lonceng).observe(document.body, { childList: true });
  window.pasangLonceng = lonceng;
  setTimeout(lonceng, 800);
})();

// Tab KPI baru
(() => {
  const view = $("view-kpi"), body = $("kpiTableBody"), lama = body.closest(".card");
  const akar = document.createElement("div");
  akar.id = "kpiBaru";
  akar.innerHTML = `<div class="judul"><div><small></small><h1>Rekap KPI</h1></div><span class="ikon"><button type="button" aria-label="Notifikasi">${ikonSvg("M6 16V11a6 6 0 0112 0v5l2 2H4zM10 21h4")}</button></span></div><div class="isi"></div>`;
  view.prepend(akar);
  akar.querySelector(".ikon").append($("kpiDl"), lama.querySelector(".card-title .help-q-btn"));
  lama.style.display = "none";
  const isi = akar.querySelector(".isi");
  let buka = null, jumlah = 7;
  const PANJANG = { CT: "Cuti Tahunan", CB: "Cuti Besar", BC: "Bon Cuti Tahunan", S: "Sakit", PM: "Permisi", MK: "Mangkir" };
  const angka = (v) => String(Math.round((Number(v) || 0) * 100) / 100).replace(".", ",");
  const persen = (a, b) => (b ? (a / b) * 100 : 0);
  const warna = (p) => (p >= 80 ? "hijau" : p > 0 ? "kuning" : "merah");
  const tulis = (p) => (p >= 100 ? "100%" : p.toFixed(2).replace(".", ",") + "%");
  const aman = (v) => String(v === undefined || v === "" ? "-" : v).replace(/[&<>"]/g, (c) => "&#" + c.charCodeAt(0) + ";");
  const tgl = (k) => new Date(k + "T00:00:00");
  const bar = (p) => `<span class="bar"><i class="${warna(p)}" style="width:${Math.min(100, p)}%"></i></span>`;
  const baris = (nama, a, b) => { const p = persen(a, b); return `<span class="l"><span class="redup">${nama}</span><b>${angka(a)}/${angka(b)}</b>${bar(p)}<span class="t-${warna(p)}">${tulis(p)}</span></span>`; };
  const hero = (nama, a, b) => { const p = persen(a, b); return `<div><span class="redup">${nama}</span><strong class="t-${warna(p)}">${tulis(p)}</strong>${bar(p)}<small>${angka(a)} / ${angka(b)} jam</small></div>`; };
  const daftarJob = (k) => ((appState.jobEntries || {})[k] || []).map((r, i) =>
    `<details><summary><em>${i + 1}</em><span class="nm"><small>${aman(r.wo)}</small>${aman(String(r.item || "").toUpperCase())}</span><b>${aman(r.act)} jam</b></summary><div class="rinci"><p class="r1">${[["Sect", r.section], ["ID", r.partId], ["Pcs", r.pcs], ["Est", r.est]].map(([n, v]) => `<span><i>${n}</i> ${aman(v)}</span>`).join("")}</p><p>${[["Next", r.next], ["Ket", r.ket]].map(([n, v]) => `<span><i>${n}</i> ${aman(v)}</span>`).join("")}</p></div></details>`).join("") || '<p class="redup">Belum ada job.</p>';
  function gambar() {
    const bulan = appState.kpiView.mode === "M";
    const jangkar = appState.kpiView.anchorDate || appState.selectedDate || getTodayDateKey();
    const items = getKpiPeriodData(bulan ? "M" : "W", jangkar).items;
    let t = 0, a = 0, j = 0;
    items.forEach((it) => { t += Number(it.target) || 0; a += Number(it.aktual) || 0; j += Number(it.jobAct) || 0; });
    const d = tgl(items[0].dateKey), now = new Date();
    const label = (geser) => {
      if (!bulan) { const x = new Date(d); x.setDate(d.getDate() + 7 * geser); return "W" + minggu(`${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`); }
      const x = new Date(d.getFullYear(), d.getMonth() + geser, 1);
      return geser ? MONTHS[x.getMonth()].slice(0, 3) : `${MONTHS[x.getMonth()]} ${x.getFullYear()}`;
    };
    akar.querySelector(".judul small").textContent = `${["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"][now.getDay()]}, ${now.getDate()} ${MONTHS[now.getMonth()]}`;
    const tampil = bulan ? items.slice(0, jumlah) : items;
    isi.innerHTML = `<div class="mode"><button type="button" data-m="W" class="${bulan ? "" : "on"}">Minggu</button><button type="button" data-m="M" class="${bulan ? "on" : ""}">Bulan</button></div>
      <div class="geser"><button type="button" class="bulat" data-g="Prev" aria-label="Sebelumnya">${ikonSvg("M15 5l-7 7 7 7", 3.5)}</button><span class="redup">${label(-1)}</span><b>${label(0)}</b><span class="redup">${label(1)}</span><button type="button" class="bulat" data-g="Next" aria-label="Berikutnya">${ikonSvg("M9 5l7 7-7 7", 3.5)}</button></div>
      <div class="duo2">${hero("Absensi", a, t)}${hero("Job", j, a)}</div>` +
      tampil.map((it) => {
        const k = it.dateKey, hari = tgl(k), st = statCell(k).replace(/<[^>]+>/g, ""), ada = Number(it.aktual) || Number(it.jobAct);
        const nama = HARI3[hari.getDay()];
        if (!ada) {
          const e = appState.entries[k];
          const teks = st === "-" ? "Belum diisi" : PANJANG[e && e.leaveType === "BC" ? "BC" : st] || st;
          return `<div class="tipis ${st === "OFF" ? "libur" : ""}"><span>${hari.getDate()} ${nama}</span><span>${teks}</span></div>`;
        }
        return `<div class="hari ${buka === k ? "terbuka" : ""}"><button type="button" data-k="${k}"><span class="tg">${hari.getDate()}<small>${nama}</small></span><span>${baris("Absensi", Number(it.aktual) || 0, Number(it.target) || 0)}${baris("Job", Number(it.jobAct) || 0, Number(it.aktual) || 0)}</span></button>${buka === k ? `<div class="jobs">${daftarJob(k)}</div>` : ""}</div>`;
      }).join("") +
      (bulan ? `<button type="button" class="buka" aria-label="${jumlah >= items.length ? "Ringkas" : "Tampilkan 7 hari lagi"}">${ikonSvg(jumlah >= items.length ? "M5 15l7-7 7 7" : "M5 9l7 7 7-7", 3.5)}</button>` : "");
  }
  const HARI3 = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
  isi.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.m) { jumlah = 7; $(`kpiMode${b.dataset.m}Btn`).click(); gambar(); }
    else if (b.dataset.g) { jumlah = 7; $(`kpi${b.dataset.g}Btn`).click(); gambar(); }
    else if (b.dataset.k) { buka = buka === b.dataset.k ? null : b.dataset.k; gambar(); }
    else if (b.dataset.ke) { window.keTanggal(tgl(b.dataset.ke)); document.querySelector('.nav-btn[data-target="view-job"]').click(); }
    else if (b.classList.contains("buka")) { jumlah = b.getAttribute("aria-label") === "Ringkas" ? 7 : jumlah + 7; gambar(); }
  });
  new MutationObserver(gambar).observe(body, { childList: true });
  document.querySelector('.nav-btn[data-target="view-kpi"]').addEventListener("click", () => setTimeout(() => { gambar(); window.pasangLonceng(); }, 0));
  gambar();
})();
