    // --- FITUR TAMBAHAN: TAB KPI & TAB JOB (V4.3.6) ---
    const MAX_JOB_ROWS_PER_DAY = 20;
    let job434SearchQuery = "";
    let job434ExpandedId = null;
    let job434DeleteMode = false;
    let job434SelectedDelIds = new Set();

    function ensureJobAndKpiState() {
      if (!appState.jobEntries || typeof appState.jobEntries !== "object") {
        appState.jobEntries = {};
      } else {
        Object.keys(appState.jobEntries).forEach((dk) => {
          const arr = appState.jobEntries[dk];
          if (Array.isArray(arr)) {
            arr.forEach((r) => {
              if (r && typeof r === "object") {
                if (typeof r.item === "string") {
                  r.item = r.item.toUpperCase();
                }
                if (typeof r.partId === "string") {
                  r.partId = r.partId.slice(0, 30);
                }
                if (Object.prototype.hasOwnProperty.call(r, "proses")) {
                  delete r.proses;
                }
              }
            });
          }
        });
      }
      if (!appState.kpiActOverrides || typeof appState.kpiActOverrides !== "object") {
        appState.kpiActOverrides = {};
      }
      if (!appState.jobSelectedDate || !/^\d{4}-\d{2}-\d{2}$/.test(appState.jobSelectedDate)) {
        appState.jobSelectedDate = appState.selectedDate || getTodayDateKey();
      }
      if (!appState.kpiView || typeof appState.kpiView !== "object") {
        appState.kpiView = {
          mode: "W",
          anchorDate: appState.selectedDate || getTodayDateKey()
        };
      }
    }

    function parseCommaNum(val) {
      if (val === null || val === undefined) return 0;
      const n = parseFloat(String(val).trim().replace(",", "."));
      return Number.isFinite(n) ? n : 0;
    }

    function fmtCommaNum(val, dec = 2) {
      const n = Number.isFinite(val) ? val : 0;
      const rounded = Number(n.toFixed(dec));
      return String(rounded).replace(".", ",");
    }

    function getMaxPureOtForShiftDate(shift, dateKey) {
      const meta = SHIFT_META[shift];
      if (!meta || !meta.hasOt) return 0;
      const list = getStatusList(shift, dateKey);
      let maxPure = 0;
      list.forEach(item => {
        if (typeof item.pureHours === "number" && item.pureHours > maxPure) {
          maxPure = item.pureHours;
        }
      });
      return maxPure;
    }

    function calcAttendanceKpiForDate(dateKey) {
      const dt = new Date(dateKey + "T00:00:00");
      const dow = dt.getDay();
      const isMonSat = dow >= 1 && dow <= 6;
      const isOff = isCalendarOffDate(dateKey);
      const entry = appState.entries && appState.entries[dateKey];

      if (!isMonSat || isOff) {
        return { target: 0, aktual: 0 };
      }

      const defaultTargetShift = isNightWeekForDateKey(dateKey) ? "SHIFT_3" : "SHIFT_1";
      const regTargetHours = getShiftRegularHours(defaultTargetShift, dateKey);
      const maxOtTargetPure = getMaxPureOtForShiftDate(defaultTargetShift, dateKey);
      const target = regTargetHours + maxOtTargetPure;

      if (!entry) {
        return { target, aktual: 0 };
      }

      const activeShift = entry.shift || defaultTargetShift;
      const regActualHours = getShiftRegularHours(activeShift, dateKey);
      const ev = evaluateEntry(entry, dateKey);
      const isZeroStatus = entry.presetId === "cuti_sakit" || entry.presetId === "permisi_mangkir" || entry.presetId === "none";

      if (isZeroStatus) {
        return { target, aktual: 0 };
      }

      let effectivePure = ev.pureHours;
      if (entry.presetId === "pulang_awal" && (!entry.earlyOutTime || !String(entry.earlyOutTime).includes(":"))) {
        effectivePure = -1;
      }

      const aktual = Math.max(0, regActualHours + effectivePure);
      return { target, aktual };
    }

    function isIjinKeluarAllowedForDate(dateKey) {
      if (!dateKey || isCalendarOffDate(dateKey)) return false;
      const dt = new Date(dateKey + "T00:00:00");
      const dow = dt.getDay();
      return dow >= 1 && dow <= 5;
    }

    function getSanitizedIjinKeluarForDate(dateKey, rawVal) {
      if (!isIjinKeluarAllowedForDate(dateKey)) return 0;
      const n = parseCommaNum(rawVal);
      if (!Number.isFinite(n) || n <= 0) return 0;
      return Math.min(2, Number(n.toFixed(2)));
    }

    function getIjinKeluarHoursForDate(dateKey) {
      if (!isIjinKeluarAllowedForDate(dateKey)) return 0;
      const entry = appState.entries && appState.entries[dateKey];
      if (!entry) return 0;
      return getSanitizedIjinKeluarForDate(dateKey, entry.ijinKeluarHours || 0);
    }

    function syncIjinKeluarInputForDate(dateKey, entryObj) {
      const inp = document.getElementById("ijinKeluarInput");
      if (!inp) return;
      const allowed = isIjinKeluarAllowedForDate(dateKey);
      inp.disabled = !allowed;
      if (!allowed) {
        inp.value = "0";
        return;
      }
      const rawHours = entryObj && entryObj.ijinKeluarHours !== undefined ? entryObj.ijinKeluarHours : 0;
      const cleanHours = getSanitizedIjinKeluarForDate(dateKey, rawHours);
      inp.value = fmtCommaNum(cleanHours, 2);
    }

    function getJobSectionsSummaryForDate(dateKey) {
      ensureJobAndKpiState();
      const rows = (appState.jobEntries && Array.isArray(appState.jobEntries[dateKey]))
        ? appState.jobEntries[dateKey]
        : [];
      const orderMap = new Map();
      rows.forEach((r) => {
        const rawSec = String(r && r.section !== undefined ? r.section : "").trim();
        if (!rawSec) return;
        const normKey = rawSec.toLowerCase();
        const actHrs = Math.max(0, parseCommaNum(r && r.act));
        if (!orderMap.has(normKey)) {
          orderMap.set(normKey, { name: rawSec, hours: actHrs });
        } else {
          const cur = orderMap.get(normKey);
          cur.hours = Number((cur.hours + actHrs).toFixed(2));
        }
      });
      const sections = Array.from(orderMap.values());
      return {
        sections,
        uniqueCount: sections.length,
        isUnlocked: sections.length >= 2
      };
    }

    function isJobActUnlockedForDate(dateKey) {
      return getJobSectionsSummaryForDate(dateKey).isUnlocked;
    }

    function getMaxJobActAllowedForDate(dateKey) {
      if (isJobActUnlockedForDate(dateKey)) {
        return Number.POSITIVE_INFINITY;
      }
      const att = calcAttendanceKpiForDate(dateKey);
      const entry = appState.entries && appState.entries[dateKey];
      const baseHours = entry ? att.aktual : att.target;
      const ijinOut = getIjinKeluarHoursForDate(dateKey);
      return Math.max(0, Number((baseHours - ijinOut).toFixed(2)));
    }

    function getJobTabActSumForDate(dateKey) {
      ensureJobAndKpiState();
      const rows = appState.jobEntries[dateKey] || [];
      return rows.reduce((sum, r) => sum + Math.max(0, parseCommaNum(r.act)), 0);
    }

    function getJobActTotalForDate(dateKey) {
      ensureJobAndKpiState();
      if (!appState.kpiActOverrides || typeof appState.kpiActOverrides !== "object") {
        appState.kpiActOverrides = {};
      }
      const tabRows = appState.jobEntries[dateKey] || [];
      let rawVal = 0;
      if (tabRows.length > 0) {
        rawVal = getJobTabActSumForDate(dateKey);
      } else if (Object.prototype.hasOwnProperty.call(appState.kpiActOverrides, dateKey)) {
        rawVal = Math.max(0, parseCommaNum(appState.kpiActOverrides[dateKey]));
      }
      if (isJobActUnlockedForDate(dateKey)) {
        return Number(Math.max(0, rawVal).toFixed(2));
      }
      const maxAllowed = getMaxJobActAllowedForDate(dateKey);
      return Math.min(maxAllowed, Number(Math.max(0, rawVal).toFixed(2)));
    }

    function getJobCompletionPctClass(num, den) {
      if (!den || den <= 0 || num <= 0) return "kpi-job-pct-red";
      const pct = (num / den) * 100;
      if (pct >= 80) return "kpi-job-pct-green";
      if (pct >= 60) return "kpi-job-pct-yellow";
      return "kpi-job-pct-red";
    }

    function isDateOnOrBeforeToday(dateKey) {
      if (!dateKey || !/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return false;
      return String(dateKey) <= String(getTodayDateKey());
    }

    function clampJobDecimalInput(rawVal, isBlur) {
      let cleaned = String(rawVal ?? "").replace(/\./g, ",").replace(/[^0-9,]/g, "");
      const parts = cleaned.split(",");
      if (parts.length > 2) {
        cleaned = parts[0] + "," + parts.slice(1).join("");
      }
      const sepParts = cleaned.split(",");
      if (sepParts.length === 2 && sepParts[1].length > 2) {
        cleaned = sepParts[0] + "," + sepParts[1].slice(0, 2);
      }
      if (isBlur) {
        const num = Math.max(0, parseCommaNum(cleaned));
        return fmtCommaNum(num, 2);
      }
      return cleaned;
    }

    function formatJamLabelShort(val) {
      const n = Number((Number(val) || 0).toFixed(2));
      return `${String(n).replace(".", ",")} jam`;
    }

    function syncJob434TopAndSections(dateKey, rows) {
      const secInfo = getJobSectionsSummaryForDate(dateKey);
      const maxBox = document.getElementById("jobMaxHoursBox");
      if (maxBox) {
        if (secInfo.isUnlocked) {
          maxBox.textContent = "max ∞ jam";
          maxBox.classList.add("is-unlimited");
          maxBox.title = "Batas dilepas (section unik ≥ 2)";
        } else {
          const baseMax = getMaxJobActAllowedForDate(dateKey);
          const usedAct = (rows || []).reduce((s, r) => s + Math.max(0, parseCommaNum(r && r.act)), 0);
          const remain = Math.max(0, Number((baseMax - usedAct).toFixed(2)));
          maxBox.textContent = `max ${formatJamLabelShort(remain)}`;
          maxBox.classList.remove("is-unlimited");
          maxBox.title = `Sisa jam max (Aktual absen - Ijin Keluar): ${formatJamLabelShort(remain)}`;
        }
      }

      const secListEl = document.getElementById("job434SectionRecap");
      if (secListEl) {
        const visibleCount = Math.min(3, Math.max(1, secInfo.uniqueCount));
        const rowsToRender = [];
        for (let i = 0; i < visibleCount; i++) {
          if (secInfo.sections[i]) {
            rowsToRender.push(secInfo.sections[i]);
          } else {
            rowsToRender.push({ name: "Section", hours: 0, isPlaceholder: true });
          }
        }
        secListEl.innerHTML = rowsToRender.map((sec) => {
          const clsEmpty = sec.isPlaceholder ? " is-empty" : "";
          return `
            <div class="job434-sec-row">
              <span class="job434-sec-name${clsEmpty}">${escapeAttr(sec.name)}</span>
              <span class="job434-sec-hrs">${formatJamLabelShort(sec.hours)}</span>
            </div>
          `;
        }).join("");
      }
    }

    function updateJobTotalsDom(rows, dKey) {
      const key = dKey || appState.jobSelectedDate || getTodayDateKey();
      syncJob434TopAndSections(key, rows || []);
    }

    function formatDate14Des26(isoKey) {
      if (!isoKey || !/^\d{4}-\d{2}-\d{2}$/.test(isoKey)) return "15 Des 26";
      const [y, m, d] = isoKey.split("-").map(Number);
      const mIdx = Math.min(Math.max(0, (m || 1) - 1), 11);
      const mShort = MONTHS[mIdx].slice(0, 3);
      const y2 = String(y).slice(-2);
      return `${d} ${mShort} ${y2}`;
    }

    function clampTwoDecimalCommaLive(rawVal) {
      let cleaned = String(rawVal ?? "").replace(/\./g, ",").replace(/[^0-9,]/g, "");
      const parts = cleaned.split(",");
      if (parts.length > 2) {
        cleaned = parts[0] + "," + parts.slice(1).join("");
      }
      const sp = cleaned.split(",");
      if (sp.length === 2 && sp[1].length > 2) {
        cleaned = sp[0] + "," + sp[1].slice(0, 2);
      }
      return cleaned;
    }

    function exitJob434DeleteMode() {
      job434DeleteMode = false;
      job434SelectedDelIds.clear();
    }

    function showJobSearchMsg(text, isError) {
      const el = document.getElementById("jobSearchMsg");
      if (!el) return;
      el.textContent = text || "";
      el.classList.toggle("is-error", Boolean(isError));
      el.classList.toggle("show", Boolean(text));
    }

    function clearJobSearch() {
      job434SearchQuery = "";
      showJobSearchMsg("");
      renderJobView();
    }

    function performJobSearch() {
      const inp = document.getElementById("jobSearchInput");
      const raw = (inp && inp.value || "").trim();
      if (!raw) {
        clearJobSearch();
        return;
      }
      const normQuery = raw.toLowerCase();
      const hits = [];
      Object.keys(appState.jobEntries || {}).sort().forEach((dk) => {
        const arr = appState.jobEntries[dk];
        if (!Array.isArray(arr)) return;
        arr.forEach((r) => {
          const woVal = String(r.wo !== undefined ? r.wo : "").toLowerCase();
          const itemVal = String(r.item !== undefined ? r.item : "").toLowerCase();
          const partIdVal = String(r.partId !== undefined ? r.partId : "").toLowerCase();
          if (woVal.includes(normQuery) || itemVal.includes(normQuery) || partIdVal.includes(normQuery)) {
            hits.push({ row: r, dKey: dk });
          }
        });
      });

      if (hits.length === 1) {
        const hit = hits[0];
        appState.jobSelectedDate = hit.dKey;
        job434ExpandedId = String(hit.row.id || "");
        exitJob434DeleteMode();
        job434SearchQuery = "";
        saveState();
        renderJobView();
        showJobSearchMsg(`Job ditemukan — ${formatReadableDateStr(hit.dKey, true)}`);
        setTimeout(() => {
          const listEl = document.getElementById("job434List");
          const card = listEl ? listEl.querySelector(".job434-card.expanded") : null;
          if (card) {
            card.classList.add("search-hit");
            card.scrollIntoView({ block: "center", behavior: "smooth" });
            setTimeout(() => card.classList.remove("search-hit"), 2000);
          }
        }, 60);
        return;
      }

      if (hits.length > 1) {
        const nDates = new Set(hits.map((h) => h.dKey)).size;
        job434SearchQuery = raw;
        exitJob434DeleteMode();
        renderJobView();
        showJobSearchMsg(`${hits.length} job ditemukan di ${nDates} tanggal — ketuk di daftar atas`);
        return;
      }

      job434SearchQuery = "";
      renderJobView();
      showJobSearchMsg(`"${raw}" tidak ditemukan di semua tanggal`, true);
    }

    function syncJob434DeleteUi(rows) {
      const btnHapus = document.getElementById("job434BtnHapus");
      const btnInput = document.getElementById("job434BtnInput");
      const banner = document.getElementById("job434DelBanner");
      const info = document.getElementById("job434DelInfo");
      const listEl = document.getElementById("job434List");
      const dKey = appState.jobSelectedDate || getTodayDateKey();
      const isDateOk = isDateOnOrBeforeToday(dKey);

      if (btnInput) {
        btnInput.disabled = !isDateOk || rows.length >= MAX_JOB_ROWS_PER_DAY || job434DeleteMode;
      }
      if (btnHapus) {
        btnHapus.disabled = !isDateOk || rows.length === 0;
        btnHapus.classList.toggle("armed", job434DeleteMode);
        btnHapus.textContent = job434DeleteMode
          ? `Hapus (${job434SelectedDelIds.size})`
          : "Hapus";
      }
      if (banner) {
        banner.classList.toggle("open", job434DeleteMode);
      }
      if (info) {
        info.textContent = job434SelectedDelIds.size > 0
          ? `${job434SelectedDelIds.size} job ditandai • Klik Hapus lagi untuk konfirmasi`
          : "Centang kotak di kartu job yang ingin dihapus";
      }
      if (listEl) {
        listEl.classList.toggle("job434-del-active", job434DeleteMode);
      }
    }

    function openJob434DeleteModal(count) {
      const modal = document.getElementById("job434ConfirmModal");
      const msg = document.getElementById("job434ModalMsg");
      if (msg) {
        msg.textContent = `Yakin ingin menghapus ${count} data job yang ditandai secara permanen?`;
      }
      if (modal) {
        modal.classList.add("open");
      }
    }

    function closeJob434DeleteModal() {
      const modal = document.getElementById("job434ConfirmModal");
      if (modal) {
        modal.classList.remove("open");
      }
    }

    function applyJob434ConfirmedDeletion() {
      ensureJobAndKpiState();
      const dKey = appState.jobSelectedDate || getTodayDateKey();
      const rows = Array.isArray(appState.jobEntries[dKey]) ? appState.jobEntries[dKey] : [];
      if (job434SelectedDelIds.size === 0) {
        closeJob434DeleteModal();
        exitJob434DeleteMode();
        renderJobView();
        return;
      }

      const remaining = rows.filter(r => !job434SelectedDelIds.has(String(r.id)));
      appState.jobEntries[dKey] = remaining;
      if (remaining.length === 0 && Object.prototype.hasOwnProperty.call(appState.kpiActOverrides, dKey)) {
        delete appState.kpiActOverrides[dKey];
      }
      if (job434ExpandedId && job434SelectedDelIds.has(String(job434ExpandedId))) {
        job434ExpandedId = null;
      }

      closeJob434DeleteModal();
      exitJob434DeleteMode();
      saveState();
      renderJobView();
    }

    function renderJobView() {
      ensureJobAndKpiState();
      const dKey = appState.jobSelectedDate || getTodayDateKey();
      const nativeDateInp = document.getElementById("job434DateNative");
      const dateTextEl = document.getElementById("job434DateText");
      if (nativeDateInp) nativeDateInp.value = dKey;
      if (dateTextEl) dateTextEl.textContent = formatDate14Des26(dKey);

      const rows = Array.isArray(appState.jobEntries[dKey]) ? appState.jobEntries[dKey] : [];
      const badge = document.getElementById("jobQuotaBadge");
      if (badge) {
        badge.textContent = `${rows.length} / ${MAX_JOB_ROWS_PER_DAY}`;
        badge.classList.toggle("full", rows.length >= MAX_JOB_ROWS_PER_DAY);
      }

      const searchInp = document.getElementById("jobSearchInput");
      if (searchInp && searchInp.value !== job434SearchQuery) {
        searchInp.value = job434SearchQuery;
      }

      const normQuery = String(job434SearchQuery || "").trim().toLowerCase();
      let globalSearch = Boolean(normQuery);
      let visibleEntries;
      if (globalSearch) {
        const all = [];
        const dateKeys = Object.keys(appState.jobEntries || {}).sort().reverse();
        dateKeys.forEach((dk) => {
          const arr = appState.jobEntries[dk];
          if (!Array.isArray(arr)) return;
          arr.forEach((r, idx) => {
            const woVal = String(r.wo !== undefined ? r.wo : "").toLowerCase();
            const itemVal = String(r.item !== undefined ? r.item : "").toLowerCase();
            const partIdVal = String(r.partId !== undefined ? r.partId : "").toLowerCase();
            if (woVal.includes(normQuery) || itemVal.includes(normQuery) || partIdVal.includes(normQuery)) {
              all.push({ row: r, idx: idx, dKey: dk });
            }
          });
        });
        visibleEntries = all;
      } else {
        visibleEntries = rows
          .map((r, idx) => ({ row: r, idx: idx }))
          .filter(({ row }) => true);
      }

      const cardsCard = document.getElementById("jobCardsCard");
      const listEl = document.getElementById("job434List");
      if (cardsCard) {
        cardsCard.classList.toggle("has-items", rows.length > 0 || globalSearch);
      }

      if (listEl) {
        if (!rows.length && !globalSearch) {
          listEl.innerHTML = "";
        } else if (!visibleEntries.length) {
          listEl.innerHTML = `<div class="job434-empty-filter">${globalSearch ? `Tidak ada hasil untuk "${escapeAttr(job434SearchQuery)}" di semua tanggal.` : "Tidak ada job untuk " + escapeAttr(job434SearchQuery) + "."}</div>`;
        } else {
          const resultDates = new Set(visibleEntries.map(({ dKey }) => dKey));
          const infoHtml = globalSearch
            ? `<div class="job434-search-info">${visibleEntries.length} job ditemukan di ${resultDates.size} tanggal</div>`
            : "";
          listEl.innerHTML = infoHtml + visibleEntries.map(({ row, idx, dKey }) => {
            const rid = String(row.id || `job_${idx}`);
            row.id = rid;
            const isExp = !job434DeleteMode && !globalSearch && (job434ExpandedId === rid);
            const isMarked = job434SelectedDelIds.has(rid);
            const cardClasses = ["job434-card"];
            if (isExp) cardClasses.push("expanded");
            if (isMarked) cardClasses.push("marked-del");
            if (globalSearch) cardClasses.push("global-hit");
            if (globalSearch) cardClasses.push("readonly");
            const ro = globalSearch ? "readonly" : "";
            const itemUpper = String(row.item || "").toUpperCase();
            if (row.item !== itemUpper) row.item = itemUpper;
            const partIdStr = String(row.partId || "").slice(0, 30);
            if (row.partId !== partIdStr) row.partId = partIdStr;
            if (Object.prototype.hasOwnProperty.call(row, "proses")) {
              delete row.proses;
            }
            const estStr = (row.est !== undefined && row.est !== "") ? String(row.est) : "";
            const actStr = (row.act !== undefined && row.act !== "") ? String(row.act) : "";
            const pcsStr = (row.pcs !== undefined && row.pcs !== "") ? String(row.pcs) : "";

            return `
              <div class="${cardClasses.join(" ")}" data-job-id="${escapeAttr(rid)}"${globalSearch ? ` data-job-date="${escapeAttr(dKey)}"` : ""}>
                <div class="job434-hdr" data-job-hdr="${escapeAttr(rid)}">
                  <div class="job434-num${globalSearch ? " job434-date-badge" : ""}">${globalSearch ? escapeAttr(formatReadableDateStr(dKey, true, false)) : (idx + 1)}</div>
                  <input type="text" class="job434-hdr-inp" data-job-id="${escapeAttr(rid)}" data-field="wo" value="${escapeAttr(row.wo || "")}" placeholder="WO" inputmode="text" autocapitalize="characters" autocomplete="off" spellcheck="false" style="text-transform:uppercase;" ${isExp ? "" : "readonly"} />
                  <input type="text" class="job434-hdr-inp" style="text-transform:uppercase;" data-job-id="${escapeAttr(rid)}" data-field="item" value="${escapeAttr(itemUpper)}" placeholder="ITEM DESC" ${isExp ? "" : "readonly"} />
                  <b class="job434-jam">${escapeAttr(actStr || "0")} jam</b>
                  <div class="job434-tick-slot">
                    ${globalSearch ? "" : `<input type="checkbox" class="job434-tick-box" data-job-tick="${escapeAttr(rid)}" ${isMarked ? "checked" : ""} aria-label="Pilih job ${idx + 1}" />`}
                    <span class="job434-chev">▾</span>
                  </div>
                </div>
                <div class="job434-body">
                  <div class="job434-row-sect-id">
                    <span class="job434-lbl">Sect</span>
                    <input type="text" class="job434-inp" data-job-id="${escapeAttr(rid)}" data-field="section" value="${escapeAttr(row.section || "")}" placeholder="Sect" ${ro} />
                    <span class="job434-lbl">ID</span>
                    <input type="text" class="job434-inp job434-part-id-inp" data-job-id="${escapeAttr(rid)}" data-field="partId" value="${escapeAttr(partIdStr)}" placeholder="Part ID" maxlength="30" autocapitalize="characters" ${ro} />
                  </div>
                  <div class="job434-row-3col">
                    <span class="job434-lbl">Est</span>
                    <input type="text" class="job434-inp" data-job-id="${escapeAttr(rid)}" data-field="est" value="${escapeAttr(estStr)}" placeholder="0,00" inputmode="decimal" ${ro} />
                    <span class="job434-lbl">Act</span>
                    <input type="text" class="job434-inp" data-job-id="${escapeAttr(rid)}" data-field="act" value="${escapeAttr(actStr)}" placeholder="0,00" inputmode="decimal" ${ro} />
                    <span class="job434-lbl">Pcs</span>
                    <input type="text" class="job434-inp" data-job-id="${escapeAttr(rid)}" data-field="pcs" value="${escapeAttr(pcsStr)}" placeholder="0" inputmode="numeric" ${ro} />
                  </div>
                  <div class="job434-row-full">
                    <span class="job434-lbl">Next</span>
                    <input type="text" class="job434-inp" data-job-id="${escapeAttr(rid)}" data-field="next" value="${escapeAttr(row.next || "")}" placeholder="next process" ${ro} />
                  </div>
                  <div class="job434-row-full">
                    <span class="job434-lbl">Ket</span>
                    <input type="text" class="job434-inp" data-job-id="${escapeAttr(rid)}" data-field="ket" value="${escapeAttr(row.ket || "")}" placeholder="keterangan" ${ro} />
                  </div>
                </div>
              </div>
            `;
          }).join("");
        }
      }

      updateJobTotalsDom(rows, dKey);
      syncJob434DeleteUi(rows);
    }

    function escapeAttr(str) {
      return String(str ?? "")
        .replace(/&/g, "&amp;")
        .replace(/"/g, "&quot;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
    }

    function bindJobViewEvents() {
      ensureJobAndKpiState();
      const nativeDateInp = document.getElementById("job434DateNative");
      const btnInput = document.getElementById("job434BtnInput");
      const searchInp = document.getElementById("jobSearchInput");
      const searchBtn = document.getElementById("jobSearchBtn");
      const btnHapus = document.getElementById("job434BtnHapus");
      const btnCancelDel = document.getElementById("job434BtnCancelDel");
      const listEl = document.getElementById("job434List");
      const modalCancel = document.getElementById("job434ModalCancel");
      const modalConfirm = document.getElementById("job434ModalConfirm");

      if (nativeDateInp) {
        nativeDateInp.onchange = () => {
          const picked = nativeDateInp.value;
          if (!picked || !/^\d{4}-\d{2}-\d{2}$/.test(picked)) return;
          appState.jobSelectedDate = picked;
          job434ExpandedId = null;
          exitJob434DeleteMode();
          showJobSearchMsg("");
          saveState();
          renderJobView();
        };
      }

      if (searchBtn) {
        searchBtn.onclick = () => performJobSearch();
      }

      if (searchInp) {
        searchInp.oninput = () => showJobSearchMsg("");
        searchInp.onkeydown = (ev) => {
          if (ev.key === "Enter") {
            ev.preventDefault();
            performJobSearch();
          }
        };
      }

      if (btnInput) {
        btnInput.onclick = () => {
          if (job434DeleteMode) return;
          const dKey = appState.jobSelectedDate || getTodayDateKey();
          if (!isDateOnOrBeforeToday(dKey)) return;
          if (!Array.isArray(appState.jobEntries[dKey])) {
            appState.jobEntries[dKey] = [];
          }
          if (appState.jobEntries[dKey].length >= MAX_JOB_ROWS_PER_DAY) return;

          const newId = `job_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
          appState.jobEntries[dKey].push({
            id: newId,
            wo: "",
            item: "",
            section: "",
            partId: "",
            est: "",
            act: "",
            pcs: "",
            next: "",
            ket: ""
          });
          job434ExpandedId = newId;
          saveState();
          renderJobView();
          setTimeout(() => {
            const firstWo = listEl ? listEl.querySelector(`.job434-hdr-inp[data-job-id="${newId}"][data-field="wo"]`) : null;
            if (firstWo) firstWo.focus();
          }, 30);
        };
      }

      if (btnHapus) {
        btnHapus.onclick = () => {
          const dKey = appState.jobSelectedDate || getTodayDateKey();
          const rows = Array.isArray(appState.jobEntries[dKey]) ? appState.jobEntries[dKey] : [];
          if (!isDateOnOrBeforeToday(dKey) || rows.length === 0) return;

          if (!job434DeleteMode) {
            if (String(job434SearchQuery || "").trim()) {
              job434SearchQuery = "";
              showJobSearchMsg("");
            }
            job434DeleteMode = true;
            job434SelectedDelIds.clear();
            job434ExpandedId = null;
            renderJobView();
            return;
          }

          if (job434SelectedDelIds.size === 0) {
            exitJob434DeleteMode();
            renderJobView();
            return;
          }

          openJob434DeleteModal(job434SelectedDelIds.size);
        };
      }

      if (btnCancelDel) {
        btnCancelDel.onclick = () => {
          exitJob434DeleteMode();
          renderJobView();
        };
      }

      if (modalCancel) {
        modalCancel.onclick = () => closeJob434DeleteModal();
      }
      if (modalConfirm) {
        modalConfirm.onclick = () => applyJob434ConfirmedDeletion();
      }

      if (listEl) {
        listEl.onclick = (ev) => {
          const tickEl = ev.target.closest("[data-job-tick]");
          if (tickEl) {
            const tid = String(tickEl.getAttribute("data-job-tick"));
            if (tickEl.checked) job434SelectedDelIds.add(tid);
            else job434SelectedDelIds.delete(tid);
            const dKey = appState.jobSelectedDate || getTodayDateKey();
            const rows = Array.isArray(appState.jobEntries[dKey]) ? appState.jobEntries[dKey] : [];
            const cardEl = tickEl.closest(".job434-card");
            if (cardEl) cardEl.classList.toggle("marked-del", tickEl.checked);
            syncJob434DeleteUi(rows);
            return;
          }

          if (job434DeleteMode) {
            const cardEl = ev.target.closest(".job434-card");
            if (cardEl) {
              const cid = String(cardEl.getAttribute("data-job-id"));
              const cb = cardEl.querySelector("[data-job-tick]");
              const nextState = !job434SelectedDelIds.has(cid);
              if (nextState) job434SelectedDelIds.add(cid);
              else job434SelectedDelIds.delete(cid);
              if (cb) cb.checked = nextState;
              cardEl.classList.toggle("marked-del", nextState);
              const dKey = appState.jobSelectedDate || getTodayDateKey();
              const rows = Array.isArray(appState.jobEntries[dKey]) ? appState.jobEntries[dKey] : [];
              syncJob434DeleteUi(rows);
            }
            return;
          }

          const hdrEl = ev.target.closest("[data-job-hdr]");
          if (hdrEl && !ev.target.classList.contains("job434-hdr-inp")) {
            const hid = String(hdrEl.getAttribute("data-job-hdr"));
            const cardEl = ev.target.closest(".job434-card");
            const cardDate = cardEl ? cardEl.getAttribute("data-job-date") : null;
            if (cardDate && String(job434SearchQuery || "").trim()) {
              appState.jobSelectedDate = cardDate;
              job434ExpandedId = hid;
              job434SearchQuery = "";
              exitJob434DeleteMode();
              saveState();
              showJobSearchMsg("");
              renderJobView();
              return;
            }
            job434ExpandedId = (job434ExpandedId === hid) ? null : hid;
            renderJobView();
          }
        };

        listEl.oninput = (ev) => {
          const inp = ev.target;
          if (!inp || !inp.dataset || !inp.dataset.jobId || !inp.dataset.field) return;
          const jid = String(inp.dataset.jobId);
          const field = inp.dataset.field;
          const dKey = appState.jobSelectedDate || getTodayDateKey();
          if (!isDateOnOrBeforeToday(dKey)) {
            renderJobView();
            return;
          }
          const rows = Array.isArray(appState.jobEntries[dKey]) ? appState.jobEntries[dKey] : [];
          const targetRow = rows.find(r => String(r.id) === jid);
          if (!targetRow) return;

          if (field === "wo") {
            const woVal = String(inp.value || "").toUpperCase().replace(/[^A-Z0-9\-\/. ]+/g, "");
            if (inp.value !== woVal) {
              const pos = Math.max(0, inp.selectionStart - (inp.value.length - woVal.length));
              inp.value = woVal;
              inp.setSelectionRange(pos, pos);
            }
            targetRow.wo = woVal;
          } else if (field === "pcs") {
            const digitsOnly = String(inp.value || "").replace(/\D+/g, "");
            if (inp.value !== digitsOnly) {
              inp.value = digitsOnly;
            }
            targetRow[field] = digitsOnly;
            if (field === "pcs") {
              updateJobTotalsDom(rows, dKey);
            }
          } else if (field === "est" || field === "act") {
            const clamped = clampTwoDecimalCommaLive(inp.value);
            if (inp.value !== clamped) {
              inp.value = clamped;
            }
            targetRow[field] = clamped;
            updateJobTotalsDom(rows, dKey);
          } else if (field === "item") {
            const upperVal = String(inp.value || "").toUpperCase();
            if (inp.value !== upperVal) {
              const selStart = inp.selectionStart;
              const selEnd = inp.selectionEnd;
              inp.value = upperVal;
              if (typeof selStart === "number" && typeof selEnd === "number") {
                inp.setSelectionRange(selStart, selEnd);
              }
            }
            targetRow.item = upperVal;
          } else if (field === "section") {
            targetRow[field] = inp.value;
            updateJobTotalsDom(rows, dKey);
          } else if (field === "partId") {
            const clipped = String(inp.value || "").toUpperCase().replace(/\s+/g, "").slice(0, 30);
            if (inp.value !== clipped) {
              inp.value = clipped;
            }
            targetRow.partId = clipped;
          } else {
            targetRow[field] = inp.value;
          }
          saveState();
        };

        listEl.onchange = (ev) => {
          const inp = ev.target;
          if (!inp || !inp.dataset || !inp.dataset.jobId || !inp.dataset.field) return;
          const jid = String(inp.dataset.jobId);
          const field = inp.dataset.field;
          const dKey = appState.jobSelectedDate || getTodayDateKey();
          const rows = Array.isArray(appState.jobEntries[dKey]) ? appState.jobEntries[dKey] : [];
          const targetRow = rows.find(r => String(r.id) === jid);
          if (!targetRow) return;

          if (field === "act") {
            const numVal = Math.max(0, parseCommaNum(inp.value));
            if (isJobActUnlockedForDate(dKey)) {
              const formatted = fmtCommaNum(numVal, 2);
              targetRow.act = formatted;
              inp.value = formatted;
            } else {
              const maxAllowed = getMaxJobActAllowedForDate(dKey);
              const otherSum = rows.reduce((sum, r) => {
                if (String(r.id) === jid) return sum;
                return sum + Math.max(0, parseCommaNum(r.act));
              }, 0);
              const allowedForThisRow = Math.max(0, Number((maxAllowed - otherSum).toFixed(2)));
              const finalVal = Math.min(numVal, allowedForThisRow);
              const formatted = fmtCommaNum(finalVal, 2);
              targetRow.act = formatted;
              inp.value = formatted;
            }
            updateJobTotalsDom(rows, dKey);
            saveState();
          } else if (field === "est") {
            const numVal = Math.max(0, parseCommaNum(inp.value));
            const formatted = fmtCommaNum(numVal, 2);
            targetRow.est = formatted;
            inp.value = formatted;
            saveState();
          } else if (field === "section") {
            targetRow.section = String(inp.value || "").trim();
            inp.value = targetRow.section;
            saveState();
            renderJobView();
          } else if (field === "partId") {
            targetRow.partId = String(inp.value || "").toUpperCase().replace(/\s+/g, "").slice(0, 30);
            inp.value = targetRow.partId;
            saveState();
          }
        };
      }
    }
