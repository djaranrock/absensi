// Revisi R1-R5
const $ = (id) => document.getElementById(id);
function naturalRed(k) {
  return new Date(k + "T00:00:00").getDay() === 0 || Boolean(HOLIDAYS_ID[k]) || isSaturdayNightOff(k);
}
function statCell(k) {
  let s = "-", c = "";
  const e = appState.entries[k];
  if (isNationalHolidayWeekday(k) || isCalendarOffDate(k)) [s, c] = ["OFF", "badge-off"];
  else if (e) {
    const h = evaluateEntry(e, k).pureHours;
    if (e.presetId === "cuti_sakit") {
      const t = normalizeLeaveSubType(e.leaveType);
      [s, c] = t === "BC" ? ["BC", "badge-ct"] : t === "S" ? ["S", "badge-sakit"] : t === "CB" ? ["CB", "badge-cb"] : ["CT", "badge-ct"];
    } else if (e.presetId === "permisi_mangkir") [s, c] = [e.permitType === "MANGKIR" ? "MK" : "PM", "badge-pmmk"];
    else if (e.presetId === "pulang_awal" || h < 0) [s, c] = ["PA", "badge-pa"];
    else [s, c] = h > 0 ? ["OT", "badge-ot-pos"] : ["OW", "badge-cbs"];
  }
  return `<td><span class="stat ${c}">${s}</span></td>`;
}
let kpiJobDate = null;
function showKpiJobs(k) {
  kpiJobDate = k;
  const box = $("kpiJobs");
  if (!k) { box.innerHTML = ""; return; }
  const x = (v) => String(v === undefined || v === "" ? "-" : v).replace(/[&<>"]/g, (c) => "&#" + c.charCodeAt(0) + ";");
  const rows = (appState.jobEntries && appState.jobEntries[k]) || [];
  box.innerHTML = `<h4>JOB • ${x(formatReadableDateStr(k, true, true))}</h4>` + (rows.map((r, i) =>
    `<details><summary><b>${i + 1}</b> ${x(r.wo)} · ${x(String(r.item || "").toUpperCase())}</summary><dl>` +
    [["Sect", r.section], ["ID", r.partId], ["Est", r.est], ["Act", r.act], ["Pcs", r.pcs], ["Next", r.next], ["Ket", r.ket]]
      .map(([a, b]) => `<dt>${a}</dt><dd>${x(b)}</dd>`).join("") + `</dl></details>`).join("") || "<p>Tidak ada job.</p>");
}

// R1: tombol 2x2 + pop-up bawah
(() => {
  const grid = document.createElement("div");
  grid.id = "tombol4";
  $("toggleCalEditBtn").closest(".card").after(grid);
  const back = document.createElement("div");
  back.id = "tirai";
  document.body.append(back);
  let aktif = null, terbuka = null;
  // R1: pop-up mulai dari kartu "Isi jam kerja", kalender tidak tertutup
  function atur() {
    const kartu = document.querySelector(".harini");
    if (!terbuka || !kartu) return;
    document.body.style.paddingBottom = "";
    Object.assign(terbuka.style, { left: "", right: "", zoom: "", height: "" });
    back.style.bottom = back.style.clipPath = "";
    terbuka.classList.remove("kananSaja");
    scrollTo({ top: 0, behavior: "instant" });
    const dua = document.querySelector("#view-calendar.mingguan .kanan");
    if (dua) {
      // mingguan: pop-up di space kanan, di atas bar bawah
      const r = dua.getBoundingClientRect(), bawah = document.querySelector(".bottom-nav").getBoundingClientRect().top;
      terbuka.classList.add("kananSaja");
      terbuka.style.maxHeight = "none";
      terbuka.style.left = r.left + "px"; terbuka.style.right = (innerWidth - r.right) + "px"; terbuka.style.top = r.top + "px";
      const ruang = bawah - r.top - 8, z = Math.max(0.75, Math.min(1.15, r.width / 250, ruang / (terbuka.scrollHeight + 2)));
      // isi dibesarkan / dikecilkan sedikit mengikuti tinggi space
      terbuka.style.zoom = z;
      terbuka.style.left = r.left / z + "px"; terbuka.style.right = (innerWidth - r.right) / z + "px"; terbuka.style.top = r.top / z + "px";
      terbuka.style.height = terbuka.style.maxHeight = ruang / z + "px";
      back.style.bottom = (innerHeight - bawah) + "px";
      back.style.background = "transparent";
      // lubangi tirai di kolom tombol, biar bisa langsung pindah pop-up
      const x = r.left - 2 + "px", y = r.top + "px";
      back.style.clipPath = `polygon(0 0, 100% 0, 100% 100%, ${x} 100%, ${x} ${y}, 0 ${y})`;
      return;
    }
    const ruang = innerHeight - kartu.getBoundingClientRect().top - 10, butuh = terbuka.scrollHeight + 2;
    if (butuh > ruang) {
      // layar sempit: geser halaman sedikit, paling jauh sampai tombol bulan di atas kalender
      const atas = document.querySelector("#view-calendar .atas").getBoundingClientRect().top;
      const geser = Math.max(0, Math.min(butuh - ruang, atas - 8));
      document.body.style.paddingBottom = geser + "px";
      scrollTo({ top: geser, behavior: "instant" });
    }
    const top = kartu.getBoundingClientRect().top;
    terbuka.style.top = top + "px";
    terbuka.style.maxHeight = (innerHeight - top - 10) + "px";
    back.style.background = `linear-gradient(transparent ${top}px, rgba(0,0,0,.65) ${top}px)`;
  }
  new ResizeObserver(() => requestAnimationFrame(atur)).observe($("view-calendar"));
  // isi pop-up berubah (tab, pengaturan): ukur ulang
  document.addEventListener("toggle", () => requestAnimationFrame(atur), true);
  document.addEventListener("click", (e) => { if (e.target.closest(".sheet .mode")) requestAnimationFrame(atur); });
  const daftar = [];
  // satu pop-up saja: yang baru dibuka menang, yang lama ditutup
  function cocokkan() {
    const buka = daftar.filter((d) => d.panel.classList.contains("open"));
    const baru = buka.find((d) => d.btn !== aktif) || buka[0];
    daftar.forEach((d) => $(d.id === "toggleJamKerjaBtn" ? "tombolJam" : d.id)?.classList.toggle("dipilih", d === baru));
    if (baru && baru.btn !== aktif) {
      const lama = aktif;
      aktif = baru.btn; terbuka = baru.panel; back.classList.add("on");
      if (!lama) history.pushState({ sheet: 1 }, "");
      requestAnimationFrame(atur);
    } else if (!baru && aktif) {
      aktif = null; terbuka = null; document.body.style.paddingBottom = ""; back.classList.remove("on");
      if (history.state && history.state.sheet) history.back();
    }
  }
  [["toggleCalEditBtn", "Edit Tanggal"], ["toggleCalShiftBtn", "Atur Shift"], ["toggleJamKerjaBtn", "Jam Kerja"], ["toggleCalCutiBtn", "Cuti"]].forEach(([id, judul]) => {
    const btn = $(id), wrap = btn.closest(".cal-edit-wrap, .cal-shift-wrap, .card");
    let panel = wrap.querySelector(".cal-edit-panel, .cal-shift-panel, .section-expand-panel");
    if (id === "toggleCalCutiBtn") {
      // Cuti punya dua panel: dibungkus jadi satu pop-up
      panel = document.createElement("div");
      panel.append($("cutiTahunanPanel"), $("cutiBesarPanel"));
      new MutationObserver(() => panel.classList.toggle("open", btn.classList.contains("open"))).observe(btn, { attributes: true, attributeFilter: ["class"] });
    }
    const help = wrap.querySelector(".help-q-btn");
    const head = document.createElement("div");
    head.className = "sheet-head";
    head.innerHTML = `<b>${judul}</b>`;
    const x = document.createElement("button");
    x.type = "button"; x.className = "help-q-btn"; x.setAttribute("aria-label", "Tutup");
    const garis = (d) => `<svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
    x.innerHTML = garis("M6 6l12 12M18 6L6 18");
    help.innerHTML = garis("M8 8.5a4 4 0 117 2.6c-1.5 1.1-3 1.9-3 3.9M12 20h.01");
    x.onclick = () => btn.click();
    head.append(help, x);
    help.addEventListener("click", () => btn.click());
    panel.prepend(head);
    panel.classList.add("sheet");
    grid.append(btn);
    document.body.append(panel);
    wrap.style.display = "none";
    daftar.push({ id, btn, panel });
    // ditunda sebentar: panel Cuti menyusul tombolnya, jangan dikira semua sudah tertutup
    new MutationObserver(() => setTimeout(cocokkan)).observe(panel, { attributes: true, attributeFilter: ["class"] });
  });
  back.onclick = () => aktif && aktif.click();
  document.querySelector(".bottom-nav").addEventListener("click", () => aktif && aktif.click(), true);
  addEventListener("popstate", () => aktif && aktif.click());
  const ring = $("jamKerjaSummaryBadge");
  const bersih = () => { const t = ring.textContent.replace(/ \([+-][\d.,]+ jam\)/, ""); if (t !== ring.textContent) ring.textContent = t; };
  new MutationObserver(bersih).observe(ring, { childList: true, characterData: true, subtree: true });
})();

// R3: satu ikon download
(() => {
  const b = document.createElement("button");
  b.type = "button"; b.id = "kpiDl"; b.setAttribute("aria-label", "Download rekap");
  b.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 3v12m-5-5 5 5 5-5M4 20h16"/></svg>';
  b.onclick = () => $(appState.kpiView.mode === "M" ? "kpiDownloadPerMBtn" : "kpiDownloadPerWBtn").click();
  document.querySelector("#view-kpi .card-title .help-q-btn").before(b);
})();

// R4: geser pindah tab
let awal = null;
addEventListener("touchstart", (e) => {
  const t = e.touches[0];
  awal = e.touches.length > 1 || t.clientX < 30 || t.clientX > innerWidth - 30 || e.target.closest("input, select, textarea, .sheet, #tirai, #tanya") || document.querySelector("#tirai.on") ? null : [t.clientX, t.clientY];
}, { passive: true });
addEventListener("touchend", (e) => {
  if (!awal) return;
  const dx = e.changedTouches[0].clientX - awal[0], dy = e.changedTouches[0].clientY - awal[1];
  awal = null;
  if (Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 2) return;
  const tabs = [...document.querySelectorAll(".nav-btn")];
  const n = tabs[tabs.findIndex((b) => b.classList.contains("active")) + (dx < 0 ? 1 : -1)];
  if (n) n.click();
}, { passive: true });

// R5: tanya dulu sebelum simpan nominal
document.addEventListener("click", (e) => {
  const btn = e.target.closest("#saveCfgBtn");
  if (!btn) return;
  e.stopPropagation();
  if ($("tanya")) return;
  const eff = getActiveEffectiveDateForView();
  const [y, m] = eff.split("-").map(Number);
  const next = ensureRateSnapshots().find((s) => s.effectiveDate > eff);
  let sampai = "dan seterusnya";
  if (next) {
    const [ny, nm] = next.effectiveDate.split("-").map(Number);
    const d = new Date(ny, nm - 2, 1);
    sampai = `s.d. ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
  }
  const box = document.createElement("div");
  box.id = "tanya";
  box.innerHTML = `<p>Simpan nominal untuk <b>${MONTHS[m - 1]} ${y}</b> ${sampai}?</p><button type="button" class="btn">Batal</button> <button type="button" class="btn btn-primary">Ya, simpan</button>`;
  btn.parentElement.before(box);
  const [no, ya] = box.querySelectorAll("button");
  no.onclick = () => box.remove();
  ya.onclick = () => { saveConfigInputs(); box.textContent = "✓ Nominal tersimpan."; setTimeout(() => box.remove(), 3000); };
}, true);
