    function ensureCutiData() {
      if (!appState.cutiData) {
        appState.cutiData = {
          turunDate: "",
          masaBerlakuDate: "",
          hakCuti: 12,
          markedDates: {}
        };
      }
      if (appState.cutiData.hakCuti === undefined || appState.cutiData.hakCuti === null || appState.cutiData.hakCuti === "") {
        appState.cutiData.hakCuti = 12;
      }
      if (!appState.cutiData.markedDates) {
        appState.cutiData.markedDates = {};
      }
      return appState.cutiData;
    }

    function addMonthsToDateStr(dateStr, monthsToAdd) {
      if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return "";
      const [y, m, d] = dateStr.split("-").map(Number);
      const totalMonths = (m - 1) + Number(monthsToAdd || 0);
      const targetYear = y + Math.floor(totalMonths / 12);
      const targetMonth = ((totalMonths % 12) + 12) % 12;
      const lastDay = new Date(targetYear, targetMonth + 1, 0).getDate();
      const clampedDay = Math.min(d, lastDay);
      return `${targetYear}-${pad(targetMonth + 1)}-${pad(clampedDay)}`;
    }

    function formatReadableDateStr(dateStr, shortMonth, includeYear = true) {
      if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return "-";
      const [y, m, d] = dateStr.split("-").map(Number);
      const mIdx = Math.min(Math.max(0, m - 1), 11);
      const mName = shortMonth ? MONTHS[mIdx].slice(0, 3) : MONTHS[mIdx];
      return includeYear ? `${d} ${mName} ${y}` : `${d} ${mName}`;
    }

    function normalizeLeaveSubType(rawVal) {
      if (rawVal === "S" || rawVal === "SAKIT") return "S";
      if (rawVal === "BC") return "BC";
      if (rawVal === "CB") return "CB";
      return "CT";
    }

    function akhirBerlaku(mulai, bulan) {
      const x = addMonthsToDateStr(mulai, bulan);
      if (!x) return "";
      const [y, m, d] = x.split("-").map(Number);
      const t = new Date(Date.UTC(y, m - 1, d - 1));
      return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`;
    }

    // Bon Cuti yang memotong jatah tahun tertentu
    function jumlahBon(tahun) {
      return Object.values(appState.entries || {}).filter(e => e && e.presetId === "cuti_sakit" && e.leaveType === "BC" && Number(e.bcYear) === Number(tahun)).length;
    }

    function addYearsToDateStr(dateStr, yearsToAdd) {
      if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return "";
      const [y, m, d] = dateStr.split("-").map(Number);
      const targetYear = y + Number(yearsToAdd || 0);
      const mIdx = Math.min(Math.max(0, (m || 1) - 1), 11);
      const lastDay = new Date(targetYear, mIdx + 1, 0).getDate();
      const clampedDay = Math.min(Math.max(1, d || 1), lastDay);
      return `${targetYear}-${pad(mIdx + 1)}-${pad(clampedDay)}`;
    }

    function formatYearOnlyLabel(dateStr) {
      if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return "-";
      const [y, m, d] = dateStr.split("-").map(Number);
      const mIdx = Math.min(Math.max(0, (m || 1) - 1), 11);
      return `${d} ${MONTHS[mIdx].slice(0, 3)} ${y}`;
    }

    function computeCbExpiryDateStr(turunDateStr) {
      if (!turunDateStr || !/^\d{4}-\d{2}-\d{2}$/.test(turunDateStr)) return "";
      const [y, m, d] = turunDateStr.split("-").map(Number);
      const dt = new Date(Date.UTC(y + 10, (m || 1) - 1, (d || 1) - 1));
      return `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`;
    }

    function ensureCutiBesarData() {
      const cd = ensureCutiData();
      if (!cd.besar || typeof cd.besar !== "object") {
        cd.besar = {
          turunDate: "",
          masaBerlakuDate: "",
          hakCuti: 15
        };
      }
      cd.besar.hakCuti = 15;
      if (cd.besar.turunDate && /^\d{4}-\d{2}-\d{2}$/.test(cd.besar.turunDate)) {
        cd.besar.masaBerlakuDate = addYearsToDateStr(cd.besar.turunDate, 10);
      } else {
        cd.besar.masaBerlakuDate = "";
      }
      return cd.besar;
    }

    function isDateCbInput(dateKey) {
      const e = appState.entries && appState.entries[dateKey];
      if (!e || e.presetId !== "cuti_sakit") return false;
      return normalizeLeaveSubType(e.leaveType) === "CB";
    }

    function computeCutiBesarStatus(refDateKey) {
      const cb = ensureCutiBesarData();
      const hak = 15;
      const turun = cb.turunDate || "";
      const berlaku = turun ? computeCbExpiryDateStr(turun) : "";
      const acuan = refDateKey || appState.selectedDate || getTodayDateKey();

      let usedInWindow = 0;
      if (turun && berlaku) {
        Object.keys(appState.entries || {}).forEach(k => {
          if (!/^\d{4}-\d{2}-\d{2}$/.test(k)) return;
          if (!isDateCbInput(k)) return;
          if (k >= turun && k <= berlaku) {
            usedInWindow += 1;
          }
        });
      }

      const rawSisa = hak - usedInWindow;
      const sisa = Math.max(0, rawSisa);

      let statusReason = "not_set";
      let statusLabel = "0 (Belum diinput)";
      if (!turun) {
        statusReason = "not_set";
        statusLabel = "0 (Belum diinput)";
      } else if (acuan < turun) {
        statusReason = "before_start";
        statusLabel = "0 (Belum masuk tanggal)";
      } else if (acuan > berlaku) {
        statusReason = "expired";
        statusLabel = "0 (Melewati masa berlaku)";
      } else if (sisa <= 0) {
        statusReason = "exhausted";
        statusLabel = "0 (Habis)";
      } else {
        statusReason = "active";
        statusLabel = `${sisa}`;
      }

      const isEligibleForNewDate = Boolean(turun) && (acuan >= turun) && (acuan <= berlaku) && (sisa > 0);

      return {
        hak,
        usedInWindow,
        sisa,
        turun,
        berlaku,
        acuan,
        statusReason,
        statusLabel,
        isEligibleForNewDate
      };
    }

    function syncLeaveDropdownVisibility(refDateKey) {
      const sel = document.getElementById("leaveSubTypeSelect");
      if (!sel) return;
      const dk = refDateKey || appState.selectedDate || getTodayDateKey();
      const cbStat = computeCutiBesarStatus(dk);
      const existing = appState.entries && appState.entries[dk];
      const existingIsCb = Boolean(existing && existing.presetId === "cuti_sakit" && normalizeLeaveSubType(existing.leaveType) === "CB");
      const showCb = cbStat.isEligibleForNewDate || existingIsCb;

      Array.from(sel.options).forEach(opt => {
        if (opt.value === "CB") {
          opt.hidden = !showCb;
          opt.disabled = !showCb;
        }
      });

      if (!showCb && sel.value === "CB") {
        sel.value = "CT";
      }
    }

    function isDateCutiInput(dateKey) {
      const cd = ensureCutiData();
      if (cd.markedDates && cd.markedDates[dateKey]) return true;
      const e = appState.entries && appState.entries[dateKey];
      if (!e || e.presetId !== "cuti_sakit") return false;
      const lt = normalizeLeaveSubType(e.leaveType);
      return lt === "CT";
    }

    function buildAnchorDateForYear(yearNum, monthIdx, dayNum) {
      const y = Number(yearNum);
      const m = Math.min(Math.max(0, Number(monthIdx) || 0), 11);
      const d = Math.max(1, Number(dayNum) || 1);
      const lastDay = new Date(y, m + 1, 0).getDate();
      return `${y}-${pad(m + 1)}-${pad(Math.min(d, lastDay))}`;
    }

    function getCutiCycleYearForDateKey(dateKey, turunDateStr) {
      const ref = dateKey || appState.selectedDate || getTodayDateKey();
      if (!turunDateStr || !/^\d{4}-\d{2}-\d{2}$/.test(turunDateStr)) {
        return Number((ref || "").split("-")[0]) || Number(appState.year) || 2026;
      }
      const [, anchorMonthStr, anchorDayStr] = turunDateStr.split("-");
      const anchorMonthIdx = Math.max(0, (Number(anchorMonthStr) || 1) - 1);
      const anchorDay = Number(anchorDayStr) || 1;
      const [dy] = ref.split("-").map(Number);
      const candidateSameYear = buildAnchorDateForYear(dy, anchorMonthIdx, anchorDay);
      if (ref < candidateSameYear) {
        return dy - 1;
      }
      return dy;
    }

    function ensureCutiYearlyRightsMap() {
      const cd = ensureCutiData();
      if (!cd.yearlyRights || typeof cd.yearlyRights !== "object") {
        cd.yearlyRights = {};
      }
      return cd.yearlyRights;
    }

    function getSavedHakCutiForCycleYear(cycleYear) {
      const map = ensureCutiYearlyRightsMap();
      const key = String(cycleYear);
      const rec = map[key];
      if (rec && typeof rec === "object" && rec.saved === true) {
        return Math.max(0, Math.floor(Number(rec.hak) || 0));
      }
      return null;
    }

    function getEffectiveHakCutiForCycleYear(cycleYear) {
      const saved = getSavedHakCutiForCycleYear(cycleYear);
      if (saved !== null) return saved;
      return 12;
    }

    function computeCutiCycleTimeline(refDateKey) {
      const cd = ensureCutiData();
      const cutiDates = new Set();
      Object.keys(cd.markedDates || {}).forEach(k => {
        if (cd.markedDates[k]) cutiDates.add(k);
      });
      Object.keys(appState.entries || {}).forEach(k => {
        if (isDateCutiInput(k)) cutiDates.add(k);
      });
      const sortedCutiDates = Array.from(cutiDates).sort();
      const dateStatusMap = {};

      const evalRef = refDateKey || appState.selectedDate || getTodayDateKey();
      const refYear = Number((evalRef || "").split("-")[0]) || Number(appState.year) || 2026;

      if (!cd.turunDate || !/^\d{4}-\d{2}-\d{2}$/.test(cd.turunDate)) {
        const curYrHak = getEffectiveHakCutiForCycleYear(refYear);
        let runningUsed = 0;
        sortedCutiDates.forEach(k => {
          runningUsed += 1;
          const e = appState.entries && appState.entries[k];
          dateStatusMap[k] = "C";
        });
        runningUsed += jumlahBon(refYear);
        const sisa = curYrHak - runningUsed;
        const nextYrHak = getEffectiveHakCutiForCycleYear(refYear + 1) - jumlahBon(refYear + 1);
        return {
          hasCycle: false,
          cycleIndex: refYear,
          cycleStart: "",
          cycleEnd: cd.masaBerlakuDate || "",
          cycleQuota: curYrHak,
          cycleUsed: runningUsed,
          cycleRemaining: sisa,
          leftVisualYear: String(refYear - 1),
          leftVisualVal: 0,
          rightVisualYear: String(refYear + 1),
          rightVisualVal: nextYrHak,
          dateStatusMap
        };
      }

      const [, anchorMonthStr, anchorDayStr] = cd.turunDate.split("-");
      const anchorMonthIdx = Math.max(0, (Number(anchorMonthStr) || 1) - 1);
      const anchorDay = Number(anchorDayStr) || 1;
      const cycleLenMonths = 11;

      function getLeaveCycleYearForDate(dKey) {
        return getCutiCycleYearForDateKey(dKey, cd.turunDate);
      }

      const activeCycleYear = getLeaveCycleYearForDate(evalRef);
      const minCycleYear = Math.min(
        activeCycleYear - 1,
        ...sortedCutiDates.map(k => getLeaveCycleYearForDate(k))
      );
      const maxCycleYear = Math.max(
        activeCycleYear + 1,
        ...sortedCutiDates.map(k => getLeaveCycleYearForDate(k))
      );

      const yearStats = {};

      for (let cy = minCycleYear; cy <= maxCycleYear; cy++) {
        const cStart = buildAnchorDateForYear(cy, anchorMonthIdx, anchorDay);
        const cEnd = akhirBerlaku(cStart, cycleLenMonths);
        const baseHakForYear = getEffectiveHakCutiForCycleYear(cy);
        const effectiveQuota = baseHakForYear;
        let usedInCycle = 0;

        sortedCutiDates.forEach(k => {
          if (getLeaveCycleYearForDate(k) === cy) {
            usedInCycle += 1;
            dateStatusMap[k] = "C";
          }
        });

        usedInCycle += jumlahBon(cy);
        const remInCycle = effectiveQuota - usedInCycle;
        yearStats[cy] = {
          cycleYear: cy,
          cycleStart: cStart,
          cycleEnd: cEnd,
          cycleQuota: effectiveQuota,
          cycleUsed: usedInCycle,
          cycleRemaining: remInCycle
        };
      }

      const activeStat = yearStats[activeCycleYear] || {
        cycleYear: activeCycleYear,
        cycleStart: buildAnchorDateForYear(activeCycleYear, anchorMonthIdx, anchorDay),
        cycleEnd: akhirBerlaku(buildAnchorDateForYear(activeCycleYear, anchorMonthIdx, anchorDay), cycleLenMonths),
        cycleQuota: getEffectiveHakCutiForCycleYear(activeCycleYear),
        cycleUsed: 0,
        cycleRemaining: getEffectiveHakCutiForCycleYear(activeCycleYear)
      };

      const nextCycleYear = activeCycleYear + 1;
      const nextStat = yearStats[nextCycleYear] || {
        cycleYear: nextCycleYear,
        cycleQuota: getEffectiveHakCutiForCycleYear(nextCycleYear),
        cycleRemaining: getEffectiveHakCutiForCycleYear(nextCycleYear) - jumlahBon(nextCycleYear)
      };

      return {
        hasCycle: true,
        cycleIndex: activeCycleYear,
        ...activeStat,
        leftVisualYear: String(activeCycleYear),
        leftVisualVal: activeStat.cycleRemaining,
        rightVisualYear: String(nextCycleYear),
        rightVisualVal: nextStat.cycleRemaining,
        dateStatusMap
      };
    }

    function formatSignedCycleVal(val) {
      const n = Number(val) || 0;
      if (n > 0) return `+${n}`;
      return `${n}`;
    }

    function applyCycleDeltaStyle(el, val) {
      if (!el) return;
      const n = Number(val) || 0;
      el.classList.remove("is-pos", "is-neg", "is-zero");
      if (n > 0) el.classList.add("is-pos");
      else if (n < 0) el.classList.add("is-neg");
      else el.classList.add("is-zero");
    }

    function syncHakCutiInputVisual(cycleYear, currentInputVal) {
      const hakSelect = document.getElementById("cutiHakSelect");
      if (!hakSelect) return;
      const savedHak = getSavedHakCutiForCycleYear(cycleYear);
      const parsedCur = currentInputVal === "" ? null : Math.max(0, Math.floor(Number(currentInputVal) || 0));
      const isSavedMatch = savedHak !== null && parsedCur === savedHak;
      hakSelect.classList.toggle("is-saved", isSavedMatch);
    }

    function syncCutiUI() {
      const cd = ensureCutiData();
      const turunInput = document.getElementById("cutiTurunDateInput");
      const turunDisplay = document.getElementById("cutiTurunDisplayBox");
      const hakSelect = document.getElementById("cutiHakSelect");
      const masaBox = document.getElementById("cutiMasaBerlakuBox");
      const prevYrEl = document.getElementById("cutiHistPrevYr");
      const prevValEl = document.getElementById("cutiHistPrevVal");
      const nextYrEl = document.getElementById("cutiHistNextYr");
      const nextValEl = document.getElementById("cutiHistNextVal");
      const summaryBadge = document.getElementById("calCutiSummaryBadge");
      if (!turunInput || !hakSelect || !masaBox) return;

      const turunVal = cd.turunDate || "";
      turunInput.value = turunVal;

      if (turunDisplay) {
        if (turunVal) {
          turunDisplay.textContent = formatReadableDateStr(turunVal, false, false);
          turunDisplay.classList.remove("is-placeholder");
        } else {
          turunDisplay.textContent = "-- Pilih Tanggal --";
          turunDisplay.classList.add("is-placeholder");
        }
      }

      const refKey = appState.selectedDate || getTodayDateKey();
      const tl = computeCutiCycleTimeline(refKey);
      const activeCycleYear = getCutiCycleYearForDateKey(refKey, turunVal);
      const effectiveHak = getEffectiveHakCutiForCycleYear(activeCycleYear);

      if (document.activeElement !== hakSelect) {
        hakSelect.value = String(effectiveHak);
      }
      syncHakCutiInputVisual(activeCycleYear, hakSelect.value);

      if (turunVal) {
        const activeStart = tl.hasCycle ? tl.cycleStart : turunVal;
        const exp11 = tl.hasCycle ? tl.cycleEnd : akhirBerlaku(turunVal, 11);
        if (turunDisplay) {
          turunDisplay.textContent = formatReadableDateStr(activeStart, false, false);
          turunDisplay.classList.remove("is-placeholder");
        }
        masaBox.textContent = `s.d. ${formatReadableDateStr(exp11, false, true)}`;
        cd.masaBerlakuDate = exp11;
        cd.cycleStart = activeStart;
      } else {
        masaBox.textContent = "-- Otomatis +11 Bln --";
        cd.masaBerlakuDate = "";
      }

      const activeMasa = cd.masaBerlakuDate || "";
      const sisaCuti = tl.cycleRemaining;

      const leftYr = tl.leftVisualYear;
      const leftDelta = tl.leftVisualVal;
      const rightYr = tl.rightVisualYear;
      const rightDelta = tl.rightVisualVal;

      if (prevYrEl) prevYrEl.textContent = leftYr;
      if (prevValEl) {
        prevValEl.textContent = formatSignedCycleVal(leftDelta);
        applyCycleDeltaStyle(prevValEl, leftDelta);
      }
      if (nextYrEl) nextYrEl.textContent = rightYr;
      if (nextValEl) {
        nextValEl.textContent = formatSignedCycleVal(rightDelta);
        applyCycleDeltaStyle(nextValEl, rightDelta);
      }

      const cbStat = computeCutiBesarStatus(refKey);
      const cbTurunInput = document.getElementById("cbTurunDateInput");
      const cbTurunDisplay = document.getElementById("cbTurunDisplayBox");
      const cbMasaBox = document.getElementById("cbMasaBerlakuBox");
      const cbHakBox = document.getElementById("cbHakBox");
      const cbSisaBox = document.getElementById("cbSisaBox");
      const cbReasonBox = document.getElementById("cbReasonInfoBox");

      if (cbTurunInput) cbTurunInput.value = cbStat.turun || "";
      if (cbTurunDisplay) {
        if (cbStat.turun) {
          cbTurunDisplay.textContent = formatYearOnlyLabel(cbStat.turun);
          cbTurunDisplay.classList.remove("is-placeholder");
        } else {
          cbTurunDisplay.textContent = "-- Pilih Tanggal --";
          cbTurunDisplay.classList.add("is-placeholder");
        }
      }
      if (cbMasaBox) {
        cbMasaBox.textContent = cbStat.berlaku ? formatYearOnlyLabel(cbStat.berlaku) : "-- +10 Tahun --";
      }
      if (cbHakBox) cbHakBox.textContent = "15";
      if (cbSisaBox) cbSisaBox.textContent = cbStat.statusLabel;
      if (cbReasonBox) {
        if (!cbStat.turun) {
          cbReasonBox.textContent = "CB disembunyikan: Tanggal turun CB belum diinput (sisa tampil 0).";
        } else if (cbStat.statusReason === "before_start") {
          cbReasonBox.textContent = `CB disembunyikan: Tanggal ${formatYearOnlyLabel(cbStat.acuan)} belum masuk tanggal turun ${formatYearOnlyLabel(cbStat.turun)}.`;
        } else if (cbStat.statusReason === "expired") {
          cbReasonBox.textContent = `CB disembunyikan: Tanggal ${formatYearOnlyLabel(cbStat.acuan)} melewati masa berlaku ${formatYearOnlyLabel(cbStat.berlaku)}.`;
        } else if (cbStat.statusReason === "exhausted") {
          cbReasonBox.textContent = "CB disembunyikan: Kuota 15 hari sudah habis terpakai (sisa 0).";
        } else {
          cbReasonBox.textContent = `CB aktif (${formatYearOnlyLabel(cbStat.turun)} s.d. ${formatYearOnlyLabel(cbStat.berlaku)}) • Terpakai ${cbStat.usedInWindow}/15.`;
        }
      }

      if (summaryBadge) {
        const ctText = activeMasa
          ? `CT (Sisa ${sisaCuti} • s.d. ${formatReadableDateStr(activeMasa, true, true)})`
          : `CT (Sisa ${sisaCuti})`;
        const cbText = `CB (Sisa ${cbStat.statusLabel})`;
        summaryBadge.innerHTML = `<span style="color:${sisaCuti < 0 ? "var(--red)" : "var(--accent)"}">${ctText}</span><br><span style="color:${cbStat.isEligibleForNewDate ? "var(--amber)" : "var(--muted)"}">${cbText}</span>`;
      }

      syncLeaveDropdownVisibility(refKey);
      syncCutiSearchButtons();
      syncCbSearchButtons();
    }

    function saveCutiYearHak() {
      const cd = ensureCutiData();
      const hakSelect = document.getElementById("cutiHakSelect");
      if (!hakSelect) return;
      const refKey = window.cutiAcuan?.() || appState.selectedDate || getTodayDateKey();
      const activeCycleYear = getCutiCycleYearForDateKey(refKey, cd.turunDate || "");
      const rawStr = String(hakSelect.value ?? "").trim();
      const cleanVal = rawStr === "" ? 12 : Math.max(0, Math.floor(Number(rawStr) || 0));

      const map = ensureCutiYearlyRightsMap();
      map[String(activeCycleYear)] = { hak: cleanVal, saved: true };
      cd.hakCuti = cleanVal;
      hakSelect.value = String(cleanVal);

      saveState();
      renderCalendar();
      syncCutiUI();

      const btn = document.getElementById("saveCutiYearBtn");
      if (btn) {
        const orig = btn.textContent;
        btn.textContent = "Tersimpan ✓";
        setTimeout(() => { btn.textContent = orig; }, 900);
      }
    }

    let resetCutiConfirmTimer = null;
    let resetCutiArmed = false;
    let resetConfirmTarget = "CT";

    function disarmResetCutiButton() {
      resetCutiArmed = false;
      resetConfirmTarget = "CT";
      if (resetCutiConfirmTimer) {
        clearTimeout(resetCutiConfirmTimer);
        resetCutiConfirmTimer = null;
      }
      const btnCt = document.getElementById("resetCutiYearBtn");
      if (btnCt) {
        btnCt.textContent = "Reset";
        btnCt.classList.remove("is-confirm-armed");
      }
      const btnCb = document.getElementById("resetCbRuleBtn");
      if (btnCb) {
        btnCb.textContent = "Reset";
        btnCb.classList.remove("is-confirm-armed");
      }
      const overlay = document.getElementById("cutiCardConfirmOverlay");
      if (overlay) {
        overlay.classList.remove("open");
      }
    }

    function getActiveCutiCycleRange(refKey) {
      const cd = ensureCutiData();
      const tl = computeCutiCycleTimeline(refKey);
      if (tl.hasCycle && tl.cycleStart && tl.cycleEnd) {
        const [, mStr, dStr] = (cd.turunDate || "").split("-");
        const mIdx = Math.max(0, (Number(mStr) || 1) - 1);
        const dNum = Number(dStr) || 1;
        const nextCycleStart = buildAnchorDateForYear(Number(tl.cycleIndex) + 1, mIdx, dNum);
        const [ny, nm, nd] = nextCycleStart.split("-").map(Number);
        const nextDayObj = new Date(Date.UTC(ny, (nm || 1) - 1, (nd || 1) - 1));
        const inclusiveEnd = `${nextDayObj.getUTCFullYear()}-${pad(nextDayObj.getUTCMonth() + 1)}-${pad(nextDayObj.getUTCDate())}`;
        return { start: tl.cycleStart, end: inclusiveEnd };
      }
      const yr = String((refKey || "").split("-")[0] || appState.year);
      return { start: `${yr}-01-01`, end: `${yr}-12-31` };
    }

    function executeResetCutiCycle() {
      const cd = ensureCutiData();
      const refKey = window.cutiAcuan?.() || appState.selectedDate || formatDateKey(appState.year, appState.month, 1);
      const range = getActiveCutiCycleRange(refKey);
      const activeCycleYear = getCutiCycleYearForDateKey(refKey, cd.turunDate || "");

      Object.keys(cd.markedDates || {}).forEach((k) => {
        if (/^\d{4}-\d{2}-\d{2}$/.test(k) && k >= range.start && k <= range.end) {
          delete cd.markedDates[k];
        }
      });

      Object.keys(appState.entries || {}).forEach((k) => {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(k) || k < range.start || k > range.end) return;
        const e = appState.entries[k];
        if (e && e.presetId === "cuti_sakit") {
          const lt = normalizeLeaveSubType(e.leaveType);
          if (lt === "CT") {
            delete appState.entries[k];
          }
        }
      });

      const map = ensureCutiYearlyRightsMap();
      delete map[String(activeCycleYear)];

      disarmResetCutiButton();
      saveState();
      renderCalendar();
      loadEditorForSelectedDate();
      renderSlip();
    }

    function resetCutiForSelectedYear() {
      const refKey = window.cutiAcuan?.() || appState.selectedDate || formatDateKey(appState.year, appState.month, 1);
      const range = getActiveCutiCycleRange(refKey);
      const overlay = document.getElementById("cutiCardConfirmOverlay");
      const descEl = document.getElementById("cutiConfirmCycleDesc");
      const btn = document.getElementById("resetCutiYearBtn");

      if (!resetCutiArmed || resetConfirmTarget !== "CT") {
        resetCutiArmed = true;
        resetConfirmTarget = "CT";
        if (btn) btn.classList.add("is-confirm-armed");
        if (descEl) {
          descEl.textContent = `Hapus Cuti Tahunan siklus ${formatReadableDateStr(range.start, true, true)} – ${formatReadableDateStr(range.end, true, true)}?`;
        }
        if (overlay) overlay.classList.add("open");
        if (resetCutiConfirmTimer) clearTimeout(resetCutiConfirmTimer);
        resetCutiConfirmTimer = setTimeout(() => {
          disarmResetCutiButton();
        }, 5000);
        return;
      }
      executeResetCutiCycle();
    }

    function requestResetCbConfirmation() {
      const cbStat = computeCutiBesarStatus();
      const overlay = document.getElementById("cutiCardConfirmOverlay");
      const descEl = document.getElementById("cutiConfirmCycleDesc");
      const btn = document.getElementById("resetCbRuleBtn");

      if (!resetCutiArmed || resetConfirmTarget !== "CB") {
        resetCutiArmed = true;
        resetConfirmTarget = "CB";
        if (btn) btn.classList.add("is-confirm-armed");
        if (descEl) {
          descEl.textContent = cbStat.turun
            ? `Hapus data Cuti Besar (${formatYearOnlyLabel(cbStat.turun)} – ${formatYearOnlyLabel(cbStat.berlaku)})?`
            : "Hapus data Cuti Besar?";
        }
        if (overlay) overlay.classList.add("open");
        if (resetCutiConfirmTimer) clearTimeout(resetCutiConfirmTimer);
        resetCutiConfirmTimer = setTimeout(() => {
          disarmResetCutiButton();
        }, 5000);
        return;
      }
      executeResetCbData();
    }
