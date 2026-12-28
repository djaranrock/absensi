    // (STORAGE_KEY dipindah ke data.js)

    // (Konstanta & pembantu tanggal dipindah ke aturan.js: HOLIDAYS_ID, MONTHS, SHIFT_META, pad, formatDateKey, getTodayDateKey, getPeriodOfDay)

    // (State & simpan/muat dipindah ke data.js: defaultState, appState, loadState, saveState)

    // (Aturan hitung dipindah ke aturan.js: tarif, gaji, minggu ISO, hari libur, shift, status, evaluateEntry)

    // (Logika cuti & cuti besar dipindah ke cuti.js: ensureCutiData ... computeCutiCycleTimeline)

    // (Kalender & editor harian dipindah ke kalender.js: initMonthSelectors ... deleteDayEntry)

    // (Slip & pengaturan dipindah ke slip.js: formatSlipNum ... saveConfigInputs)

    function initNavigation() {
      document.querySelectorAll(".nav-btn").forEach(btn => {
        btn.addEventListener("click", () => {
          const target = btn.dataset.target;
          document.querySelectorAll(".nav-btn").forEach(b => b.classList.toggle("active", b === btn));
          document.querySelectorAll(".view").forEach(v => v.classList.toggle("active", v.id === target));
          if (target === "view-slip") {
            loadConfigInputs();
            renderSlip();
          }
        });
      });

      document.querySelectorAll(".period-tab").forEach(tab => {
        tab.addEventListener("click", () => {
          appState.activePeriod = tab.dataset.period;
          saveState();
          renderSlip();
        });
      });
    }

    function toggleJamKerjaDropdown(forceOpen) {
      const panel = document.getElementById("jamKerjaPanel");
      const btn = document.getElementById("toggleJamKerjaBtn");
      const chev = document.getElementById("jamKerjaChevron");
      if (!panel || !btn) return;
      const shouldOpen = typeof forceOpen === "boolean" ? forceOpen : !panel.classList.contains("open");
      panel.classList.toggle("open", shouldOpen);
      btn.classList.toggle("open", shouldOpen);
      btn.setAttribute("aria-expanded", shouldOpen ? "true" : "false");
      if (chev) chev.textContent = shouldOpen ? "▴" : "▾";
    }

    function getDerivedJamKerjaLabel(shiftCode, presetId, dateKey, existingEntry) {
      const sh = shiftCode || "";
      const pid = presetId || "15:15";
      if (!sh) return "OFF / Kosong";
      if (pid === "cuti_sakit") {
        const lt = normalizeLeaveSubType((existingEntry && existingEntry.leaveType) || (document.getElementById("leaveSubTypeSelect") && document.getElementById("leaveSubTypeSelect").value) || "CT");
        if (lt === "S") return "Sakit (S)";
        if (lt === "CB") return "Cuti Besar (CB)";
        if (lt === "BC") return "Bon Cuti (BC)";
        return "Cuti Tahunan (CT)";
      }
      if (pid === "permisi_mangkir") {
        const pt = (existingEntry && existingEntry.permitType) || (document.getElementById("permitSubTypeSelect") && document.getElementById("permitSubTypeSelect").value) || "PERMISI";
        return pt === "MANGKIR" ? "Mangkir (MK)" : "Permisi (PM)";
      }
      if (pid === "pulang_awal") {
        const eo = (existingEntry && existingEntry.earlyOutTime) || (document.getElementById("earlyOutTime") && document.getElementById("earlyOutTime").value) || "";
        return eo ? `PA ${eo}` : "Pulang awal (PA)";
      }
      const list = getStatusList(sh, dateKey);
      const found = list.find(x => x.id === pid);
      if (found) return found.label;
      return SHIFT_META[sh] ? SHIFT_META[sh].label : "Normal";
    }

    function syncJamKerjaSummaryBadge() {
      const badge = document.getElementById("jamKerjaSummaryBadge");
      if (!badge) return;
      const key = appState.selectedDate || "2026-12-07";
      const [y, m, d] = key.split("-").map(Number);
      const shortDate = `${d} ${MONTHS[m - 1].slice(0, 3)} ${y}`;
      const noteInput = document.getElementById("dayNote");
      const liveNote = noteInput ? noteInput.value.trim() : "";
      const existing = appState.entries && appState.entries[key];
      const noteText = liveNote || (existing && existing.note ? String(existing.note).trim() : "");
      const notePart = noteText ? ` • ${noteText}` : "";

      if (isCalendarOffDate(key)) {
        badge.textContent = `(${shortDate} • OFF${notePart})`;
        return;
      }
      if (!existing) {
        badge.textContent = `(${shortDate} • Kosong${notePart})`;
        return;
      }
      const shCode = existing.shift || "";
      const pidCode = existing.presetId || "15:15";
      const metaCode = shCode && SHIFT_META[shCode] ? SHIFT_META[shCode].code : "OFF";
      const jamVal = getDerivedJamKerjaLabel(shCode, pidCode, key, existing);
      const ev = evaluateEntry(existing, key);
      const hrsTag = ev.pureHours !== 0 ? ` • ${fmtPureSigned(ev.pureHours)}j` : "";
      badge.textContent = `(${shortDate} • ${metaCode} • ${jamVal}${hrsTag}${notePart})`;
    }

    function toggleCalCutiDropdown(forceOpen) {
      const panelCt = document.getElementById("cutiTahunanPanel");
      const panelCb = document.getElementById("cutiBesarPanel");
      const btn = document.getElementById("toggleCalCutiBtn");
      const chev = document.getElementById("calCutiChevron");
      if (!panelCt || !panelCb || !btn) return;
      const isCurrentlyClosed = panelCt.style.display === "none" || panelCb.style.display === "none";
      const shouldOpen = typeof forceOpen === "boolean" ? forceOpen : isCurrentlyClosed;
      panelCt.style.display = shouldOpen ? "block" : "none";
      panelCb.style.display = shouldOpen ? "block" : "none";
      btn.classList.toggle("open", shouldOpen);
      btn.setAttribute("aria-expanded", shouldOpen ? "true" : "false");
      if (chev) chev.textContent = shouldOpen ? "▴" : "▾";
      if (shouldOpen) syncCutiUI();
    }

    // (Tampilan & reset cuti dipindah ke cuti.js: formatSignedCycleVal ... requestResetCbConfirmation)

    // (Reset semua data dipindah ke data.js: resetAllConfirmTimer, disarmResetAllButton, armResetAllConfirmation, executeResetAllData)

    function renderAll() {
      renderCalendar();
      loadEditorForSelectedDate();
      renderSlip();
    }

    document.getElementById("shiftSelect").addEventListener("change", () => {
      populateStatusOptions();
      updateJamKerjaInfoAndCatatan();
    });
    document.getElementById("outPresetSelect").addEventListener("change", toggleStatusSubInputs);
    document.getElementById("earlyOutTime").addEventListener("input", syncJamKerjaSummaryBadge);
    document.getElementById("dayNote").addEventListener("input", updateJamKerjaInfoAndCatatan);

    const ijinKeluarInpEl = document.getElementById("ijinKeluarInput");
    if (ijinKeluarInpEl) {
      ijinKeluarInpEl.addEventListener("focus", () => {
        if (ijinKeluarInpEl.disabled) return;
        if (parseCommaNum(ijinKeluarInpEl.value) === 0) {
          ijinKeluarInpEl.value = "";
        }
      });
      const sanitizeIjinField = (ev) => {
        const key = appState.selectedDate || getTodayDateKey();
        if (!isIjinKeluarAllowedForDate(key)) {
          ijinKeluarInpEl.value = "0";
          ijinKeluarInpEl.disabled = true;
          return;
        }
        let cleaned = clampJobDecimalInput(ijinKeluarInpEl.value, ev.type === "change" || ev.type === "blur");
        let numVal = Math.max(0, parseCommaNum(cleaned));
        if (numVal > 2) {
          numVal = 2;
          cleaned = fmtCommaNum(2, 2);
        }
        if (ev.type === "change" || ev.type === "blur") {
          cleaned = fmtCommaNum(numVal, 2);
        }
        if (ijinKeluarInpEl.value !== cleaned) {
          ijinKeluarInpEl.value = cleaned;
        }
      };
      ijinKeluarInpEl.addEventListener("input", sanitizeIjinField);
      ijinKeluarInpEl.addEventListener("change", sanitizeIjinField);
      ijinKeluarInpEl.addEventListener("blur", sanitizeIjinField);
    }

    document.getElementById("toggleCalEditBtn").addEventListener("click", () => toggleCalEditDropdown());
    document.getElementById("calEditDaySelect").addEventListener("change", syncCalEditPanel);
    document.getElementById("saveCalMetaBtn").addEventListener("click", saveCalMetaEntry);
    document.getElementById("clearCalMetaBtn").addEventListener("click", clearCalMetaEntry);
    document.getElementById("saveDayBtn").addEventListener("click", saveDayEntry);
    document.getElementById("clearDayBtn").addEventListener("click", deleteDayEntry);
    document.getElementById("saveCfgBtn").addEventListener("click", saveConfigInputs);

    function refreshHourlyPreviewFromInputs() {
      const effDate = getActiveEffectiveDateForView();
      const prevGpFull = appState.config.gpFull;
      const prevRice = appState.config.rice;
      appState.config.gpFull = Number(document.getElementById("cfgGpFull").value) || 0;
      appState.config.rice = Number(document.getElementById("cfgRice").value) || 0;
      document.getElementById("cfgHourlyPreview").textContent = `${formatRupiah(getHourlyRate(appState.activePeriod, effDate))} / jam`;
      appState.config.gpFull = prevGpFull;
      appState.config.rice = prevRice;
      syncNominalZeroGrayState();
    }

    document.getElementById("cfgGpFull").addEventListener("input", refreshHourlyPreviewFromInputs);
    document.getElementById("cfgRice").addEventListener("input", refreshHourlyPreviewFromInputs);
    document.querySelectorAll("input.nominal-zero-gray").forEach(inp => {
      inp.addEventListener("focus", () => {
        if (inp.disabled) return;
        const raw = String(inp.value ?? "").trim();
        if (raw === "" || Number(raw) === 0) {
          inp.value = "";
        }
      });
      inp.addEventListener("blur", () => {
        if (String(inp.value ?? "").trim() === "") {
          inp.value = "0";
        }
        syncNominalZeroGrayState();
      });
      inp.addEventListener("input", syncNominalZeroGrayState);
      inp.addEventListener("change", syncNominalZeroGrayState);
    });

    function getSelectedWeekVisualMeta() {
      const parts = (appState.selectedDate || "2026-12-05").split("-").map(Number);
      const sy = parts[0] || appState.year;
      const sm = (parts[1] || (appState.month + 1)) - 1;
      const sd = parts[2] || 5;
      const wkInfo = getIsoWeekInfo(sy, sm, sd);
      const wkNum = wkInfo.week;
      return {
        year: sy,
        isoYear: wkInfo.isoYear,
        monthIdx: sm,
        day: sd,
        weekNum: wkNum,
        weekKey: wkInfo.isoYear + "-W" + pad(wkNum),
        isEvenWeek: (wkNum % 2 === 0),
        parityLabel: (wkNum % 2 === 0) ? "Minggu Genap" : "Minggu Ganjil"
      };
    }

    function formatShiftVisualTitle(code) {
      if (code === "SHIFT_A") return "Shift A";
      if (code === "SHIFT_B") return "Shift B";
      return "NS";
    }

    function syncCalShiftPanel() {
      const sp = appState.shiftPlanner || defaultState().shiftPlanner;
      const shSel = document.getElementById("shiftOptionSelect");
      const wkTimeSel = document.getElementById("waktuOptionSelect");
      const scpSel = document.getElementById("cakupanOptionSelect");
      const badge = document.getElementById("calShiftStatusBadge");
      const info = document.getElementById("calShiftVisualInfo");
      if (!shSel || !wkTimeSel || !scpSel) return;

      shSel.value = sp.shiftChoice || "NS";
      wkTimeSel.value = sp.waktuChoice || "PAGI";
      scpSel.value = sp.scopeChoice || "1_MINGGU";

      const wkMeta = getSelectedWeekVisualMeta();
      const activeShiftText = formatShiftVisualTitle(sp.appliedLabel || "NS");
      const isNightMarked = Boolean(sp.weekNightMap && sp.weekNightMap[wkMeta.weekKey]);
      const waktuText = isNightMarked ? "Malam" : "Pagi";

      if (badge) {
        badge.textContent = "(" + activeShiftText + " • " + waktuText + " • " + wkMeta.parityLabel + ")";
      }
      if (info) {
        info.textContent = "Visual saja: " + wkMeta.day + " " + MONTHS[wkMeta.monthIdx].slice(0, 3) + " = W" + wkMeta.weekNum + " (" + wkMeta.parityLabel + "). OFF tampil otomatis di Minggu, Libur Nasional, dan Sabtu di minggu Malam (S3/S4 dikosongkan).";
      }
    }

    function toggleCalShiftDropdown(forceOpen) {
      const panel = document.getElementById("calShiftPanel");
      const btn = document.getElementById("toggleCalShiftBtn");
      const chev = document.getElementById("calShiftChevron");
      if (!panel || !btn) return;
      const shouldOpen = typeof forceOpen === "boolean" ? forceOpen : !panel.classList.contains("open");
      panel.classList.toggle("open", shouldOpen);
      btn.classList.toggle("open", shouldOpen);
      btn.setAttribute("aria-expanded", shouldOpen ? "true" : "false");
      if (chev) chev.textContent = shouldOpen ? "▴" : "▾";
      if (shouldOpen) syncCalShiftPanel();
    }

    function applyCalShiftVisual() {
      if (!appState.shiftPlanner) appState.shiftPlanner = defaultState().shiftPlanner;
      if (!appState.shiftPlanner.weekNightMap) appState.shiftPlanner.weekNightMap = {};

      const shSel = document.getElementById("shiftOptionSelect");
      const wkTimeSel = document.getElementById("waktuOptionSelect");
      const scpSel = document.getElementById("cakupanOptionSelect");
      const wkMeta = getSelectedWeekVisualMeta();

      const chosenShift = shSel ? shSel.value : "NS";
      const chosenWaktu = wkTimeSel ? wkTimeSel.value : "PAGI";
      const chosenScope = scpSel ? scpSel.value : "1_MINGGU";

      appState.shiftPlanner.shiftChoice = chosenShift;
      appState.shiftPlanner.waktuChoice = chosenWaktu;
      appState.shiftPlanner.scopeChoice = chosenScope;
      appState.shiftPlanner.appliedLabel = chosenShift;

      if (chosenScope === "1_TAHUN") {
        const startIsNight = (chosenWaktu === "MALAM");
        const targetParityEven = wkMeta.isEvenWeek;
        listIsoWeekKeys(wkMeta.isoYear).forEach((wk) => {
          const sameParityAsClicked = ((wk.week % 2 === 0) === targetParityEven);
          const weekNightFlag = sameParityAsClicked ? startIsNight : !startIsNight;
          if (weekNightFlag) {
            appState.shiftPlanner.weekNightMap[wk.key] = true;
          } else {
            delete appState.shiftPlanner.weekNightMap[wk.key];
          }
        });
      } else {
        if (chosenWaktu === "MALAM") {
          appState.shiftPlanner.weekNightMap[wkMeta.weekKey] = true;
        } else {
          delete appState.shiftPlanner.weekNightMap[wkMeta.weekKey];
        }
      }

      saveState();
      syncCalShiftPanel();
      renderCalendar();
      loadEditorForSelectedDate();
    }

    function resetCalShiftVisual() {
      const wkMeta = getSelectedWeekVisualMeta();
      const targetYear = String(wkMeta.isoYear || wkMeta.year || appState.year);
      const prefix = targetYear + "-W";

      if (!appState.shiftPlanner) {
        appState.shiftPlanner = defaultState().shiftPlanner;
      }
      if (!appState.shiftPlanner.weekNightMap) {
        appState.shiftPlanner.weekNightMap = {};
      }

      Object.keys(appState.shiftPlanner.weekNightMap).forEach((wkKey) => {
        if (String(wkKey).startsWith(prefix)) {
          delete appState.shiftPlanner.weekNightMap[wkKey];
        }
      });

      appState.shiftPlanner.appliedLabel = "NS";
      appState.shiftPlanner.shiftChoice = "NS";
      appState.shiftPlanner.waktuChoice = "PAGI";
      appState.shiftPlanner.scopeChoice = "1_TAHUN";

      saveState();
      syncCalShiftPanel();
      renderCalendar();
      loadEditorForSelectedDate();
    }

    document.getElementById("toggleCalShiftBtn").addEventListener("click", function () {
      toggleCalShiftDropdown();
    });
    document.getElementById("applyCalShiftVisualBtn").addEventListener("click", applyCalShiftVisual);
    document.getElementById("resetCalShiftVisualBtn").addEventListener("click", resetCalShiftVisual);
    syncCalShiftPanel();

    const toggleJamKerjaBtnEl = document.getElementById("toggleJamKerjaBtn");
    if (toggleJamKerjaBtnEl) {
      toggleJamKerjaBtnEl.addEventListener("click", () => toggleJamKerjaDropdown());
    }

    const toggleCutiPanelBtn = document.getElementById("toggleCalCutiBtn");
    if (toggleCutiPanelBtn) {
      toggleCutiPanelBtn.addEventListener("click", () => toggleCalCutiDropdown());
    }

    const leaveTypeEl = document.getElementById("leaveSubTypeSelect");
    if (leaveTypeEl) {
      leaveTypeEl.addEventListener("change", () => {
        syncJamKerjaSummaryBadge();
      });
    }

    const permitTypeEl = document.getElementById("permitSubTypeSelect");
    if (permitTypeEl) {
      permitTypeEl.addEventListener("change", () => {
        syncJamKerjaSummaryBadge();
      });
    }

    const cutiTurunEl = document.getElementById("cutiTurunDateInput");
    if (cutiTurunEl) {
      cutiTurunEl.addEventListener("change", () => {
        const cd = ensureCutiData();
        const val = cutiTurunEl.value || "";
        cd.turunDate = val;
        cd.masaBerlakuDate = val ? akhirBerlaku(val, 11) : "";
        if (val && (cd.hakCuti === undefined || cd.hakCuti === null || cd.hakCuti === "")) {
          cd.hakCuti = 12;
        }
        saveState();
        renderCalendar();
        syncCutiUI();
      });
    }

    const cutiHakEl = document.getElementById("cutiHakSelect");
    if (cutiHakEl) {
      cutiHakEl.addEventListener("input", () => {
        const cd = ensureCutiData();
        const refKey = appState.selectedDate || getTodayDateKey();
        const activeCycleYear = getCutiCycleYearForDateKey(refKey, cd.turunDate || "");
        const rawStr = String(cutiHakEl.value ?? "").trim();
        if (rawStr !== "") {
          const cleanNum = Math.max(0, Math.floor(Number(rawStr) || 0));
          if (String(cleanNum) !== rawStr) {
            cutiHakEl.value = String(cleanNum);
          }
        }
        syncHakCutiInputVisual(activeCycleYear, cutiHakEl.value);
      });

      cutiHakEl.addEventListener("blur", () => {
        const cd = ensureCutiData();
        const refKey = appState.selectedDate || getTodayDateKey();
        const activeCycleYear = getCutiCycleYearForDateKey(refKey, cd.turunDate || "");
        const rawStr = String(cutiHakEl.value ?? "").trim();
        if (rawStr === "") {
          cutiHakEl.value = String(getEffectiveHakCutiForCycleYear(activeCycleYear));
        }
        syncHakCutiInputVisual(activeCycleYear, cutiHakEl.value);
      });
    }

    const saveCutiYearBtnEl = document.getElementById("saveCutiYearBtn");
    if (saveCutiYearBtnEl) {
      saveCutiYearBtnEl.addEventListener("click", saveCutiYearHak);
    }

    function getAllRecordedCutiDatesSorted() {
      const cd = ensureCutiData();
      const set = new Set();
      Object.keys(cd.markedDates || {}).forEach(k => {
        if (cd.markedDates[k] && /^\d{4}-\d{2}-\d{2}$/.test(k)) set.add(k);
      });
      Object.keys(appState.entries || {}).forEach(k => {
        if (/^\d{4}-\d{2}-\d{2}$/.test(k) && isDateCutiInput(k)) set.add(k);
      });
      return Array.from(set).sort();
    }

    function findCutiDateInDirection(direction) {
      const list = getAllRecordedCutiDatesSorted();
      if (!list.length) return null;
      const curKey = appState.selectedDate || getTodayDateKey();
      if (direction < 0) {
        for (let i = list.length - 1; i >= 0; i--) {
          if (list[i] < curKey) return list[i];
        }
        return null;
      } else {
        for (let i = 0; i < list.length; i++) {
          if (list[i] > curKey) return list[i];
        }
        return null;
      }
    }

    function syncCutiSearchButtons() {
      const prevBtn = document.getElementById("searchCutiPrevBtn");
      const nextBtn = document.getElementById("searchCutiNextBtn");
      if (prevBtn) prevBtn.disabled = !findCutiDateInDirection(-1);
      if (nextBtn) nextBtn.disabled = !findCutiDateInDirection(1);
    }

    function jumpToCutiInDirection(direction) {
      const targetKey = findCutiDateInDirection(direction);
      if (!targetKey) {
        syncCutiSearchButtons();
        return;
      }
      const [ty, tm, td] = targetKey.split("-").map(Number);
      appState.year = ty;
      appState.month = (tm || 1) - 1;
      appState.selectedDate = targetKey;
      appState.activePeriod = getPeriodOfDay(td || 1);
      saveState();
      renderCalendar();
      loadEditorForSelectedDate();
      syncCalShiftPanel();
      renderSlip();
    }

    const searchCutiPrevBtnEl = document.getElementById("searchCutiPrevBtn");
    if (searchCutiPrevBtnEl) {
      searchCutiPrevBtnEl.addEventListener("click", () => jumpToCutiInDirection(-1));
    }
    const searchCutiNextBtnEl = document.getElementById("searchCutiNextBtn");
    if (searchCutiNextBtnEl) {
      searchCutiNextBtnEl.addEventListener("click", () => jumpToCutiInDirection(1));
    }

    const resetCutiYearBtnEl = document.getElementById("resetCutiYearBtn");
    if (resetCutiYearBtnEl) {
      resetCutiYearBtnEl.addEventListener("click", resetCutiForSelectedYear);
    }
    const confirmResetCutiYesBtnEl = document.getElementById("confirmResetCutiYesBtn");
    if (confirmResetCutiYesBtnEl) {
      confirmResetCutiYesBtnEl.addEventListener("click", (ev) => {
        ev.stopPropagation();
        if (resetConfirmTarget === "CB") {
          executeResetCbData();
        } else {
          executeResetCutiCycle();
        }
      });
    }
    const confirmResetCutiNoBtnEl = document.getElementById("confirmResetCutiNoBtn");
    if (confirmResetCutiNoBtnEl) {
      confirmResetCutiNoBtnEl.addEventListener("click", (ev) => {
        ev.stopPropagation();
        disarmResetCutiButton();
      });
    }

    const resetAllDataBtnEl = document.getElementById("resetAllDataBtn");
    if (resetAllDataBtnEl) {
      resetAllDataBtnEl.addEventListener("click", () => {
        const box = document.getElementById("resetAllConfirmBox");
        if (box && box.classList.contains("open")) {
          executeResetAllData();
        } else {
          armResetAllConfirmation();
        }
      });
    }
    const confirmResetAllYesBtnEl = document.getElementById("confirmResetAllYesBtn");
    if (confirmResetAllYesBtnEl) {
      confirmResetAllYesBtnEl.addEventListener("click", (ev) => {
        ev.stopPropagation();
        executeResetAllData();
      });
    }
    const confirmResetAllNoBtnEl = document.getElementById("confirmResetAllNoBtn");
    if (confirmResetAllNoBtnEl) {
      confirmResetAllNoBtnEl.addEventListener("click", (ev) => {
        ev.stopPropagation();
        disarmResetAllButton();
      });
    }

    function setGuidePanelState(panelId, shouldOpen) {
      const panel = document.getElementById(panelId);
      const btn = document.querySelector(`[data-guide-toggle="${panelId}"]`);
      const chev = btn ? btn.querySelector(".guide-chev") : null;
      if (!panel) return;
      panel.classList.toggle("open", shouldOpen);
      if (btn) {
        btn.classList.toggle("open", shouldOpen);
        btn.setAttribute("aria-expanded", shouldOpen ? "true" : "false");
      }
      if (chev) chev.textContent = shouldOpen ? "▴" : "▾";
    }

    document.querySelectorAll("[data-guide-toggle]").forEach(btn => {
      btn.addEventListener("click", () => {
        const panelId = btn.getAttribute("data-guide-toggle");
        const panel = document.getElementById(panelId);
        if (!panel) return;
        const shouldOpen = !panel.classList.contains("open");
        setGuidePanelState(panelId, shouldOpen);
      });
    });

    document.querySelectorAll("[data-open-guide]").forEach(qBtn => {
      qBtn.addEventListener("click", (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        const spec = qBtn.getAttribute("data-open-guide") || "";
        const [cardId, panelId] = spec.split("|");

        document.querySelectorAll(".nav-btn").forEach(b => {
          b.classList.toggle("active", b.dataset.target === "view-info");
        });
        document.querySelectorAll(".view").forEach(v => {
          v.classList.toggle("active", v.id === "view-info");
        });

        if (panelId) {
          setGuidePanelState(panelId, true);
        }

        const targetEl = document.getElementById(cardId) || (panelId ? document.getElementById(panelId) : null);
        if (targetEl) {
          document.querySelectorAll(".guide-card-highlight").forEach(c => c.classList.remove("guide-card-highlight"));
          targetEl.classList.add("guide-card-highlight");
          setTimeout(() => {
            targetEl.classList.remove("guide-card-highlight");
          }, 1800);
          requestAnimationFrame(() => {
            const topbar = document.querySelector(".topbar");
            const headerOffset = (topbar ? topbar.offsetHeight : 56) + 10;
            const yPos = targetEl.getBoundingClientRect().top + window.pageYOffset - headerOffset;
            window.scrollTo({ top: Math.max(0, yPos), behavior: "smooth" });
          });
        }
      });
    });

    (function ensureCleanEmptyCutiInit() {
      const cd = ensureCutiData();
      if (!cd.markedDates || typeof cd.markedDates !== "object") {
        cd.markedDates = {};
      }
      if (!appState.entries || typeof appState.entries !== "object") {
        appState.entries = {};
      }
    })();

    function getAllRecordedCbDatesSorted() {
      const set = new Set();
      Object.keys(appState.entries || {}).forEach(k => {
        if (/^\d{4}-\d{2}-\d{2}$/.test(k) && isDateCbInput(k)) set.add(k);
      });
      return Array.from(set).sort();
    }

    function findCbDateInDirection(direction) {
      const list = getAllRecordedCbDatesSorted();
      if (!list.length) return null;
      const curKey = appState.selectedDate || getTodayDateKey();
      if (direction < 0) {
        for (let i = list.length - 1; i >= 0; i--) {
          if (list[i] < curKey) return list[i];
        }
        return null;
      } else {
        for (let i = 0; i < list.length; i++) {
          if (list[i] > curKey) return list[i];
        }
        return null;
      }
    }

    function syncCbSearchButtons() {
      const prevBtn = document.getElementById("searchCbPrevBtn");
      const nextBtn = document.getElementById("searchCbNextBtn");
      if (prevBtn) prevBtn.disabled = !findCbDateInDirection(-1);
      if (nextBtn) nextBtn.disabled = !findCbDateInDirection(1);
    }

    function jumpToCbInDirection(direction) {
      const targetKey = findCbDateInDirection(direction);
      if (!targetKey) {
        syncCbSearchButtons();
        return;
      }
      const [ty, tm, td] = targetKey.split("-").map(Number);
      appState.year = ty;
      appState.month = (tm || 1) - 1;
      appState.selectedDate = targetKey;
      appState.activePeriod = getPeriodOfDay(td || 1);
      saveState();
      renderCalendar();
      loadEditorForSelectedDate();
      syncCalShiftPanel();
      renderSlip();
    }

    const cbTurunInputEl = document.getElementById("cbTurunDateInput");
    if (cbTurunInputEl) {
      cbTurunInputEl.addEventListener("change", () => {
        const cb = ensureCutiBesarData();
        cb.turunDate = cbTurunInputEl.value || "";
        cb.masaBerlakuDate = cb.turunDate ? computeCbExpiryDateStr(cb.turunDate) : "";
        saveState();
        syncCutiUI();
        renderCalendar();
      });
    }

    const saveCbRuleBtnEl = document.getElementById("saveCbRuleBtn");
    if (saveCbRuleBtnEl) {
      saveCbRuleBtnEl.addEventListener("click", () => {
        const cb = ensureCutiBesarData();
        const inp = document.getElementById("cbTurunDateInput");
        const val = inp ? (inp.value || "") : (cb.turunDate || "");
        cb.turunDate = val;
        cb.masaBerlakuDate = val ? computeCbExpiryDateStr(val) : "";
        cb.hakCuti = 15;
        saveState();
        syncCutiUI();
        renderCalendar();
        const orig = saveCbRuleBtnEl.textContent;
        saveCbRuleBtnEl.textContent = "Tersimpan ✓";
        setTimeout(() => { saveCbRuleBtnEl.textContent = orig; }, 900);
      });
    }

    function executeResetCbData() {
      const cb = ensureCutiBesarData();
      cb.turunDate = "";
      cb.masaBerlakuDate = "";
      cb.hakCuti = 15;
      Object.keys(appState.entries || {}).forEach(k => {
        if (isDateCbInput(k)) {
          delete appState.entries[k];
        }
      });
      disarmResetCutiButton();
      saveState();
      renderCalendar();
      loadEditorForSelectedDate();
      renderSlip();
    }

    const resetCbRuleBtnEl = document.getElementById("resetCbRuleBtn");
    if (resetCbRuleBtnEl) {
      resetCbRuleBtnEl.addEventListener("click", requestResetCbConfirmation);
    }

    const searchCbPrevBtnEl = document.getElementById("searchCbPrevBtn");
    if (searchCbPrevBtnEl) {
      searchCbPrevBtnEl.addEventListener("click", () => jumpToCbInDirection(-1));
    }
    const searchCbNextBtnEl = document.getElementById("searchCbNextBtn");
    if (searchCbNextBtnEl) {
      searchCbNextBtnEl.addEventListener("click", () => jumpToCbInDirection(1));
    }

    initMonthSelectors();
    initNavigation();
    loadConfigInputs();
    renderAll();

    // (Status & state Job/KPI dipindah ke job.js: MAX_JOB_ROWS_PER_DAY, job434*, ensureJobAndKpiState)

    function openTargetView(targetViewId) {
      document.querySelectorAll(".nav-btn").forEach(b => {
        b.classList.toggle("active", b.dataset.target === targetViewId);
      });
      document.querySelectorAll(".view").forEach(v => {
        v.classList.toggle("active", v.id === targetViewId);
      });
      if (targetViewId === "view-slip") {
        loadConfigInputs();
        renderSlip();
      } else if (targetViewId === "view-job") {
        renderJobView();
      } else if (targetViewId === "view-kpi") {
        renderKpiView();
      }
    }

    function bindNavigationTabs() {
      document.querySelectorAll(".nav-btn").forEach(btn => {
        btn.onclick = () => {
          openTargetView(btn.dataset.target);
        };
      });

      document.querySelectorAll(".period-tab").forEach(tab => {
        tab.onclick = () => {
          appState.activePeriod = tab.dataset.period;
          saveState();
          renderSlip();
        };
      });
    }

    // (parseCommaNum & fmtCommaNum dipindah ke job.js)

    // (Pembantu KPI dipindah ke kpi.js: fmtKpiPct, getFullMonSatWeekDates, triggerKpiForWeekDate, triggerKpiForMonth)

    function bindCalendarMonthAndWeekTriggers() {
      ensureJobAndKpiState();
      const hdrTitle = document.getElementById("calHeaderTitle");
      if (hdrTitle) {
        hdrTitle.type = "button";
        hdrTitle.onclick = (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          triggerKpiForMonth(appState.year, appState.month);
        };
      }

      const weekCol = document.getElementById("calWeekCol");
      const grid = document.getElementById("calGrid");
      if (weekCol && grid) {
        const weekEls = Array.from(weekCol.children);
        const allCells = Array.from(grid.children);
        weekEls.forEach((wEl, rIdx) => {
          wEl.classList.add("clickable-week");
          wEl.setAttribute("role", "button");
          wEl.setAttribute("tabindex", "0");
          wEl.title = "Klik untuk buka KPI per W (Senin–Sabtu utuh)";

          const handleWeekTrigger = (ev) => {
            if (ev) {
              ev.preventDefault();
              ev.stopPropagation();
            }
            let pickedDate = null;
            const startCell = rIdx * 7;
            for (let c = 0; c < 7; c++) {
              const cell = allCells[startCell + c];
              if (cell && !cell.classList.contains("empty")) {
                const dk = cell.getAttribute("data-date-key");
                if (dk) {
                  pickedDate = dk;
                  break;
                }
              }
            }
            if (!pickedDate) {
              pickedDate = formatDateKey(appState.year, appState.month, 1);
            }
            triggerKpiForWeekDate(pickedDate);
          };

          wEl.onclick = handleWeekTrigger;
          wEl.onkeydown = (ev) => {
            if (ev.key === "Enter" || ev.key === " ") {
              handleWeekTrigger(ev);
            }
          };
        });
      }
    }

    const _origRenderCalendar = renderCalendar;
    renderCalendar = function () {
      _origRenderCalendar();
      bindCalendarMonthAndWeekTriggers();
    };

    // (Job 434 & hitung KPI kehadiran dipindah ke job.js: getMaxPureOtForShiftDate ... bindJobViewEvents)

    // (Tampilan KPI dipindah ke kpi.js: getDateColorClassForKpi, renderKpiView, bindKpiViewEvents)

    const _origExecuteResetAllData = executeResetAllData;
    executeResetAllData = function () {
      _origExecuteResetAllData();
      ensureJobAndKpiState();
      appState.jobEntries = {};
      appState.kpiActOverrides = {};
      appState.jobSelectedDate = getTodayDateKey();
      appState.kpiView = {
        mode: "W",
        anchorDate: getTodayDateKey()
      };
      job434SearchQuery = "";
      job434ExpandedId = null;
      exitJob434DeleteMode();
      saveState();
      renderJobView();
      renderKpiView();
    };

    ensureJobAndKpiState();
    bindNavigationTabs();
    bindCalendarMonthAndWeekTriggers();
    bindJobViewEvents();
    bindKpiViewEvents();
    renderJobView();
    renderKpiView();

    // --- AUTO-KOLAPS KOLOM EXPAND (TAB ABSENSI & TAB INFO) ---
    function closeAllAbsensiExpandPanels(exceptKey) {
      if (exceptKey !== "calEdit") {
        toggleCalEditDropdown(false);
      }
      if (exceptKey !== "calShift") {
        toggleCalShiftDropdown(false);
      }
      if (exceptKey !== "jamKerja") {
        toggleJamKerjaDropdown(false);
      }
      if (exceptKey !== "cuti") {
        toggleCalCutiDropdown(false);
      }
    }

    function closeAllInfoGuidePanels(exceptPanelId) {
      document.querySelectorAll("#view-info [data-guide-toggle]").forEach(btn => {
        const pid = btn.getAttribute("data-guide-toggle");
        if (pid && pid !== exceptPanelId) {
          setGuidePanelState(pid, false);
        }
      });
    }

    const _origToggleCalEditDropdown = toggleCalEditDropdown;
    toggleCalEditDropdown = function (forceOpen) {
      const panel = document.getElementById("calEditPanel");
      const willOpen = typeof forceOpen === "boolean" ? forceOpen : !(panel && panel.classList.contains("open"));
      if (willOpen) {
        closeAllAbsensiExpandPanels("calEdit");
      }
      _origToggleCalEditDropdown(forceOpen);
    };

    const _origToggleCalShiftDropdown = toggleCalShiftDropdown;
    toggleCalShiftDropdown = function (forceOpen) {
      const panel = document.getElementById("calShiftPanel");
      const willOpen = typeof forceOpen === "boolean" ? forceOpen : !(panel && panel.classList.contains("open"));
      if (willOpen) {
        closeAllAbsensiExpandPanels("calShift");
      }
      _origToggleCalShiftDropdown(forceOpen);
    };

    const _origToggleJamKerjaDropdown = toggleJamKerjaDropdown;
    toggleJamKerjaDropdown = function (forceOpen) {
      const panel = document.getElementById("jamKerjaPanel");
      const willOpen = typeof forceOpen === "boolean" ? forceOpen : !(panel && panel.classList.contains("open"));
      if (willOpen) {
        closeAllAbsensiExpandPanels("jamKerja");
      }
      _origToggleJamKerjaDropdown(forceOpen);
    };

    const _origToggleCalCutiDropdown = toggleCalCutiDropdown;
    toggleCalCutiDropdown = function (forceOpen) {
      const panelCt = document.getElementById("cutiTahunanPanel");
      const panelCb = document.getElementById("cutiBesarPanel");
      const isClosed = !panelCt || !panelCb || panelCt.style.display === "none" || panelCb.style.display === "none";
      const willOpen = typeof forceOpen === "boolean" ? forceOpen : isClosed;
      if (willOpen) {
        closeAllAbsensiExpandPanels("cuti");
      }
      _origToggleCalCutiDropdown(forceOpen);
    };

    const _origSetGuidePanelState = setGuidePanelState;
    setGuidePanelState = function (panelId, shouldOpen) {
      if (shouldOpen) {
        closeAllInfoGuidePanels(panelId);
      }
      _origSetGuidePanelState(panelId, shouldOpen);
    };

    // Tutup otomatis saat klik di luar area panel expand aktif pada Tab Absensi & Tab Info
    document.addEventListener("click", (ev) => {
      const target = ev.target;
      if (!target) return;
      if (target.closest(".sheet, #tombol4, .duaKolom, #tirai")) return;

      // Abaikan tombol '?' pembuka panduan agar transisi ke Tab Info tidak langsung menutup panel
      if (target.closest("[data-open-guide]")) {
        return;
      }

      const absensiView = document.getElementById("view-calendar");
      if (absensiView && absensiView.classList.contains("active")) {
        const insideCalEdit = target.closest(".cal-edit-wrap");
        const insideCalShift = target.closest(".cal-shift-wrap");
        const insideJamKerja = target.closest("#dayEditorCard");
        const insideCuti = target.closest("#cutiCard");
        const insideCalDateCell = target.closest(".day-cell");

        if (!insideCalEdit && !insideCalShift && !insideJamKerja && !insideCuti && !insideCalDateCell) {
          closeAllAbsensiExpandPanels(null);
        }
      }

      const infoView = document.getElementById("view-info");
      if (infoView && infoView.classList.contains("active")) {
        const insideGuideCard = target.closest("#view-info .section-expand-card");
        if (!insideGuideCard) {
          closeAllInfoGuidePanels(null);
        }

        const insideResetDock = target.closest("#guideCardResetAll");
        if (!insideResetDock) {
          disarmResetAllButton();
        }
      }
    }, true);


    // === OLAH DATA INTERACTIVE HANDLERS (V4.4.2) ===
    initOlahDataHandlers(); // (fungsinya sekarang di data.js)


    // (Rekap KPI HTML dipindah ke kpi.js)

    (function bindKpiDownloadButtons() {
      const dlW = document.getElementById("kpiDownloadPerWBtn");
      const dlM = document.getElementById("kpiDownloadPerMBtn");
      if (dlW) {
        dlW.addEventListener("click", (ev) => {
          ev.stopPropagation();
          downloadKpiRecapHtml("W");
        });
      }
      if (dlM) {
        dlM.addEventListener("click", (ev) => {
          ev.stopPropagation();
          downloadKpiRecapHtml("M");
        });
      }
    })();

    // Pastikan semua panel expand pada Tab Absensi tertutup saat pertama kali dibuka
    closeAllAbsensiExpandPanels(null);
  
