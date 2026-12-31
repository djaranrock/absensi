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
    judul.innerHTML = `<div><small>${HARI[now.getDay()]}, ${now.getDate()} ${MONTHS[now.getMonth()]}</small><h1>Absensi</h1></div><span class="ikon"><button type="button" aria-label="Notifikasi (segera)">${svg("M6 16V11a6 6 0 0112 0v5l2 2H4zM10 21h4")}</button><button type="button" aria-label="Ganti tema">${window.ikonTema()}</button></span>`;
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
    tata(k, sel, rentang, shift, stat);
  }
  // R3: kalender mingguan = tombol input di kiri, info di kanan
  const dua = el("duaKolom"), kiri = el("kiri"), kanan = el("kanan");
  const tJam = document.createElement("button");
  tJam.type = "button"; tJam.id = "tombolJam";
  tJam.innerHTML = `<div class="ubin">${svg("M12 7v5l3 2M12 3a9 9 0 100 18 9 9 0 000-18z")}<span>Jam kerja</span></div>`;
  tJam.onclick = (ev) => { ev.stopPropagation(); $("toggleJamKerjaBtn").click(); };
  dua.append(kiri, kanan);
  hariIni.before(dua);
  function tata(k, sel, rentang, shift, stat) {
    const minggu = !sebulan, grid4 = $("tombol4"), tombol = ["toggleCalShiftBtn", "toggleCalEditBtn", "toggleCalCutiBtn"].map($);
    view.classList.toggle("mingguan", minggu);
    view.classList.toggle("bulanan", !minggu);
    if (tombol[0].parentElement !== kiri) kiri.append(tJam, ...tombol);
    const e = appState.entries[k], turun = ensureCutiData().turunDate || "";
    const aman = (v) => String(v).replace(/[&<>"]/g, (c) => "&#" + c.charCodeAt(0) + ";");
    const jam = ($("jamKerjaScheduleInfo").textContent.match(/\d{2}:\d{2}\s*[–-]\s*\d{2}:\d{2}/) || ["–"])[0];
    const ct = computeCutiCycleTimeline(k).cycleRemaining, cb = computeCutiBesarStatus(k);
    const tgl = `${(sebulan ? HARI[sel.getDay()].slice(0, 3) : HARI[sel.getDay()])}, ${sel.getDate()} ${MONTHS[sel.getMonth()].slice(0, 3)}`;
    const angkaJam = nilai(k)[0], regu = { SHIFT_A: "Shift A", SHIFT_B: "Shift B" }[(appState.shiftPlanner || {}).appliedLabel] || "Non Shift";
    const meta = (appState.dateMeta || {})[k] || {};
    const libur = HOLIDAYS_ID[k] ? (/cuti bersama/i.test(HOLIDAYS_ID[k]) ? "Cuti Bersama" : "Libur Nasional") : "";
    const izin = { CT: "Cuti Tahunan", CB: "Cuti Besar", BC: "Bon Cuti", S: "Sakit", PM: "Permisi", MK: "Mangkir" }[stat];
    const hari = libur || (merah(k) || stat === "OFF" ? "OFF" : "Workday");
    const isiJam = rentang !== "–" ? rentang : izin || (stat === "OFF" ? (e ? "Masuk hari libur" : libur || "Libur") : "Belum diisi");
    const batang = (nama, sisa, jatah, ada) => `<div><div class="br"><b>${nama}</b><span>${ada ? `<b class="angka">${sisa}</b> / ${jatah} hari` : "belum diisi"}</span></div><div class="btg"><i style="width:${ada && jatah > 0 ? Math.max(0, Math.min(100, (sisa / jatah) * 100)) : 0}%"></i></div></div>`;
    const siklus = computeCutiCycleTimeline(k);
    kanan.innerHTML = `<div class="info kJam"><b class="jdl">${tgl}</b><div class="besar">${isiJam}</div><div class="br">${stat === "-" ? "<span></span>" : `<i class="pil ${stat}">${stat}</i>`}${/^[+-]\d/.test(angkaJam) ? `<b class="${angkaJam[0] === "-" ? "kurang" : "lebih"}">${angkaJam} jam</b>` : ""}</div></div>
      <div class="info kShift"><div class="br"><b class="jdl">${regu}</b>${shift ? `<i class="pil ${shift}">${shift}</i>` : ""}</div><div class="besar">${jam === "–" && stat === "OFF" ? "Libur" : jam}</div><div></div></div>
      <div class="info kTgl"><b class="jdl">${meta.note ? aman(meta.note) : hari}</b><small>${meta.note ? hari : HOLIDAYS_ID[k] ? aman(HOLIDAYS_ID[k]) : e && e.note ? aman(e.note) : Object.keys(HOLIDAYS_ID).some((t) => t.startsWith(`${sel.getFullYear()}-`)) ? "Belum ada catatan" : `Libur nasional ${sel.getFullYear()} belum ada`}</small></div>
      <div class="info kCuti">${batang(`CT ${getCutiCycleYearForDateKey(k, turun)}`, ct, Math.max(12, siklus.cycleQuota), true)}${batang("CB", cb.sisa, 15, Boolean(cb.turun))}</div>`;
    const nav = document.querySelector('.nav-btn[data-target="view-calendar"]').getBoundingClientRect();
    if (!nav.width || !view.offsetWidth) return; // tab lain sedang dibuka: jangan diukur
    const sisa = document.querySelector(".bottom-nav").getBoundingClientRect().top - (dua.getBoundingClientRect().top + scrollY) - 8;
    dua.style.marginLeft = "0";
    if (!minggu) { dua.style.gridTemplateColumns = ""; dua.style.height = `${Math.max(164, Math.min(sisa, 200))}px`; return; }
    dua.style.height = `${Math.max(250, sisa)}px`;
    dua.style.gridTemplateColumns = `${nav.width}px minmax(0,1fr)`;
    dua.style.marginLeft = `${nav.left - dua.getBoundingClientRect().left}px`;
  }
  [["toggleCalEditBtn", "Edit tanggal", "M4 20h4L19 9l-4-4L4 16z"], ["toggleCalShiftBtn", "Atur shift", "M4 8h13l-3-3M20 16H7l3 3"], ["toggleCalCutiBtn", "Cuti", "M3 11a9 9 0 0118 0zM12 11v9M7 20h10"]].forEach(([id, nama, path]) => {
    const u = el("ubin");
    u.innerHTML = `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2"><path d="${path}"/></svg><span>${nama}</span>`;
    $(id).append(u);
  });
  let antre = 0;
  const jadwal = () => { cancelAnimationFrame(antre); antre = requestAnimationFrame(gambar); };
  new MutationObserver(jadwal).observe(grid, { childList: true, subtree: true });
  // ukuran layar berubah: hitung ulang (kecuali karena keyboard muncul)
  addEventListener("resize", () => { if (!/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) jadwal(); });
  new MutationObserver(jadwal).observe($("jamKerjaSummaryBadge"), { childList: true, characterData: true, subtree: true });
  // balik ke tab Absensi: ukur ulang
  let lebar = 0;
  new ResizeObserver(([x]) => { if (x.contentRect.width !== lebar) { lebar = x.contentRect.width; jadwal(); } }).observe(view);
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
    // pengingat libur nasional: mulai 15 September, hilang sendiri kalau daftarnya sudah diisi
    const thn = now.getFullYear(), sudahAda = (y) => Object.keys(HOLIDAYS_ID).some((k) => k.startsWith(`${y}-`));
    const cari = !sudahAda(thn) ? thn : now >= new Date(thn, 8, 15) && !sudahAda(thn + 1) ? thn + 1 : 0;
    if (cari) hasil.push([`Libur nasional ${cari} belum ada`, "Cari SKB 3 Menteri, lalu update aplikasi.", "Oke", () => {}]);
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
  let buka = null, hal = 0;
  const PANJANG = { CT: "Cuti Tahunan", CB: "Cuti Besar", BC: "Bon Cuti", S: "Sakit", PM: "Permisi", MK: "Mangkir" };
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
    `<details><summary><em>${i + 1}</em><span class="nm"><small>${aman(r.wo)}</small>${aman(String(r.item || "").toUpperCase())}</span><b>${aman(r.act)} jam</b></summary><div class="rinci"><span class="sc"><i>Sect</i> ${aman(r.section)}</span><span><i>ID</i> ${aman(r.partId)}</span><span><i>Pcs</i> ${aman(r.pcs)}</span><span><i>Est</i> ${aman(r.est)}</span><span><i>Next</i> ${aman(r.next)}</span><span class="kt"><i>Ket</i> ${aman(r.ket)}</span></div></details>`).join("") || '<p class="redup">Belum ada job.</p>';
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
    const tampil = bulan ? items.slice(hal * 7, hal * 7 + 7) : items;
    const akhir = Math.ceil(items.length / 7) - 1;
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
      (bulan ? `<div class="halaman"><button type="button" data-h="-1" aria-label="7 hari sebelumnya" ${hal ? "" : "disabled"}>${ikonSvg("M5 15l7-7 7 7", 3.5)}</button><b>${tgl(tampil[0].dateKey).getDate()} – ${tgl(tampil[tampil.length - 1].dateKey).getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}</b><button type="button" data-h="1" aria-label="7 hari berikutnya" ${hal < akhir ? "" : "disabled"}>${ikonSvg("M5 9l7 7 7-7", 3.5)}</button></div>` : "");
  }
  window.buildStandaloneKpiHtml = (mode) => {
    const data = getKpiPeriodData(mode, appState.kpiView.anchorDate || appState.selectedDate || getTodayDateKey());
    const items = data.items;
    let t = 0, a = 0, j = 0;
    items.forEach((it) => { t += Number(it.target) || 0; a += Number(it.aktual) || 0; j += Number(it.jobAct) || 0; });
    const awal = tgl(items[0].dateKey), ujung = tgl(items[items.length - 1].dateKey);
    const pendek = (x) => `${x.getDate()} ${MONTHS[x.getMonth()].slice(0, 3)}`;
    const periode = mode === "M" ? `${MONTHS[awal.getMonth()]} ${awal.getFullYear()}` : `W${minggu(items[0].dateKey)} · ${pendek(awal)} – ${pendek(ujung)} ${ujung.getFullYear()}`;
    const kartu = items.map((it) => {
      const k = it.dateKey, x = tgl(k), st = statCell(k).replace(/<[^>]+>/g, ""), e = appState.entries[k];
      if (!(Number(it.aktual) || Number(it.jobAct))) {
        const teks = st === "-" ? "Belum diisi" : PANJANG[e && e.leaveType === "BC" ? "BC" : st] || st;
        return `<div class="h tipis ${st === "OFF" ? "libur" : ""}"><span>${x.getDate()} ${HARI3[x.getDay()]}</span><span>${teks}</span></div>`;
      }
      return `<details class="h hari"><summary><span class="tg">${x.getDate()}<small>${HARI3[x.getDay()]}</small></span><span>${baris("Absensi", Number(it.aktual) || 0, Number(it.target) || 0)}${baris("Job", Number(it.jobAct) || 0, Number(it.aktual) || 0)}</span></summary><div class="jobs">${daftarJob(k)}</div></details>`;
    }).join("");
    const css = `*{box-sizing:border-box}body{margin:0 auto;max-width:480px;padding:20px 12px;background:#080c16;color:#eef2fa;font-family:system-ui,sans-serif}h1{margin:0;font-size:26px}p{margin:4px 0}small{display:block}.redup{color:#9aa8c0}.duo2{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:12px 0}.duo2>div,.hari,.tipis{background:#131c30;border-radius:18px}.duo2>div{padding:12px}.duo2 span,.duo2 strong{display:block}.duo2 strong{font-size:25px}.bar{display:block;height:6px;border-radius:3px;background:#ffffff1a;overflow:hidden;margin:2px 0}.bar i{display:block;height:100%}.hijau{background:#4ade80}.kuning{background:#fbbf24}.merah{background:#fb7185}.t-hijau{color:#4ade80}.t-kuning{color:#fbbf24}.t-merah{color:#fb7185}.h{margin-bottom:6px}summary{list-style:none;cursor:pointer}summary::-webkit-details-marker{display:none}.hari>summary{display:grid;grid-template-columns:36px 1fr;gap:8px;padding:9px 10px;align-items:center}.hari[open]{outline:1px solid #38bdf8}.tg{font-size:20px;font-weight:800;text-align:center}.tg small{font-size:11px;font-weight:400;color:#9aa8c0}.l{display:grid;grid-template-columns:48px 62px 1fr 50px;gap:6px;align-items:center;font-size:12px;line-height:1.8}.l>span:last-child{text-align:right}.tipis{display:flex;justify-content:space-between;padding:10px 14px;color:#9aa8c0;font-size:13px}.libur{background:#fb718522;color:#ff94a4}.jobs{padding:0 10px 8px;font-size:12px}.jobs details{border-top:1px solid #2a3654}.jobs summary{display:grid;grid-template-columns:20px 1fr auto;gap:8px;padding:9px 0;align-items:center}.jobs em{font-style:normal;font-weight:800;color:#38bdf8}.nm small{display:inline-block;min-width:56px;margin-right:6px;color:#9aa8c0}.rinci{background:#0e1526;border-radius:12px;padding:8px 10px;margin-bottom:8px}.rinci{display:grid;grid-template-columns:max-content minmax(0,1fr) auto auto;gap:4px 8px;align-items:start}.rinci span{min-width:0;overflow-wrap:anywhere}.rinci .kt{grid-column:2 / -1}.rinci .sc::after{content:"Sect Cylindrical Grinding";display:block;height:0;overflow:hidden;visibility:hidden}.rinci span{display:flex;gap:4px}.rinci .sc{display:grid;grid-template-columns:auto auto;justify-content:start;column-gap:4px}.rinci .sc::after{grid-column:1 / -1}.rinci i{flex:none}.rinci .sc{display:block;white-space:nowrap}.rinci .sc i{margin-right:4px}.rinci span{overflow-wrap:anywhere}.rinci i{font-style:normal;color:#9aa8c0;margin-right:3px}.pg{display:flex;justify-content:center;align-items:center;gap:14px;margin-top:10px}.pg button{width:64px;height:38px;border:0;border-radius:99px;background:#38bdf8;color:#06101f;font-size:20px;font-weight:800}.pg button:disabled{opacity:.3}`;
    // per bulan: tampil 7 hari per halaman; tanpa JavaScript semua tetap terlihat
    const pager = mode === "M" ? `<div class="pg"><button id="n" aria-label="Sebelumnya">⌃</button><b id="l"></b><button id="m" aria-label="Berikutnya">⌄</button></div><script>var c=document.querySelectorAll(".h"),p=0,z=Math.ceil(c.length/7)-1;function g(){c.forEach(function(x,i){x.style.display=Math.floor(i/7)===p?"":"none"});l.textContent=(p*7+1)+" – "+Math.min(c.length,p*7+7);n.disabled=!p;m.disabled=p===z}n.onclick=function(){p--;g()};m.onclick=function(){p++;g()};g()<\/script>` : "";
    return `<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Rekap KPI ${periode}</title><style>${css}</style></head><body><h1>Rekap KPI</h1><p class="redup">${periode}</p><div class="duo2">${hero("Absensi", a, t)}${hero("Job", j, a)}</div>${kartu}${pager}</body></html>`;
  };
  const HARI3 = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
  isi.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.m) { hal = 0; $(`kpiMode${b.dataset.m}Btn`).click(); gambar(); }
    else if (b.dataset.g) { hal = 0; $(`kpi${b.dataset.g}Btn`).click(); gambar(); }
    else if (b.dataset.k) { buka = buka === b.dataset.k ? null : b.dataset.k; gambar(); }
    else if (b.dataset.ke) { window.keTanggal(tgl(b.dataset.ke)); document.querySelector('.nav-btn[data-target="view-job"]').click(); }
    else if (b.dataset.h) { hal += Number(b.dataset.h); buka = null; gambar(); }
  });
  new MutationObserver(gambar).observe(body, { childList: true });
  document.querySelector('.nav-btn[data-target="view-kpi"]').addEventListener("click", () => setTimeout(() => { gambar(); window.pasangLonceng(); }, 0));
  gambar();
})();

