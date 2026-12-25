// Gaya baru: ringkasan minggu, strip tanggal, tab Upah
(() => {
  const el = (tag, cls, html) => { const n = document.createElement(tag); n.className = cls; n.innerHTML = html || ""; return n; };
  const angka = (v) => String(Math.round(v * 100) / 100).replace(".", ",");
  const view = $("view-calendar"), grid = $("calGrid"), kartu = grid.closest(".card");
  const hero = el("div", "hero");
  view.prepend(hero);
  let sebulan = false;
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
    hero.innerHTML = `<div><small>Jam kerja minggu ini</small><p><b>${angka(aktual)}</b> / ${angka(target)} jam</p><small>Lembur +${angka(lembur)} jam</small></div><div class="ring" style="--p:${Math.min(pct, 100)}"><span>${pct}%</span></div>`;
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
  const judul = el("judul"), atas = el("atas"), strip = el("strip"), hariIni = el("harini");
  view.prepend(judul);
  hero.after(atas, strip);
  kartu.after(hariIni);
  let sebulan = false;
  const nilai = (k) => {
    const s = statCell(k).replace(/<[^>]+>/g, "");
    if (s === "OT" || s === "PA") { const h = evaluateEntry(appState.entries[k], k).pureHours; return [(h > 0 ? "+" : "") + String(h).replace(".", ","), h > 0 ? "plus" : "minus"]; }
    return [s === "-" ? "–" : s, s === "OFF" ? "minus" : "info"];
  };
  function gambar() {
    const now = new Date(), sel = new Date((appState.selectedDate || kunci(now)) + "T00:00:00");
    judul.innerHTML = `<small>${HARI[now.getDay()]}, ${now.getDate()} ${MONTHS[now.getMonth()]}</small><h1>Absensi</h1>`;
    atas.innerHTML = `<b>${MONTHS[sel.getMonth()]} ${sel.getFullYear()}</b><button type="button">${sebulan ? "Seminggu ‹" : "Sebulan ›"}</button>`;
    atas.lastChild.onclick = () => { sebulan = !sebulan; gambar(); };
    kartu.style.display = sebulan ? "" : "none";
    strip.style.display = sebulan ? "none" : "";
    strip.textContent = "";
    const senin = new Date(sel);
    senin.setDate(sel.getDate() - ((sel.getDay() + 6) % 7));
    for (let i = 0; i < 7; i++) {
      const d = new Date(senin);
      d.setDate(senin.getDate() + i);
      const k = kunci(d), [t, c] = nilai(k), b = document.createElement("button");
      b.type = "button";
      b.className = k === kunci(sel) ? "on" : "";
      b.innerHTML = `<small>${HARI[d.getDay()].slice(0, 3)}</small><b>${d.getDate()}</b><em class="${c}">${t}</em>`;
      b.disabled = d.getMonth() !== sel.getMonth();
      b.onclick = () => { const cell = [...grid.children].find((x) => parseInt(x.textContent, 10) === d.getDate()); if (cell) cell.click(); };
      strip.append(b);
    }
    const k = kunci(sel), [t, c] = nilai(k);
    const info = $("jamKerjaSummaryBadge").textContent.replace(/[()]/g, "").split("•").slice(1).join(" ·").trim();
    hariIni.innerHTML = `<div class="baris"><div><b>${HARI[sel.getDay()]}, ${sel.getDate()} ${MONTHS[sel.getMonth()].slice(0, 3)}</b><small>${info}</small></div><strong class="${c}">${/^[+-]/.test(t) ? t + " jam" : t}</strong></div><button type="button">Isi jam kerja</button>`;
    hariIni.lastChild.onclick = (e) => { e.stopPropagation(); $("toggleJamKerjaBtn").click(); };
  }
  [["toggleCalEditBtn", "Edit tanggal", "M4 20h4L19 9l-4-4L4 16z"], ["toggleCalShiftBtn", "Atur shift", "M12 7v5l3 2M12 3a9 9 0 100 18 9 9 0 000-18z"], ["toggleCalCutiBtn", "Cuti", "M12 3v2M12 19v2M3 12h2M19 12h2M12 8a4 4 0 100 8 4 4 0 000-8z"]].forEach(([id, nama, path]) => {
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
