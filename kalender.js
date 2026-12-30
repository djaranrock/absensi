    function initMonthSelectors() {
      const mSel = document.getElementById("monthSelect");
      const ySel = document.getElementById("yearSelect");
      mSel.innerHTML = MONTHS.map((m, idx) => `<option value="${idx}">${m}</option>`).join("");
      ySel.innerHTML = "";
      for (let y = 2024; y <= new Date().getFullYear() + 5; y++) {
        ySel.innerHTML += `<option value="${y}">${y}</option>`;
      }
      mSel.value = appState.month;
      ySel.value = appState.year;

      mSel.addEventListener("change", () => {
        appState.month = Number(mSel.value);
        syncSelectedDateToMonth();
        saveState();
        renderAll();
      });

      ySel.addEventListener("change", () => {
        appState.year = Number(ySel.value);
        syncSelectedDateToMonth();
        saveState();
        renderAll();
      });

      document.getElementById("prevMonth").addEventListener("click", () => {
        appState.month--;
        if (appState.month < 0) { appState.month = 11; appState.year--; }
        syncSelectedDateToMonth();
        saveState();
        renderAll();
      });

      document.getElementById("nextMonth").addEventListener("click", () => {
        appState.month++;
        if (appState.month > 11) { appState.month = 0; appState.year++; }
        syncSelectedDateToMonth();
        saveState();
        renderAll();
      });
    }

    function syncSelectedDateToMonth() {
      const daysInMonth = new Date(appState.year, appState.month + 1, 0).getDate();
      const parts = (appState.selectedDate || "2026-12-05").split("-");
      const prevDay = Math.min(Number(parts[2]) || 1, daysInMonth);
      appState.selectedDate = formatDateKey(appState.year, appState.month, prevDay);
      appState.activePeriod = getPeriodOfDay(prevDay);
    }

    function renderCalendar() {
      const y = appState.year;
      const m = appState.month;
      document.getElementById("monthSelect").value = m;
      document.getElementById("yearSelect").value = y;
      document.getElementById("calHeaderTitle").textContent = `${MONTHS[m]} ${y}`;

      const weekCol = document.getElementById("calWeekCol");
      const grid = document.getElementById("calGrid");
      if (weekCol) weekCol.innerHTML = "";
      grid.innerHTML = "";

      const firstDay = new Date(y, m, 1);
      const startOffset = (firstDay.getDay() + 6) % 7;
      const totalDays = new Date(y, m + 1, 0).getDate();

      const rowWeekNums = [];
      let curColIdx = 0;
      for (let i = 0; i < startOffset; i++) {
        const empty = document.createElement("div");
        empty.className = "day-cell empty";
        grid.appendChild(empty);
        if (curColIdx === 0) {
          rowWeekNums.push(getYearWeekNumber(y, m, 1));
        }
        curColIdx++;
      }

      const sp = appState.shiftPlanner || defaultState().shiftPlanner;
      const actualTodayKey = getTodayDateKey();

      const monthItems = [];
      for (let d = 1; d <= totalDays; d++) {
        if (curColIdx % 7 === 0) {
          rowWeekNums.push(getYearWeekNumber(y, m, d));
        }
        curColIdx++;

        const key = formatDateKey(y, m, d);
        const dt = new Date(y, m, d);
        const dow = dt.getDay();
        const isSunday = dow === 0;
        const holidayName = HOLIDAYS_ID[key];
        const dMeta = appState.dateMeta[key] || { color: "default", note: "" };

        if (holidayName) {
          monthItems.push({ d: d, label: holidayName, badge: "Libur", isRed: true });
        }
        if (dMeta.note && String(dMeta.note).trim()) {
          const isRedItem = (dMeta.color === "red") || (dMeta.color !== "black" && (isSunday || Boolean(holidayName)));
          const bdgText = dMeta.color === "red" ? "Merah" : (dMeta.color === "black" ? "Hitam" : "Catatan");
          monthItems.push({ d: d, label: String(dMeta.note).trim(), badge: bdgText, isRed: isRedItem });
        }

        const wkKey = getWeekKey(y, m, d);
        const isNightWeek = Boolean(sp.weekNightMap && sp.weekNightMap[wkKey]);

        const cell = document.createElement("div");
        cell.className = "day-cell";
        cell.setAttribute("data-date-key", key);
        cell.setAttribute("data-day-num", String(d));
        if (isSunday) cell.classList.add("sunday");
        if (holidayName) cell.classList.add("holiday");
        if (dMeta.color === "red") cell.classList.add("force-red");
        if (dMeta.color === "black") cell.classList.add("force-black");
        if (isNightWeek) cell.classList.add("night-week-bg");
        if (key === actualTodayKey) cell.classList.add("today");
        if (key === appState.selectedDate) cell.classList.add("selected");

        const entry = appState.entries[key];
        let badgesHtml = "";
        if (isNationalHolidayWeekday(key)) {
          const defaultShiftCode = isNightWeek ? "S3" : "S1";
          const defaultShiftCls = isNightWeek ? "badge-s" : "badge-ns";
          badgesHtml += `<div class="badge-split-row ${defaultShiftCls}">` +
            `<span class="badge-split-left">${defaultShiftCode}</span>` +
            `<span class="badge-split-right">0</span>` +
            `</div>` +
            `<div class="badge-split-row badge-off">` +
            `<span class="badge-split-left">OFF</span>` +
            `<span class="badge-split-right">0</span>` +
            `</div>`;
        } else if (isCalendarOffDate(key)) {
          badgesHtml += `<div class="badge badge-off badge-hours-bottom">OFF</div>`;
        } else if (entry) {
          const ev = evaluateEntry(entry, key);
          const meta = SHIFT_META[entry.shift] || (entry.shift ? SHIFT_META.SHIFT_1 : { code: "-" });
          const sCls = entry.shift === "SHIFT_1" ? "badge-ns" : entry.shift === "SHIFT_2" ? "badge-ss" : entry.shift === "SHIFT_3" ? "badge-s" : entry.shift === "SHIFT_4" ? "badge-s4" : "badge-off";
          const regHrs = getShiftRegularHours(entry.shift, key);

          let topLeft = entry.shift ? meta.code : "-";
          let topRight = fmtCalNum(regHrs);
          let topCls = sCls;

          let statusLabel = "";
          let statusCls = "";
          let bottomRight = "";

          if (entry.presetId === "pulang_awal") {
            statusLabel = "PA";
            statusCls = "badge-pa";
            bottomRight = fmtCalSigned(ev.pureHours);
          } else if (entry.presetId === "cuti_sakit") {
            topLeft = isNightWeek ? "S3" : "S1";
            topRight = "0";
            topCls = isNightWeek ? "badge-s" : "badge-ns";
            const lType = normalizeLeaveSubType(entry.leaveType);
            if (lType === "BC") {
              statusLabel = "BC";
              statusCls = "badge-ct";
            } else if (lType === "S") {
              statusLabel = "S";
              statusCls = "badge-sakit";
            } else if (lType === "CB") {
              statusLabel = "CB";
              statusCls = "badge-cb";
            } else {
              statusLabel = "CT";
              statusCls = "badge-ct";
            }
            bottomRight = "0";
          } else if (entry.presetId === "permisi_mangkir") {
            topLeft = isNightWeek ? "S3" : "S1";
            topRight = "0";
            topCls = isNightWeek ? "badge-s" : "badge-ns";
            statusLabel = entry.permitType === "MANGKIR" ? "MK" : "PM";
            statusCls = "badge-pmmk";
            bottomRight = "0";
          } else if (ev.pureHours > 0) {
            statusLabel = "OT";
            statusCls = "badge-ot-pos";
            bottomRight = fmtCalSigned(ev.pureHours);
          } else if (ev.pureHours < 0) {
            statusLabel = "PA";
            statusCls = "badge-pa";
            bottomRight = fmtCalSigned(ev.pureHours);
          } else {
            statusLabel = "OW";
            statusCls = "badge-cbs";
            bottomRight = "0";
          }

          const topHtml = `<div class="badge-split-row ${topCls}">` +
            `<span class="badge-split-left">${topLeft}</span>` +
            `<span class="badge-split-right">${topRight}</span>` +
            `</div>`;
          const bottomHtml = `<div class="badge-split-row ${statusCls}">` +
            `<span class="badge-split-left">${statusLabel}</span>` +
            `<span class="badge-split-right">${bottomRight}</span>` +
            `</div>`;
          badgesHtml += `${topHtml}${bottomHtml}`;
        }

        cell.innerHTML = `
          <div class="day-top">
            <span class="day-num">${d}</span>
          </div>
          <div class="day-badges">${badgesHtml}</div>
        `;

        cell.addEventListener("click", () => {
          appState.selectedDate = key;
          appState.activePeriod = getPeriodOfDay(d);
          disarmResetCutiButton();
          saveState();
          renderCalendar();
          loadEditorForSelectedDate();
          syncCalShiftPanel();
          renderSlip();
        });

        grid.appendChild(cell);
      }

      if (weekCol) {
        weekCol.innerHTML = rowWeekNums.map(function (wn) {
          return '<div class="cal-week-num">W' + wn + '</div>';
        }).join("");
      }

      monthItems.sort(function (a, b) { return a.d - b.d; });
      const holEl = document.getElementById("holidayList");
      if (monthItems.length) {
        holEl.innerHTML = monthItems.map(function (it) {
          return '<div class="cal-note-item"><div><span>' + it.d + ' ' + MONTHS[m].slice(0, 3) + '</span> — ' + it.label + '</div><span class="cal-note-badge' + (it.isRed ? ' red' : '') + '">' + it.badge + '</span></div>';
        }).join("");
      } else {
        holEl.innerHTML = `<div>Tidak ada libur nasional atau keterangan tanggal tercatat di ${MONTHS[m]} ${y}.</div>`;
      }
      // tahun yang daftar liburnya belum diisi: kasih tahu, biar hitungannya tidak dikira final
      if (!Object.keys(HOLIDAYS_ID).some((t) => t.startsWith(`${y}-`))) holEl.innerHTML = `<div class="cal-note-item"><div>Libur nasional ${y} belum ada</div></div>` + (monthItems.length ? holEl.innerHTML : "");
    }

    function populateShiftOptionsForDate(dateKey, preferredShift) {
      const shiftSel = document.getElementById("shiftSelect");
      const k = dateKey || appState.selectedDate || "2026-12-07";
      const dMeta = (appState.dateMeta && appState.dateMeta[k]) || { color: "default" };
      const dt = new Date(k + "T00:00:00");
      const dow = dt.getDay();
      const isSunOrHol = dow === 0 || Boolean(HOLIDAYS_ID[k]);

      if (isCalendarOffDate(k)) {
        if (dMeta.color === "red") {
          shiftSel.innerHTML = `<option value="OFF_MANUAL" disabled>OFF (Merah)</option>`;
          shiftSel.value = "OFF_MANUAL";
        } else if (isSunOrHol) {
          shiftSel.innerHTML = `<option value="ALL_SHIFT" disabled>All Shift</option>`;
          shiftSel.value = "ALL_SHIFT";
        } else {
          shiftSel.innerHTML = `<option value="S3_S4" disabled>S3 dan S4</option>`;
          shiftSel.value = "S3_S4";
        }
        shiftSel.disabled = true;
        return;
      }

      const avail = getAvailableShiftsForDate(k);
      shiftSel.disabled = false;
      shiftSel.innerHTML = avail.map(s => `<option value="${s}">${SHIFT_META[s].label}</option>`).join("");
      if (preferredShift && avail.includes(preferredShift)) {
        shiftSel.value = preferredShift;
      } else {
        shiftSel.value = avail[0] || "";
      }
    }

    function populateStatusOptions(forceReset) {
      const k = appState.selectedDate || "2026-12-07";
      const sel = document.getElementById("outPresetSelect");

      if (isCalendarOffDate(k)) {
        sel.innerHTML = `<option value="OFF" disabled>OFF</option>`;
        sel.value = "OFF";
        sel.disabled = true;
        toggleStatusSubInputs();
        return;
      }

      sel.disabled = false;
      const shift = document.getElementById("shiftSelect").value;
      const statuses = getStatusList(shift, k);
      const prev = forceReset ? "" : sel.value;
      sel.innerHTML = statuses.map(p => `<option value="${p.id}">${p.label}</option>`).join("");
      if (prev && statuses.some(p => p.id === prev)) {
        sel.value = prev;
      } else if (statuses.length > 0) {
        sel.value = statuses[0].id;
      }
      toggleStatusSubInputs();
    }

    function syncSaveDayButtonState() {
      const saveBtn = document.getElementById("saveDayBtn");
      const markCutiBtn = document.getElementById("toggleMarkCutiBtn");
      const k = appState.selectedDate || "2026-12-07";
      const isOff = isCalendarOffDate(k);
      if (saveBtn) saveBtn.disabled = isOff;
      if (markCutiBtn) markCutiBtn.disabled = isOff;
    }

    function toggleStatusSubInputs() {
      const pid = document.getElementById("outPresetSelect").value;
      document.getElementById("subLeaveTypeWrapper").style.display = pid === "cuti_sakit" ? "flex" : "none";
      document.getElementById("subPermitTypeWrapper").style.display = pid === "permisi_mangkir" ? "flex" : "none";
      document.getElementById("earlyOutWrapper").style.display = pid === "pulang_awal" ? "flex" : "none";
      updateJamKerjaInfoAndCatatan();
    }

    function loadEditorForSelectedDate() {
      const key = appState.selectedDate;
      const curDay = Number((key || "2026-12-05").split("-")[2]) || 1;
      populateCalEditDayOptions(curDay);
      syncCalEditPanel();

      const existing = appState.entries[key];
      if (existing) {
        populateShiftOptionsForDate(key, existing.shift);
        populateStatusOptions(true);
        const statuses = getStatusList(document.getElementById("shiftSelect").value, key);
        if (statuses.some(p => p.id === existing.presetId)) {
          document.getElementById("outPresetSelect").value = existing.presetId;
        }
        document.getElementById("leaveSubTypeSelect").value = normalizeLeaveSubType(existing.leaveType);
        syncLeaveDropdownVisibility(key);
        document.getElementById("permitSubTypeSelect").value = existing.permitType || "PERMISI";
        document.getElementById("earlyOutTime").value = existing.earlyOutTime || "";
        document.getElementById("dayNote").value = existing.note || "";
      } else {
        populateShiftOptionsForDate(key, null);
        populateStatusOptions(true);
        document.getElementById("leaveSubTypeSelect").value = "CT";
        syncLeaveDropdownVisibility(key);
        document.getElementById("permitSubTypeSelect").value = "PERMISI";
        document.getElementById("earlyOutTime").value = "";
        document.getElementById("dayNote").value = "";
      }
      syncIjinKeluarInputForDate(key, existing);

      syncSaveDayButtonState();
      toggleStatusSubInputs();
      syncJamKerjaSummaryBadge();
      syncCutiUI();
    }

    function updateJamKerjaInfoAndCatatan() {
      const key = appState.selectedDate || "2026-12-05";
      const shift = document.getElementById("shiftSelect").value;
      const infoEl = document.getElementById("jamKerjaScheduleInfo");
      if (infoEl) {
        infoEl.textContent = getScheduleSummaryText(shift, key);
      }
      syncJamKerjaSummaryBadge();
    }

    function getCalEditDateKey() {
      const inp = document.getElementById("calEditDaySelect");
      const picked = Number(((inp && inp.value) || "").split("-")[2]);
      const d = picked || Number((appState.selectedDate || "2026-12-05").split("-")[2]) || 1;
      const maxD = new Date(appState.year, appState.month + 1, 0).getDate();
      return formatDateKey(appState.year, appState.month, Math.min(Math.max(1, d), maxD));
    }

    function showCalEditDay() {
      const box = document.getElementById("calEditDayBox");
      if (!box) return;
      const [y, m, d] = getCalEditDateKey().split("-").map(Number);
      box.textContent = `${d} ${MONTHS[m - 1].slice(0, 3)} ${y}`;
    }

    function populateCalEditDayOptions(preferredDay) {
      const inp = document.getElementById("calEditDaySelect");
      if (!inp) return;
      const totalDays = new Date(appState.year, appState.month + 1, 0).getDate();
      const selDay = preferredDay || Number((appState.selectedDate || "2026-12-05").split("-")[2]) || 1;
      inp.min = formatDateKey(appState.year, appState.month, 1);
      inp.max = formatDateKey(appState.year, appState.month, totalDays);
      inp.value = formatDateKey(appState.year, appState.month, Math.min(Math.max(1, selDay), totalDays));
      inp.onclick = () => { try { inp.showPicker(); } catch (err) {} };
      showCalEditDay();
    }

    function syncCalEditPanel() {
      const inp = document.getElementById("calEditDaySelect");
      // tombol "hapus" di kalender hape mengosongkan isian: kembalikan ke tanggal terpilih
      if (inp && !inp.value) inp.value = getCalEditDateKey();
      showCalEditDay();
      const key = getCalEditDateKey();
      const [y, m, d] = key.split("-").map(Number);
      const badge = document.getElementById("calEditTargetBadge");
      if (badge) badge.textContent = `(${d} ${MONTHS[m - 1].slice(0, 3)} ${y})`;
      const dMeta = appState.dateMeta[key] || { color: "default", note: "" };
      document.getElementById("dateColorSelect").value = dMeta.color === "red" || dMeta.color === "black" ? dMeta.color : (naturalRed(key) ? "red" : "black");
      document.getElementById("dateListNoteInput").value = dMeta.note || "";
    }

    function toggleCalEditDropdown(forceOpen) {
      const panel = document.getElementById("calEditPanel");
      const btn = document.getElementById("toggleCalEditBtn");
      const chev = document.getElementById("calEditChevron");
      if (!panel || !btn) return;
      const shouldOpen = typeof forceOpen === "boolean" ? forceOpen : !panel.classList.contains("open");
      panel.classList.toggle("open", shouldOpen);
      btn.classList.toggle("open", shouldOpen);
      btn.setAttribute("aria-expanded", shouldOpen ? "true" : "false");
      if (chev) chev.textContent = shouldOpen ? "▴" : "▾";
      if (shouldOpen) {
        const curDay = Number((appState.selectedDate || "2026-12-05").split("-")[2]) || 1;
        populateCalEditDayOptions(curDay);
        syncCalEditPanel();
      }
    }

    function saveCalMetaEntry() {
      const key = getCalEditDateKey();
      let dateColor = document.getElementById("dateColorSelect").value;
      if (dateColor === (naturalRed(key) ? "red" : "black")) dateColor = "default";
      const listNote = (document.getElementById("dateListNoteInput").value || "").trim();
      if (dateColor === "default" && !listNote) {
        delete appState.dateMeta[key];
      } else {
        appState.dateMeta[key] = { color: dateColor, note: listNote };
      }
      saveState();
      renderCalendar();
      syncCalEditPanel();
      loadEditorForSelectedDate();
      renderSlip();
    }

    function clearCalMetaEntry() {
      const key = getCalEditDateKey();
      if (appState.dateMeta[key] !== undefined) {
        delete appState.dateMeta[key];
      }
      saveState();
      renderCalendar();
      syncCalEditPanel();
      loadEditorForSelectedDate();
      renderSlip();
    }

    function saveDayEntry() {
      const key = appState.selectedDate;
      if (isCalendarOffDate(key)) return;

      const shift = document.getElementById("shiftSelect").value;
      const presetId = document.getElementById("outPresetSelect").value;
      const leaveType = document.getElementById("leaveSubTypeSelect").value;
      const permitType = document.getElementById("permitSubTypeSelect").value;
      const earlyOutTime = document.getElementById("earlyOutTime").value;
      const note = document.getElementById("dayNote").value.trim();
      const ijinKeluarHours = getSanitizedIjinKeluarForDate(key, document.getElementById("ijinKeluarInput") ? document.getElementById("ijinKeluarInput").value : 0);

      appState.entries[key] = {
        shift, presetId, leaveType, permitType,
        earlyOutTime, note, ijinKeluarHours
      };
      const cd = ensureCutiData();
      const normLt = normalizeLeaveSubType(leaveType);
      appState.entries[key].leaveType = normLt;
      if (presetId === "cuti_sakit" && normLt === "BC") appState.entries[key].bcYear = Number(document.getElementById("bcYearSelect").value);
      if (presetId === "cuti_sakit" && normLt === "CT") {
        cd.markedDates[key] = true;
      } else if (cd.markedDates[key]) {
        delete cd.markedDates[key];
      }
      syncJamKerjaSummaryBadge();
      syncCutiUI();
      saveState();
      renderCalendar();
      renderSlip();
    }

    function deleteDayEntry() {
      const key = appState.selectedDate;
      if (appState.entries[key] !== undefined) {
        delete appState.entries[key];
      }
      const cd = ensureCutiData();
      delete cd.markedDates[key];
      saveState();
      renderCalendar();
      loadEditorForSelectedDate();
      renderSlip();
    }