// Tab Job baru
(() => {
  const view = $("view-job"), list = $("job434List"), lama = $("job434BtnInput").closest(".card");
  const el = (c, h) => { const n = document.createElement("div"); n.className = c; n.innerHTML = h || ""; return n; };
  const angka = (v) => String(Math.round((v || 0) * 100) / 100).replace(".", ",");
  const nilai = (v) => parseFloat(String(v || "").replace(",", ".")) || 0;
  const aman = (v) => String(v).replace(/[&<>"]/g, (c) => "&#" + c.charCodeAt(0) + ";");
  const ikon = (p) => `<svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${p}"/></svg>`;
  const tanya = "M8 8.5a4 4 0 117 2.6c-1.500 1.100-3 1.900-3 3.900M12 20h.01";
  const judul = el("judul", `<div><small></small><h1>Job</h1></div><span class="ikon"><button type="button" aria-label="Notifikasi">${ikon("M6 16V11a6 6 0 0112 0v5l2 2H4zM10 21h4")}</button><button type="button" class="cari" aria-label="Cari job">${ikon("M11 4a7 7 0 100 14 7 7 0 000-14zM16 16l5 5")}</button></span>`);
  const geser = el("geser tgl"), total = el("total");
  const help = lama.querySelector(".help-q-btn");
  judul.querySelector(".ikon").append(help);
  [help, document.querySelector("#kpiBaru .help-q-btn")].forEach((h) => { h.innerHTML = ikon(tanya); });
  const dock = $("jobSearchDock"), cari = $("jobSearchInput");
  judul.querySelector(".cari").onclick = () => {
    const buka = view.classList.toggle("mencari");
    if (buka) cari.focus();
    else { cari.value = ""; cari.dispatchEvent(new Event("input", { bubbles: true })); $("jobSearchBtn").click(); renderJobView(); }
  };
  const pilih = $("job434DateNative");
  geser.innerHTML = `<button type="button" class="bulat" aria-label="Tanggal sebelumnya">${ikon("M15 5l-7 7 7 7")}</button><span class="redup"></span><label><b></b></label><span class="redup"></span><button type="button" class="bulat" aria-label="Tanggal berikutnya">${ikon("M9 5l7 7-7 7")}</button>`;
  geser.querySelector("label").append(pilih);
  const hari = () => new Date((appState.jobSelectedDate || getTodayDateKey()) + "T00:00:00");
  geser.querySelectorAll(".bulat").forEach((t, i) => { t.onclick = () => {
    const d = hari(); d.setDate(d.getDate() + (i ? 1 : -1));
    appState.jobSelectedDate = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    saveState(); renderJobView();
  }; });
  pilih.onclick = () => { try { pilih.showPicker(); } catch (err) {} };
  const blok = el("blok");
  view.prepend(judul, geser, total, blok);
  const tambah = $("job434BtnInput");
  tambah.innerHTML = ikon("M12 5v14M5 12h14");
  tambah.setAttribute("aria-label", "Tambah job");
  help.before(tambah);
  lama.style.display = "none";
  function isi() {
    const k = appState.jobSelectedDate || getTodayDateKey(), d = hari(), now = new Date();
    const rows = (appState.jobEntries || {})[k] || [];
    let act = 0; const bagian = {};
    rows.forEach((r) => { const v = nilai(r.act); act += v; if (v) bagian[r.section || "Lainnya"] = (bagian[r.section || "Lainnya"] || 0) + v; });
    const maks = Number(calcAttendanceKpiForDate(k).aktual) || 0, bebas = getJobSectionsSummaryForDate(k).isUnlocked;
    // hari cuti/izin/libur tanpa jam kerja: daftar job dikunci
    const st = statCell(k).replace(/<[^>]+>/g, ""), e = appState.entries[k];
    const nama = { BC: "Bon Cuti", CT: "Cuti Tahunan", CB: "Cuti Besar", S: "Sakit", PM: "Permisi", MK: "Mangkir", OFF: "OFF" };
    const kunciHari = maks <= 0 && Boolean(nama[st]);
    view.classList.toggle("terkunci", kunciHari);
    blok.innerHTML = kunciHari ? `<b>${e && e.leaveType === "BC" ? "Bon Cuti Tahunan" : nama[st]}</b><span>${aman(HOLIDAYS_ID[k] || "")}</span><small>Job dikunci${rows.length ? ` · ${rows.length} job tersimpan` : ""}</small>` : "";
    const p = maks ? (act / maks) * 100 : 0, w = p >= 80 ? "hijau" : p > 0 ? "kuning" : "merah";
    judul.querySelector("small").textContent = `${["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"][now.getDay()]}, ${now.getDate()} ${MONTHS[now.getMonth()]}`;
    const [lalu, depan] = geser.querySelectorAll("span.redup");
    const x = new Date(d); x.setDate(d.getDate() - 1); lalu.textContent = x.getDate(); x.setDate(x.getDate() + 2); depan.textContent = x.getDate();
    geser.querySelector("b").textContent = `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)} ▾`;
    const urut = Object.entries(bagian).sort((m, n) => n[1] - m[1]);
    total.innerHTML = `<div class="atasT"><span class="redup">Total jam</span><span class="redup">${$("jobQuotaBadge").textContent} job</span></div><strong class="t-${w}">${angka(act)} <small>/ ${angka(maks)} jam${bebas ? ' <span class="takhingga">∞</span>' : ""}</small></strong><span class="bar"><i class="${w}" style="width:${Math.min(100, p)}%"></i></span>` +
      urut.map(([n, v]) => `<div class="sek"><span>${aman(n)}</span><span class="bar"><i style="width:${(v / urut[0][1]) * 100}%"></i></span><span>${angka(v)} jam</span></div>`).join("");
  }
  window.pesanSimpan = () => {
    const n = el("tersimpan", "✓ Tersimpan");
    document.body.append(n);
    setTimeout(() => n.remove(), 1500);
  };
  function rapikan() {
    list.querySelectorAll(".job434-body:not(.rapi)").forEach((body) => {
      body.classList.add("rapi");
      const f = {};
      body.querySelectorAll("[data-field]").forEach((inp) => {
        const l = document.createElement("label"), t = inp.previousElementSibling;
        l.className = "f-" + inp.dataset.field;
        if (t) { if (inp.dataset.field === "partId") t.textContent = "Part ID"; l.append(t); }
        l.append(inp);
        f[inp.dataset.field] = l;
      });
      body.textContent = "";
      ["section", "pcs", "est", "act", "partId", "next", "ket"].forEach((n) => f[n] && body.append(f[n]));
      const kartu = body.closest(".job434-card"), chev = kartu.querySelector(".job434-chev");
      const tombol = (cls, label, path, aksi) => {
        const t = document.createElement("button");
        t.type = "button"; t.className = "aksi " + cls; t.setAttribute("aria-label", label); t.innerHTML = ikon(path);
        t.onclick = (ev) => { ev.stopPropagation(); aksi(t); };
        chev.before(t);
      };
      tombol("ok", "Simpan", "M5 12l5 5 9-10", (t) => {
        if (document.activeElement) document.activeElement.blur();
        saveState(); isi(); window.pesanSimpan();
      });
      tombol("buang", "Hapus job", "M6 6l12 12M18 6L6 18", () => {
        if (body.querySelector(".yakin")) return;
        const y = document.createElement("div");
        y.className = "yakin";
        y.innerHTML = `<p>Hapus job ini?</p><button type="button">Ya</button><button type="button">Tidak</button>`;
        const [ya, tidak] = y.querySelectorAll("button");
        tidak.onclick = () => y.remove();
        ya.onclick = () => {
          const k = kartu.dataset.jobDate || appState.jobSelectedDate || getTodayDateKey();
          appState.jobEntries[k] = (appState.jobEntries[k] || []).filter((r) => String(r.id) !== kartu.dataset.jobId);
          saveState(); renderJobView();
        };
        body.append(y);
      });
    });
    isi();
  }
  new MutationObserver(rapikan).observe(list, { childList: true });
  new MutationObserver(isi).observe($("jobMaxHoursBox"), { childList: true, characterData: true, subtree: true });
  list.addEventListener("input", (e) => {
    if (e.target.dataset.field === "act") { const b = e.target.closest(".job434-body"); const n = b && b.parentElement.querySelector(".job434-jam"); if (n) n.textContent = (e.target.value || "0") + " jam"; }
    setTimeout(isi, 0);
  });
  document.querySelector('.nav-btn[data-target="view-job"]').addEventListener("click", () => setTimeout(() => { rapikan(); window.pasangLonceng(); }, 0));
  rapikan();
})();

// Tab Upah baru + PIN
(() => {
  const view = $("view-slip"), info = $("view-info");
  const el = (c, h) => { const n = document.createElement("div"); n.className = c; n.innerHTML = h || ""; return n; };
  const bisaSamar = window.CSS && CSS.supports("-webkit-text-security", "disc");
  const isianPin = (extra = "") => `<input ${bisaSamar ? 'type="text" class="samar"' : 'type="password"'} inputmode="numeric" maxlength="4" autocomplete="off" spellcheck="false" aria-label="PIN"${extra}>`;
  const pinMati = () => { try { return localStorage.getItem("pinUpahOff") === "1"; } catch (err) { return false; } };
  const pin = () => { try { return localStorage.getItem("pinUpah") || ""; } catch (err) { return ""; } };
  const ikon = (p) => window.ikonSvg(p);
  const mataPath = "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 100 6 3 3 0 000-6z";
  const judul = el("judul", `<div><small></small><h1>Upah</h1></div><span class="ikon"><button type="button" aria-label="Notifikasi">${ikon("M6 16V11a6 6 0 0112 0v5l2 2H4zM10 21h4")}</button><button type="button" class="mata2" aria-label="Lihat gaji">${ikon(mataPath)}</button><button type="button" class="atur2" aria-label="Atur nominal">${ikon("M4 7h10M18 7h2M4 17h4M12 17h8M16 5v4M10 15v4")}</button></span>`);
  const tabs = view.querySelector(".period-tabs"), ringkasan = view.querySelector(".slip-summary-box");
  const kolom = view.querySelector(".slip-grid-2col"), rincian = kolom.closest(".card");
  const atur = $("saveCfgBtn").closest(".card"), logKartu = $("periodLogList").closest(".card");
  const help = atur.querySelector(".help-q-btn") || rincian.querySelector(".help-q-btn");
  if (help) { help.innerHTML = ikon("M8 8.5a4 4 0 117 2.6c-1.5 1.1-3 1.9-3 3.9M12 20h.01"); judul.querySelector(".ikon").append(help); }
  tabs.querySelectorAll(".period-tab").forEach((t) => { t.textContent = t.textContent.replace("Periode ", ""); });
  const geser = el("geser bln");
  const log = document.createElement("details");
  log.className = "lipat";
  log.innerHTML = "<summary><b>Log harian</b></summary>";
  log.append(logKartu);
  const pop = el("nominal");
  pop.hidden = true;
  const tutupPop = document.createElement("button");
  tutupPop.type = "button"; tutupPop.className = "tutupPop"; tutupPop.textContent = "✕ Tutup";
  tutupPop.onclick = () => { pop.hidden = true; };
  pop.append(tutupPop, atur);
  view.prepend(judul, geser, tabs, ringkasan, rincian, log);
  view.append(pop);
  view.classList.add("sembunyi");

  function bulan() {
    const bln = $("monthSelect"), thn = $("yearSelect"), m = appState.month, y = appState.year, now = new Date();
    judul.querySelector("small").textContent = `${["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"][now.getDay()]}, ${now.getDate()} ${MONTHS[now.getMonth()]}`;
    const singkat = (i) => MONTHS[(m + i + 12) % 12].slice(0, 3);
    geser.innerHTML = `<button type="button" class="bulat" aria-label="Bulan sebelumnya">${ikon("M15 5l-7 7 7 7")}</button><span class="redup">${singkat(-1)}</span><label><b>${MONTHS[m].slice(0, 3)} ${y} ▾</b><select aria-label="Pilih bulan">${[...thn.options].map((o) => MONTHS.map((n, i) => `<option value="${o.value}-${i}" ${Number(o.value) === y && i === m ? "selected" : ""}>${n} ${o.value}</option>`).join("")).join("")}</select></label><span class="redup">${singkat(1)}</span><button type="button" class="bulat" aria-label="Bulan berikutnya">${ikon("M9 5l7 7-7 7")}</button>`;
    const ke = (yy, mm) => {
      const d = new Date(yy, mm, 1);
      if (![...thn.options].some((o) => Number(o.value) === d.getFullYear())) return;
      thn.value = String(d.getFullYear()); thn.dispatchEvent(new Event("change", { bubbles: true }));
      bln.selectedIndex = d.getMonth(); bln.dispatchEvent(new Event("change", { bubbles: true }));
      bulan();
    };
    const [kiri, kanan] = geser.querySelectorAll(".bulat");
    kiri.onclick = () => ke(y, m - 1);
    kanan.onclick = () => ke(y, m + 1);
    geser.querySelector("select").onchange = (e) => { const [yy, mm] = e.target.value.split("-").map(Number); ke(yy, mm); };
  }

  const kunci = () => { view.classList.add("sembunyi"); pop.hidden = true; document.querySelectorAll(".tanyaPin").forEach((n) => n.remove()); };
  function kotak(html) {
    const n = el("tanyaPin", `<div>${html}</div>`);
    document.body.append(n);
    n.addEventListener("click", (e) => { if (e.target === n) n.remove(); });
    n.addEventListener("touchstart", (e) => e.stopPropagation());
    return n;
  }
  // jalankan aksi setelah PIN benar; belum ada PIN = tawarkan bikin dulu
  function denganPin(aksi) {
    if (pin() && pinMati()) { aksi(); return; }
    if (!pin()) {
      const n = kotak(`<p>Set PIN dulu?</p><button type="button" class="utama">Set PIN</button><button type="button">Nanti aja</button>`);
      const [ya, nanti] = n.querySelectorAll("button");
      ya.onclick = () => { n.remove(); balik = true; document.querySelector('.nav-btn[data-target="view-info"]').click(); setTimeout(() => { kartuPin.open = true; isian.focus(); kartuPin.scrollIntoView({ block: "center" }); }, 100); };
      nanti.onclick = () => { n.remove(); aksi(); };
      return;
    }
    const n = kotak(`<p>Masukin PIN</p>${isianPin()}<small></small>`);
    const inp = n.querySelector("input");
    inp.focus();
    inp.oninput = () => {
      if (inp.value.length < 4) return;
      if (inp.value === pin()) { n.remove(); aksi(); }
      else { inp.value = ""; n.querySelector("small").textContent = "PIN salah"; }
    };
  }
  judul.querySelector(".mata2").onclick = () => {
    if (!view.classList.contains("sembunyi")) { view.classList.add("sembunyi"); return; }
    denganPin(() => view.classList.remove("sembunyi"));
  };
  judul.querySelector(".atur2").onclick = () => denganPin(() => { pop.hidden = false; });

  // Kartu PIN di tab Info
  let balik = false;
  const kartuPin = document.createElement("details");
  kartuPin.className = "card kartuPin";
  kartuPin.innerHTML = `<summary><b>Set PIN</b></summary><div class="baris">${isianPin(' placeholder="••••"')}<button type="button" class="intip" aria-label="Lihat PIN">${ikon(mataPath)}</button><button type="button" class="utama">Simpan</button></div><p role="status"></p><button type="button" class="saklarPin" role="switch"><span>Pakai PIN</span><i></i></button>`;
  info.prepend(kartuPin);
  const isian = kartuPin.querySelector("input"), status = kartuPin.querySelector("p"), saklar = kartuPin.querySelector(".saklarPin");
  const samarkan = (ya) => { if (bisaSamar) isian.classList.toggle("samar", ya); else isian.type = ya ? "password" : "text"; };
  const tulisPin = () => { isian.value = pin(); samarkan(true); status.textContent = ""; saklar.hidden = !pin(); saklar.setAttribute("aria-checked", String(!pinMati())); };
  // PIN keliatan cuma selama tombol mata dipencet
  const intip = kartuPin.querySelector(".intip");
  intip.addEventListener("pointerdown", () => samarkan(false));
  ["pointerup", "pointerleave", "pointercancel", "blur"].forEach((ev) => intip.addEventListener(ev, () => samarkan(true)));
  intip.addEventListener("contextmenu", (e) => e.preventDefault());
  isian.onfocus = () => isian.select();
  kartuPin.querySelector(".utama").onclick = () => {
    if (!/^\d{4}$/.test(isian.value)) { status.textContent = "PIN harus 4 angka"; return; }
    try { localStorage.setItem("pinUpah", isian.value); localStorage.removeItem("pinUpahOff"); } catch (err) { status.textContent = "PIN gagal disimpan"; return; }
    tulisPin(); window.pesanSimpan();
    if (balik) { balik = false; document.querySelector('.nav-btn[data-target="view-slip"]').click(); }
  };
  // Off: PIN tetap tersimpan, cuma tidak diminta
  saklar.onclick = () => {
    try { if (pinMati()) localStorage.removeItem("pinUpahOff"); else localStorage.setItem("pinUpahOff", "1"); } catch (err) { status.textContent = "Gagal disimpan"; return; }
    tulisPin();
  };
  kartuPin.ontoggle = () => { if (!kartuPin.open) tulisPin(); };
  tulisPin();

  document.querySelectorAll(".nav-btn").forEach((b) => b.addEventListener("click", () => {
    kunci(); tulisPin();
    if (b.dataset.target === "view-slip") setTimeout(() => { bulan(); window.pasangLonceng(); }, 0);
    if (b.dataset.target !== "view-info") balik = false;
  }));
  document.addEventListener("visibilitychange", () => { if (document.hidden) kunci(); });
  bulan();
})();

// Bon Cuti: pilih jatah tahun + peringatan Cuti Tahunan habis
(() => {
  const jenis = $("leaveSubTypeSelect"), status = $("outPresetSelect"), bungkus = $("bcYearWrapper"), pilih = $("bcYearSelect"), panel = $("jamKerjaPanel");
  const turun = () => ensureCutiData().turunDate || "";
  const tahunSiklus = (k) => getCutiCycleYearForDateKey(k, turun());
  const sisa = (tahun) => {
    const t = turun();
    const acuan = t ? buildAnchorDateForYear(tahun, Number(t.split("-")[1]) - 1, Number(t.split("-")[2])) : `${tahun}-06-01`;
    return computeCutiCycleTimeline(acuan).cycleRemaining;
  };
  let tanggal = "";
  function isi() {
    const tampil = status.value === "cuti_sakit" && jenis.value === "BC";
    bungkus.style.display = tampil ? "flex" : "none";
    if (!tampil) { tanggal = ""; return; }
    const k = appState.selectedDate, awal = tahunSiklus(k), e = appState.entries[k];
    const tersimpan = e && e.leaveType === "BC" ? Number(e.bcYear) : 0;
    const dipilih = tanggal === k && pilih.value ? Number(pilih.value) : tersimpan || awal + 1;
    tanggal = k;
    const daftar = [awal + 1, awal + 2, awal + 3];
    if (!daftar.includes(dipilih)) daftar.unshift(dipilih);
    pilih.innerHTML = daftar.map((y) => `<option value="${y}" ${y === dipilih ? "selected" : ""}>${y} · sisa ${sisa(y)}</option>`).join("");
  }
  [jenis, status].forEach((s) => s.addEventListener("change", isi));
  new MutationObserver(() => { if (panel.classList.contains("open")) isi(); }).observe(panel, { attributes: true, attributeFilter: ["class"] });
  new MutationObserver(isi).observe($("jamKerjaSummaryBadge"), { childList: true, characterData: true, subtree: true });
  document.addEventListener("click", (ev) => {
    const simpan = ev.target.closest("#saveDayBtn");
    if (!simpan || status.value !== "cuti_sakit" || jenis.value !== "CT") return;
    const k = appState.selectedDate, e = appState.entries[k];
    const sudah = e && e.presetId === "cuti_sakit" && e.leaveType === "CT";
    if (sudah || computeCutiCycleTimeline(k).cycleRemaining > 0) return;
    ev.stopPropagation();
    if (panel.querySelector(".yakin")) return;
    const y = document.createElement("div");
    y.className = "yakin sheet-aman";
    y.innerHTML = `<p>Cuti Tahunan ${tahunSiklus(k)} Habis<br><small>Silahkan cek</small></p><button type="button">Ganti ke BC</button><button type="button">Batal</button>`;
    const [ganti, batal] = y.querySelectorAll("button");
    ganti.onclick = (x) => { x.stopPropagation(); y.remove(); jenis.value = "BC"; jenis.dispatchEvent(new Event("change", { bubbles: true })); };
    batal.onclick = (x) => { x.stopPropagation(); y.remove(); };
    panel.append(y);
  }, true);
  isi();
})();

// Pop-up Cuti
(() => {
  const tahunan = $("cutiTahunanPanel"), besar = $("cutiBesarPanel"), sheet = tahunan.parentElement, tombol = $("toggleCalCutiBtn");
  const el = (c, h) => { const n = document.createElement("div"); n.className = c; n.innerHTML = h || ""; return n; };
  sheet.classList.add("cutiPenuh", "tabT");
  const atas = el("cutiAtas"), atur = el("aturCuti");
  atur.append(tahunan, besar);
  // konfirmasi Reset ikut dibawa ke halaman ini
  sheet.append(atas, atur, $("cutiCardConfirmOverlay"));
  let tab = "T", pilih = 0, posisi = -1;
  const t = () => ensureCutiData().turunDate || "";
  const acuan = (y) => (t() ? buildAnchorDateForYear(y, Number(t().split("-")[1]) - 1, Number(t().split("-")[2])) : `${y}-06-01`);
  const tgl = (k) => formatReadableDateStr(k, true, true);
  const cutiEntri = () => Object.entries(appState.entries || {}).filter(([, e]) => e && e.presetId === "cuti_sakit").sort((a, b) => (a[0] < b[0] ? 1 : -1));
  let riwayat = [];
  // navigasi riwayat: urut dari yang paling lama; posisi -1 = belum milih
  function cari(daftar, judul) {
    riwayat = daftar.slice().reverse();
    if (posisi >= riwayat.length) posisi = -1;
    const x = riwayat[posisi], n = riwayat.length;
    const isiTengah = !n ? `<span>Belum ada cuti di ${tab === "T" ? pilih : "Cuti Besar"}.</span>`
      : x ? `<b>${tgl(x[0])}</b><small>${x[1].leaveType} · pemakaian ${posisi + 1} dari ${n}</small>`
      : `<b>${n} pemakaian</b><small>Tekan panah buat cari</small>`;
    const panah = (arah, label, path) => `<button type="button" data-cari="${arah}" aria-label="${label}" ${n ? "" : "disabled"}>${ikonSvg(path, 3)}</button>`;
    return `<div class="riwayat"><b>${judul}</b><div class="cariCuti">${panah(-1, "Cuti sebelumnya", "M15 5l-7 7 7 7")}<div>${isiTengah}</div>${panah(1, "Cuti berikutnya", "M9 5l7 7-7 7")}</div></div>`;
  }
  const kartu = (sisa, dari, judul, label, ket) => `<div class="heroCuti"><div class="hr"><div><b>${sisa}</b> / ${dari} hari tersisa</div><span>${label}</span></div><small>${judul}${ket}</small><span class="bar"><i style="width:${Math.max(0, Math.min(100, (sisa / dari) * 100))}%"></i></span></div>`;
  // form pengaturan ikut tahun yang dipilih (bukan tahun tanggal kalender)
  window.cutiAcuan = () => (sheet.classList.contains("open") && tab === "T" && pilih ? acuan(pilih) : null);
  function isiForm() {
    if (tab !== "T" || !pilih) return;
    const hak = $("cutiHakSelect"), label = document.querySelector('label[for="cutiHakSelect"]');
    label.textContent = `Hak Cuti ${pilih} (Default 12)`;
    if (document.activeElement !== hak) hak.value = String(getEffectiveHakCutiForCycleYear(pilih));
    syncHakCutiInputVisual(pilih, hak.value);
    if (!t()) return;
    const tl = computeCutiCycleTimeline(acuan(pilih));
    $("cutiTurunDisplayBox").textContent = formatReadableDateStr(tl.hasCycle ? tl.cycleStart : t(), false, false);
    $("cutiMasaBerlakuBox").textContent = `s.d. ${formatReadableDateStr(tl.hasCycle ? tl.cycleEnd : akhirBerlaku(t(), 11), false, true)}`;
  }
  const sinkronAsli = syncCutiUI;
  syncCutiUI = function (...a) { sinkronAsli.apply(this, a); if (sheet.classList.contains("open")) isiForm(); };
  function gambar() {
    const hari = getTodayDateKey(), aktif = getCutiCycleYearForDateKey(hari, t());
    if (!pilih) pilih = aktif;
    let isi = `<div class="mode"><button type="button" data-tab="T" class="${tab === "T" ? "on" : ""}">Tahunan</button><button type="button" data-tab="B" class="${tab === "B" ? "on" : ""}">Besar</button></div>`;
    if (tab === "T") {
      const info = (y) => computeCutiCycleTimeline(acuan(y));
      const sisa = info(pilih).cycleRemaining, akhir = t() ? info(pilih).cycleEnd : "";
      const dari = Math.max(12, getEffectiveHakCutiForCycleYear(pilih));
      isi += kartu(sisa, dari, `CT ${pilih}`, pilih === aktif ? "Aktif" : pilih < aktif ? "Lewat" : "Belum turun", akhir ? ` · s.d. ${tgl(akhir)}` : "");
      // 3 tahun cuti: sebelum, yang dipilih (tengah), sesudah; panah geser 1 tahun
      const tahunBtn = (y) => { const s = info(y).cycleRemaining; return `<button type="button" data-th="${y}" class="${y === pilih ? "on" : ""}">${y} <b>${s > 0 ? "+" : ""}${s}</b></button>`; };
      const geser = (arah, label, path) => `<button type="button" data-geser="${arah}" aria-label="${label}">${ikonSvg(path, 3)}</button>`;
      isi += `<div class="cariCuti navTahun">${geser(-1, "Tahun cuti sebelumnya", "M15 5l-7 7 7 7")}<div class="tahun">${[pilih - 1, pilih, pilih + 1].map(tahunBtn).join("")}</div>${geser(1, "Tahun cuti berikutnya", "M9 5l7 7-7 7")}</div>`;
      const pakai = cutiEntri().filter(([k, e]) => (e.leaveType === "BC" ? Number(e.bcYear) === pilih : e.leaveType === "CT" && getCutiCycleYearForDateKey(k, t()) === pilih));
      isi += cari(pakai, `Riwayat ${pilih}`);
    } else {
      const cb = computeCutiBesarStatus(hari);
      const label = { not_set: "Belum diisi", before_start: "Belum masuk", expired: "Lewat", exhausted: "Habis", active: "Aktif" }[cb.statusReason];
      isi += kartu(cb.turun ? cb.sisa : 0, cb.hak, "Cuti Besar", label, cb.berlaku ? ` · s.d. ${tgl(cb.berlaku)}` : "");
      isi += cari(cutiEntri().filter(([, e]) => e.leaveType === "CB"), "Riwayat");
    }
    atas.innerHTML = isi;
    isiForm();
    sheet.classList.toggle("tabT", tab === "T");
    sheet.classList.toggle("tabB", tab === "B");
  }
  atas.addEventListener("click", (ev) => {
    const b = ev.target.closest("button");
    if (!b) return;
    ev.stopPropagation();
    if (b.dataset.tab) { tab = b.dataset.tab; posisi = -1; gambar(); syncCutiUI(); }
    else if (b.dataset.th || b.dataset.geser) {
      pilih = b.dataset.th ? Number(b.dataset.th) : pilih + Number(b.dataset.geser);
      posisi = -1; gambar();
    }
    else if (b.dataset.cari && riwayat.length) {
      const arah = Number(b.dataset.cari), n = riwayat.length;
      posisi = posisi < 0 ? (arah < 0 ? n - 1 : 0) : (posisi + arah + n) % n;
      window.keTanggal(new Date(riwayat[posisi][0] + "T00:00:00"));
      gambar();
    }
  });
  atur.addEventListener("click", () => setTimeout(gambar, 100));
  atur.addEventListener("change", () => setTimeout(gambar, 100));
  $("confirmResetCutiYesBtn").addEventListener("click", () => setTimeout(gambar, 100));
  let terbuka = false;
  new MutationObserver(() => {
    const buka = sheet.classList.contains("open");
    if (buka && !terbuka) { pilih = 0; posisi = -1; gambar(); }
    else if (!buka && terbuka) sinkronAsli();
    terbuka = buka;
  }).observe(sheet, { attributes: true, attributeFilter: ["class"] });
})();

// Tab Info: kepala halaman sama seperti tab lain
(() => {
  const view = document.getElementById("view-info"), n = document.createElement("div");
  n.className = "judul";
  const d = new Date();
  n.innerHTML = `<div><small>${d.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long" })}</small><h1>Info</h1></div><span class="ikon"><button type="button" aria-label="Notifikasi">${window.ikonSvg("M6 16V11a6 6 0 0112 0v5l2 2H4zM10 21h4")}</button></span>`;
  view.prepend(n);
  window.pasangLonceng();
})();
