    // --- TAMPILAN KPI (mingguan/bulanan) ---
    function fmtKpiPct(num, den) {
      if (!den || den <= 0) return "0,00%";
      return ((num / den) * 100).toFixed(2).replace(".", ",") + "%";
    }

    function getFullMonSatWeekDates(dateKey) {
      const parts = (dateKey || getTodayDateKey()).split("-").map(Number);
      const dt = new Date(parts[0], (parts[1] || 1) - 1, parts[2] || 1);
      const dow = dt.getDay();
      const diffToMon = dow === 0 ? -6 : (1 - dow);
      const mon = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate() + diffToMon);
      const list = [];
      for (let i = 0; i < 6; i++) {
        const cur = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + i);
        list.push(formatDateKey(cur.getFullYear(), cur.getMonth(), cur.getDate()));
      }
      return list;
    }

    function triggerKpiForWeekDate(dateKey) {
      ensureJobAndKpiState();
      const validKey = /^\d{4}-\d{2}-\d{2}$/.test(dateKey || "")
        ? dateKey
        : (appState.selectedDate || getTodayDateKey());
      appState.kpiView.mode = "W";
      appState.kpiView.anchorDate = validKey;
      saveState();
      openTargetView("view-kpi");
    }

    function triggerKpiForMonth(yearNum, monthIdx) {
      ensureJobAndKpiState();
      const yVal = Number(yearNum) || appState.year;
      const mVal = Math.min(Math.max(0, Number(monthIdx)), 11);
      appState.kpiView.mode = "M";
      appState.kpiView.anchorDate = formatDateKey(yVal, mVal, 1);
      saveState();
      openTargetView("view-kpi");
    }

    function getDateColorClassForKpi(dateKey) {
      if (isCalendarOffDate(dateKey)) return "kpi-date-off";
      const entry = appState.entries && appState.entries[dateKey];
      if (!entry) return "kpi-date-default";
      if (entry.presetId === "cuti_sakit") return "kpi-date-blue";
      if (entry.presetId === "permisi_mangkir") return "kpi-date-pmmk";
      if (entry.presetId === "pulang_awal") return "kpi-date-pa";
      const ev = evaluateEntry(entry, dateKey);
      if (ev.pureHours > 0) return "kpi-date-ot";
      if (ev.pureHours < 0) return "kpi-date-pa";
      return "kpi-date-blue";
    }

    function renderKpiView() {
      ensureJobAndKpiState();
      const mode = appState.kpiView.mode === "M" ? "M" : "W";
      const anchorStr = appState.kpiView.anchorDate || appState.selectedDate || getTodayDateKey();
      const parts = anchorStr.split("-").map(Number);
      const anchorDt = new Date(parts[0], (parts[1] || 1) - 1, parts[2] || 1);

      const btnW = document.getElementById("kpiModeWBtn");
      const btnM = document.getElementById("kpiModeMBtn");
      const labelEl = document.getElementById("kpiPeriodLabel");
      const tbody = document.getElementById("kpiTableBody");

      if (btnW) btnW.classList.toggle("active", mode === "W");
      if (btnM) btnM.classList.toggle("active", mode === "M");

      const tableWrap = tbody ? tbody.closest(".kpi-table-wrap") : null;
      if (tableWrap) {
        tableWrap.classList.toggle("mode-m-scroll", mode === "M");
      }

      const dateList = [];
      if (mode === "W") {
        const dow = anchorDt.getDay();
        const diffToMon = dow === 0 ? -6 : (1 - dow);
        const mon = new Date(anchorDt.getFullYear(), anchorDt.getMonth(), anchorDt.getDate() + diffToMon);
        const sun = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + 6);
        for (let i = 0; i < 7; i++) {
          const cur = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + i);
          dateList.push(formatDateKey(cur.getFullYear(), cur.getMonth(), cur.getDate()));
        }
        const wkNum = getYearWeekNumber(mon.getFullYear(), mon.getMonth(), mon.getDate());
        if (labelEl) {
          labelEl.textContent = `W${wkNum} • ${formatReadableDateStr(dateList[0], true, true)} – ${formatReadableDateStr(formatDateKey(sun.getFullYear(), sun.getMonth(), sun.getDate()), true, true)}`;
        }
      } else {
        const y = anchorDt.getFullYear();
        const m = anchorDt.getMonth();
        const totalDays = new Date(y, m + 1, 0).getDate();
        for (let d = 1; d <= totalDays; d++) {
          dateList.push(formatDateKey(y, m, d));
        }
        if (labelEl) {
          labelEl.textContent = `${MONTHS[m]} ${y}`;
        }
      }

      let sumTarget = 0;
      let sumAktual = 0;
      let sumJobAct = 0;

      const dayNamesShort = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

      const rowsHtml = dateList.map(dk => {
        const [dy, dm, dd] = dk.split("-").map(Number);
        const dt = new Date(dy, dm - 1, dd);
        const dowLabel = dayNamesShort[dt.getDay()];
        const att = calcAttendanceKpiForDate(dk);
        const jobAct = getJobActTotalForDate(dk);
        const isOffDay = isCalendarOffDate(dk);
        const isFutureDay = !isDateOnOrBeforeToday(dk);
        const disableActInput = isOffDay || isFutureDay;
        const jobActDisp = fmtCommaNum(jobAct, 2);
        const isZeroAct = Math.abs(jobAct) < 0.0001;

        sumTarget += att.target;
        sumAktual += att.aktual;
        sumJobAct += jobAct;

        const attPct = fmtKpiPct(att.aktual, att.target);
        const jobPct = fmtKpiPct(jobAct, att.aktual);
        const jobPctCls = getJobCompletionPctClass(jobAct, att.aktual);
        const colorCls = getDateColorClassForKpi(dk);

        const dateCellText = `${dd} ${MONTHS[dm - 1].slice(0, 3)} (${dowLabel})`;

        return `
          <tr>
            <td class="kpi-date-cell ${colorCls}" data-kpi-jump-cal-date="${dk}" title="Klik untuk buka tanggal ini di kalender Absensi">${dateCellText}</td>
            <td>${fmtCommaNum(att.target, 2)}</td>
            <td>${fmtCommaNum(att.aktual, 2)}</td>
            <td class="kpi-pct">${attPct}</td>
            <td><button type="button" class="kpi-act-link-btn${isZeroAct ? " is-zero" : ""}" data-kpi-jump-job-date="${dk}" title="Klik untuk input job tanggal ini di tab Job" ${disableActInput ? "disabled" : ""}>${jobActDisp}</button></td>
            <td class="${jobPctCls}">${jobPct}</td>
          </tr>
        `;
      }).join("");

      const totalAttPct = fmtKpiPct(sumAktual, sumTarget);
      const totalJobPct = fmtKpiPct(sumJobAct, sumAktual);
      const totalJobPctCls = getJobCompletionPctClass(sumJobAct, sumAktual);

      const totalRowHtml = `
        <tr class="kpi-total-row">
          <td>Total</td>
          <td>${fmtCommaNum(sumTarget, 2)}</td>
          <td>${fmtCommaNum(sumAktual, 2)}</td>
          <td class="kpi-pct">${totalAttPct}</td>
          <td>${fmtCommaNum(sumJobAct, 2)}</td>
          <td class="${totalJobPctCls}">${totalJobPct}</td>
        </tr>
      `;

      if (tbody) {
        tbody.innerHTML = rowsHtml + totalRowHtml;
      }
    }

    function bindKpiViewEvents() {
      ensureJobAndKpiState();
      const btnW = document.getElementById("kpiModeWBtn");
      const btnM = document.getElementById("kpiModeMBtn");
      const prevBtn = document.getElementById("kpiPrevBtn");
      const nextBtn = document.getElementById("kpiNextBtn");
      const tbody = document.getElementById("kpiTableBody");

      if (btnW) {
        btnW.onclick = () => {
          appState.kpiView.mode = "W";
          if (!appState.kpiView.anchorDate) {
            appState.kpiView.anchorDate = appState.selectedDate || getTodayDateKey();
          }
          saveState();
          renderKpiView();
        };
      }

      if (btnM) {
        btnM.onclick = () => {
          appState.kpiView.mode = "M";
          if (!appState.kpiView.anchorDate) {
            appState.kpiView.anchorDate = appState.selectedDate || getTodayDateKey();
          }
          saveState();
          renderKpiView();
        };
      }

      function stepKpiPeriod(dir) {
        const mode = appState.kpiView.mode === "M" ? "M" : "W";
        const parts = (appState.kpiView.anchorDate || appState.selectedDate || getTodayDateKey()).split("-").map(Number);
        const dt = new Date(parts[0], (parts[1] || 1) - 1, parts[2] || 1);
        if (mode === "W") {
          dt.setDate(dt.getDate() + (dir * 7));
        } else {
          dt.setDate(1);
          dt.setMonth(dt.getMonth() + dir);
        }
        appState.kpiView.anchorDate = formatDateKey(dt.getFullYear(), dt.getMonth(), dt.getDate());
        saveState();
        renderKpiView();
      }

      if (prevBtn) prevBtn.onclick = () => stepKpiPeriod(-1);
      if (nextBtn) nextBtn.onclick = () => stepKpiPeriod(1);

      if (tbody) {
        tbody.onclick = (ev) => {
          const calTd = ev.target.closest("[data-kpi-jump-cal-date]");
          if (calTd) {
            const targetDate = calTd.getAttribute("data-kpi-jump-cal-date");
            if (!targetDate || !/^\d{4}-\d{2}-\d{2}$/.test(targetDate)) return;
            const [ty, tm, tdNum] = targetDate.split("-").map(Number);
            appState.year = ty;
            appState.month = (tm || 1) - 1;
            appState.selectedDate = targetDate;
            appState.activePeriod = getPeriodOfDay(tdNum || 1);
            saveState();
            renderCalendar();
            loadEditorForSelectedDate();
            syncCalShiftPanel();
            renderSlip();
            openTargetView("view-calendar");
            requestAnimationFrame(() => {
              const cellEl = document.querySelector(`#calGrid .day-cell[data-date-key="${targetDate}"]`);
              if (cellEl) {
                cellEl.scrollIntoView({ block: "center", behavior: "smooth" });
              }
            });
            return;
          }

          const actBtn = ev.target.closest("[data-kpi-jump-job-date]");
          if (actBtn && !actBtn.disabled) {
            const targetDate = actBtn.getAttribute("data-kpi-jump-job-date");
            if (!targetDate || !/^\d{4}-\d{2}-\d{2}$/.test(targetDate)) return;
            appState.jobSelectedDate = targetDate;
            job434ExpandedId = null;
            exitJob434DeleteMode();
            showJobSearchMsg("");
            saveState();
            openTargetView("view-job");
            requestAnimationFrame(() => {
              const inputBtn = document.getElementById("job434BtnInput");
              if (inputBtn && !inputBtn.disabled) {
                inputBtn.classList.remove("input-cue-pulse");
                void inputBtn.offsetWidth;
                inputBtn.classList.add("input-cue-pulse");
                inputBtn.focus({ preventScroll: true });
                setTimeout(() => {
                  inputBtn.classList.remove("input-cue-pulse");
                }, 2400);
              }
            });
          }
        };
      }
    }


    // --- EXPORT REKAP KPI HTML (perW & perM) — V4.4.5 ---
    function getKpiPeriodData(mode, anchorStr) {
      const mMode = mode === "M" ? "M" : "W";
      const parts = (anchorStr || appState.selectedDate || getTodayDateKey()).split("-").map(Number);
      const anchorDt = new Date(parts[0], (parts[1] || 1) - 1, parts[2] || 1);
      const dateList = [];
      let periodTitle = "";
      let fileName = "";
      const idMonths3 = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

      if (mMode === "W") {
        const dow = anchorDt.getDay();
        const diffToMon = dow === 0 ? -6 : (1 - dow);
        const mon = new Date(anchorDt.getFullYear(), anchorDt.getMonth(), anchorDt.getDate() + diffToMon);
        const sun = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + 6);
        for (let i = 0; i < 7; i++) {
          const cur = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + i);
          dateList.push(formatDateKey(cur.getFullYear(), cur.getMonth(), cur.getDate()));
        }
        const wkInfo = getIsoWeekInfo(mon.getFullYear(), mon.getMonth(), mon.getDate());
        const mEnd = idMonths3[sun.getMonth()];
        const yEnd2 = String(sun.getFullYear()).slice(-2);
        periodTitle = `W${wkInfo.week} • ${formatReadableDateStr(dateList[0], true, true)} – ${formatReadableDateStr(formatDateKey(sun.getFullYear(), sun.getMonth(), sun.getDate()), true, true)}`;
        fileName = `KPI_W${wkInfo.week}_${mon.getDate()}-${sun.getDate()}${mEnd}${yEnd2}.html`;
      } else {
        const y = anchorDt.getFullYear();
        const m = anchorDt.getMonth();
        const totalDays = new Date(y, m + 1, 0).getDate();
        for (let d = 1; d <= totalDays; d++) {
          dateList.push(formatDateKey(y, m, d));
        }
        const m3 = idMonths3[m];
        const y2 = String(y).slice(-2);
        periodTitle = `${MONTHS[m]} ${y}`;
        fileName = `KPI_${m3}${y2}.html`;
      }

      const dayNamesShort = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
      let sumTarget = 0;
      let sumAktual = 0;
      let sumJobAct = 0;

      const items = dateList.map(dk => {
        const [dy, dm, dd] = dk.split("-").map(Number);
        const dt = new Date(dy, dm - 1, dd);
        const dowLabel = dayNamesShort[dt.getDay()];
        const att = calcAttendanceKpiForDate(dk);
        const jobAct = getJobActTotalForDate(dk);
        sumTarget += att.target;
        sumAktual += att.aktual;
        sumJobAct += jobAct;
        const jobRows = Array.isArray(appState.jobEntries && appState.jobEntries[dk]) ? appState.jobEntries[dk] : [];
        return {
          dateKey: dk,
          day: dd,
          monthIdx: dm - 1,
          year: dy,
          dowLabel,
          dateLabel: `${dd} ${MONTHS[dm - 1].slice(0, 3)} (${dowLabel})`,
          fullDateLabel: formatReadableDateStr(dk, true, true),
          target: att.target,
          aktual: att.aktual,
          attPct: fmtKpiPct(att.aktual, att.target),
          jobAct,
          jobPct: fmtKpiPct(jobAct, att.aktual),
          jobPctCls: getJobCompletionPctClass(jobAct, att.aktual),
          colorCls: getDateColorClassForKpi(dk),
          jobs: jobRows
        };
      });

      return {
        mode: mMode,
        periodTitle,
        fileName,
        items,
        sumTarget,
        sumAktual,
        sumJobAct,
        totalAttPct: fmtKpiPct(sumAktual, sumTarget),
        totalJobPct: fmtKpiPct(sumJobAct, sumAktual),
        totalJobPctCls: getJobCompletionPctClass(sumJobAct, sumAktual)
      };
    }

    function buildStandaloneKpiHtml(mode) {
      ensureJobAndKpiState();
      const anchorStr = (appState.kpiView && appState.kpiView.anchorDate) || appState.selectedDate || getTodayDateKey();
      const data = getKpiPeriodData(mode, anchorStr);
      const isMonthly = data.mode === "M";

      const tableRowsHtml = data.items.map(it => {
        const hasJobs = Array.isArray(it.jobs) && it.jobs.length > 0;
        return `
        <tr class="kpi-row-clickable${hasJobs ? " has-jobs" : ""}" data-kpi-date="${escapeAttr(it.dateKey)}">
          <td class="kpi-date-cell ${it.colorCls}">${escapeAttr(it.dateLabel)}</td>
          <td>${fmtCommaNum(it.target, 2)}</td>
          <td>${fmtCommaNum(it.aktual, 2)}</td>
          <td class="kpi-pct">${it.attPct}</td>
          <td class="kpi-act-val">${fmtCommaNum(it.jobAct, 2)}</td>
          <td class="${it.jobPctCls}">${it.jobPct}</td>
        </tr>
      `;
      }).join("");

      const totalRowHtml = `
        <tr class="kpi-total-row">
          <td>Total</td>
          <td>${fmtCommaNum(data.sumTarget, 2)}</td>
          <td>${fmtCommaNum(data.sumAktual, 2)}</td>
          <td class="kpi-pct">${data.totalAttPct}</td>
          <td>${fmtCommaNum(data.sumJobAct, 2)}</td>
          <td class="${data.totalJobPctCls}">${data.totalJobPct}</td>
        </tr>
      `;

      const jobsPayloadMap = {};
      data.items.forEach(it => {
        const list = Array.isArray(it.jobs) ? it.jobs : [];
        jobsPayloadMap[it.dateKey] = {
          dateKey: it.dateKey,
          dateLabel: it.dateLabel,
          fullDateLabel: it.fullDateLabel,
          jobs: list.map((row, idx) => ({
            num: idx + 1,
            wo: String(row.wo || "-"),
            item: String(row.item || "").toUpperCase() || "-",
            section: String(row.section || "-"),
            partId: String(row.partId || "-"),
            est: String(row.est !== undefined && row.est !== "" ? row.est : "0,00"),
            act: String(row.act !== undefined && row.act !== "" ? row.act : "0,00"),
            pcs: String(row.pcs !== undefined && row.pcs !== "" ? row.pcs : "0"),
            next: String(row.next || "-"),
            ket: String(row.ket || "-")
          }))
        };
      });

      const serializedPayload = JSON.stringify(jobsPayloadMap).replace(/</g, "\u003c");
      const wrapExtraClass = isMonthly ? " monthly-7-rows" : "";

      return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeAttr(data.fileName.replace(/\.html$/i, ""))} — Absensi &amp; Jam Kerja V4.4.6</title>
  <style>
    :root {
      --bg: #070b14;
      --surface: #111827;
      --surface-2: #192338;
      --border: rgba(148, 163, 184, 0.16);
      --text: #f8fafc;
      --muted: #8fa1b9;
      --accent: #38bdf8;
      --accent-soft: rgba(56, 189, 248, 0.14);
      --green: #34d399;
      --red: #fb7185;
      --amber: #fbbf24;
      --shadow-card: 0 10px 28px -12px rgba(0, 0, 0, 0.65), inset 0 1px 0 rgba(255, 255, 255, 0.05);
      --kpi-h1: 30px;
      --kpi-h2: 28px;
      --kpi-row-h: 32px;
      --kpi-tot-h: 34px;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background-color: var(--bg);
      background-image:
        radial-gradient(ellipse 80% 35% at 50% -5%, rgba(56, 189, 248, 0.14), transparent 70%),
        radial-gradient(ellipse 60% 30% at 85% 15%, rgba(99, 102, 241, 0.09), transparent 65%);
      color: var(--text);
      font-size: 13.5px;
      line-height: 1.4;
      padding: 14px;
      min-height: 100vh;
    }
    .container { max-width: 580px; margin: 0 auto; }
    .card {
      background: linear-gradient(180deg, rgba(20, 29, 48, 0.94) 0%, rgba(15, 23, 40, 0.98) 100%);
      border: 1px solid var(--border);
      border-radius: 18px;
      padding: 14px;
      margin-bottom: 14px;
      box-shadow: var(--shadow-card);
    }
    .top-meta {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      margin-bottom: 10px;
      flex-wrap: wrap;
    }
    .app-tag {
      font-size: 11px;
      font-weight: 800;
      padding: 3px 8px;
      border-radius: 999px;
      background: var(--accent-soft);
      color: #7dd3fc;
      border: 1px solid rgba(125, 211, 252, 0.25);
    }
    .period-title {
      font-size: 14px;
      font-weight: 800;
      color: var(--accent);
    }
    .kpi-table-wrap {
      width: 100%;
      overflow-x: auto;
      overflow-y: visible;
      border-radius: 13px;
      border: 1px solid var(--border);
      background: rgba(9, 14, 26, 0.72);
      position: relative;
    }
    .kpi-table-wrap.monthly-7-rows {
      height: calc(var(--kpi-h1) + var(--kpi-h2) + (var(--kpi-row-h) * 7) + var(--kpi-tot-h) + 2px);
      max-height: calc(var(--kpi-h1) + var(--kpi-h2) + (var(--kpi-row-h) * 7) + var(--kpi-tot-h) + 2px);
      overflow-y: auto;
      overflow-x: auto;
      -webkit-overflow-scrolling: touch;
    }
    table.kpi-grid-table {
      width: 100%;
      border-collapse: separate;
      border-spacing: 0;
      font-size: 12px;
      min-width: 430px;
    }
    table.kpi-grid-table thead th {
      position: -webkit-sticky;
      position: sticky;
      z-index: 5;
    }
    table.kpi-grid-table thead tr:first-child th {
      top: 0;
      height: var(--kpi-h1);
      background-color: #152035;
    }
    table.kpi-grid-table thead tr:nth-child(2) th {
      top: var(--kpi-h1);
      height: var(--kpi-h2);
    }
    table.kpi-grid-table th, table.kpi-grid-table td {
      border-right: 1px solid rgba(148, 163, 184, 0.11);
      border-bottom: 1px solid rgba(148, 163, 184, 0.11);
      padding: 0 6px;
      text-align: center;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }
    table.kpi-grid-table tbody tr.kpi-row-clickable td {
      height: var(--kpi-row-h);
      line-height: var(--kpi-row-h);
    }
    table.kpi-grid-table th:last-child, table.kpi-grid-table td:last-child { border-right: none; }
    table.kpi-grid-table tr:last-child td { border-bottom: none; }
    table.kpi-grid-table th.grp-att { background-color: #14283d; color: var(--accent); font-weight: 800; }
    table.kpi-grid-table th.grp-job { background-color: #132c29; color: var(--green); font-weight: 800; }
    table.kpi-grid-table th.sub-col { background-color: #192338; color: var(--text); font-size: 11px; font-weight: 800; }
    table.kpi-grid-table tr.kpi-row-clickable { cursor: pointer; transition: background 0.14s ease; height: var(--kpi-row-h); }
    table.kpi-grid-table tr.kpi-row-clickable:hover td { background: rgba(56, 189, 248, 0.08); }
    table.kpi-grid-table tr.kpi-row-clickable.is-selected td { background: rgba(56, 189, 248, 0.18); }
    table.kpi-grid-table tfoot tr.kpi-total-row td {
      position: -webkit-sticky;
      position: sticky;
      bottom: 0;
      z-index: 6;
      height: var(--kpi-tot-h);
      line-height: var(--kpi-tot-h);
      background-color: #16233b;
      font-weight: 800;
      color: var(--text);
      border-top: 2px solid rgba(148, 163, 184, 0.34);
      box-shadow: 0 -4px 12px rgba(2, 6, 23, 0.55);
    }
    .kpi-pct { font-weight: 700; color: var(--green); }
    .kpi-act-val { font-weight: 700; color: var(--text); }
    .kpi-job-pct-green { font-weight: 700; color: var(--green); }
    .kpi-job-pct-yellow { font-weight: 700; color: var(--amber); }
    .kpi-job-pct-red { font-weight: 700; color: var(--red); }
    .kpi-date-cell { font-weight: 700; }
    .kpi-date-off { color: #fb7185; }
    .kpi-date-blue { color: #7dd3fc; }
    .kpi-date-ot { color: #34d399; }
    .kpi-date-pa { color: #fbbf24; }
    .kpi-date-pmmk { color: #fb923c; }
    .kpi-date-default { color: var(--text); }

    .job-section-title {
      font-size: 13px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--accent);
      margin-bottom: 10px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .job-selected-date {
      font-size: 11.5px;
      font-weight: 700;
      text-transform: none;
      letter-spacing: 0;
      color: #cbd5e1;
    }
    .job434-list { display: flex; flex-direction: column; gap: 8px; }
    .job434-card {
      background: rgba(10, 15, 28, 0.88);
      border: 1px solid var(--border);
      border-radius: 13px;
      overflow: hidden;
    }
    .job434-card.is-open {
      border-color: rgba(56, 189, 248, 0.48);
    }
    .job434-hdr {
      width: 100%;
      appearance: none;
      -webkit-appearance: none;
      background: transparent;
      border: none;
      display: grid;
      grid-template-columns: 30px 78px 1fr 22px;
      gap: 6px;
      align-items: center;
      padding: 7px 8px;
      text-align: left;
      cursor: pointer;
      user-select: none;
    }
    .job434-hdr:hover { background: rgba(56, 189, 248, 0.05); }
    .job434-num {
      height: 32px;
      border-radius: 7px;
      background: var(--accent);
      color: #041b2d;
      font-size: 12px;
      font-weight: 800;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .job434-hdr-box {
      height: 32px;
      background: var(--surface-2);
      border: 1px solid var(--border);
      border-radius: 7px;
      color: var(--text);
      font-size: 12px;
      font-weight: 700;
      padding: 0 8px;
      display: flex;
      align-items: center;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .job434-hdr-box.item { text-transform: uppercase; }
    .job434-toggle-icon {
      height: 32px;
      border-radius: 7px;
      background: rgba(148, 163, 184, 0.08);
      border: 1px solid var(--border);
      color: var(--muted);
      font-size: 11px;
      font-weight: 800;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: transform 0.15s ease, color 0.15s ease;
    }
    .job434-card.is-open .job434-toggle-icon {
      transform: rotate(180deg);
      color: var(--accent);
      border-color: rgba(56, 189, 248, 0.35);
    }
    .job434-body {
      display: none;
      padding: 6px 8px 9px 8px;
      border-top: 1px dashed rgba(148, 163, 184, 0.25);
      flex-direction: column;
      gap: 6px;
    }
    .job434-card.is-open > .job434-body {
      display: flex;
    }
    .job434-row-sect-id {
      display: grid;
      grid-template-columns: 34px minmax(0, 0.72fr) auto minmax(0, 1.28fr);
      gap: 6px;
      align-items: center;
    }
    .job434-row-3col {
      display: grid;
      grid-template-columns: 34px minmax(0, 1fr) auto minmax(0, 1fr) auto minmax(0, 1fr);
      gap: 6px;
      align-items: center;
    }
    .job434-row-full {
      display: grid;
      grid-template-columns: 34px minmax(0, 1fr);
      gap: 6px;
      align-items: center;
    }
    .job434-lbl {
      font-size: 11px;
      font-weight: 700;
      color: var(--muted);
      white-space: nowrap;
    }
    .job434-val-box {
      min-height: 28px;
      background: var(--surface-2);
      border: 1px solid rgba(148, 163, 184, 0.14);
      border-radius: 7px;
      color: var(--text);
      font-size: 12px;
      padding: 4px 7px;
      display: flex;
      align-items: center;
      word-break: break-word;
    }
    .job434-val-box.mono {
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 11.5px;
    }
    .job-empty-note {
      padding: 12px;
      border-radius: 10px;
      background: rgba(10, 15, 28, 0.65);
      border: 1px dashed var(--border);
      color: var(--muted);
      font-size: 12px;
      text-align: center;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="card">
      <div class="top-meta">
        <span class="period-title">${escapeAttr(data.periodTitle)}</span>
        <span class="app-tag">Rekap KPI (${data.mode === "M" ? "perM" : "perW"}) • V4.4.6</span>
      </div>
      <div class="kpi-table-wrap${wrapExtraClass}">
        <table class="kpi-grid-table">
          <thead>
            <tr>
              <th rowspan="2">Tanggal / Hari</th>
              <th colspan="3" class="grp-att">Kehadiran</th>
              <th colspan="2" class="grp-job">Penyelesaian Job</th>
            </tr>
            <tr>
              <th class="sub-col">Target</th>
              <th class="sub-col">Aktual</th>
              <th class="sub-col">%</th>
              <th class="sub-col">Act</th>
              <th class="sub-col">%</th>
            </tr>
          </thead>
          <tbody id="kpiExportTableBody">
            ${tableRowsHtml}
          </tbody>
          <tfoot>
            ${totalRowHtml}
          </tfoot>
        </table>
      </div>
    </div>

    <div class="card" id="kpiExportJobsCard">
      <div class="job-section-title">
        <span>Job</span>
        <span class="job-selected-date" id="kpiSelectedJobDateLabel"></span>
      </div>
      <div id="kpiJobsContainer">
        <div class="job-empty-note">Klik salah satu tanggal pada tabel di atas untuk melihat daftar job.</div>
      </div>
    </div>
  </div>
  <script>
    (function() {
      const JOBS_BY_DATE = ${serializedPayload};
      const tbody = document.getElementById("kpiExportTableBody");
      const jobsContainer = document.getElementById("kpiJobsContainer");
      const dateLabelEl = document.getElementById("kpiSelectedJobDateLabel");
      const openCardKeys = new Set();

      function esc(val) {
        return String(val ?? "")
          .replace(/&/g, "&amp;")
          .replace(/"/g, "&quot;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;");
      }

      function renderJobsForDate(dateKey) {
        if (!dateKey || !Object.prototype.hasOwnProperty.call(JOBS_BY_DATE, dateKey)) return;
        const entry = JOBS_BY_DATE[dateKey];
        if (tbody) {
          tbody.querySelectorAll("tr.kpi-row-clickable").forEach(tr => {
            tr.classList.toggle("is-selected", tr.getAttribute("data-kpi-date") === dateKey);
          });
        }
        if (dateLabelEl) {
          dateLabelEl.textContent = entry.dateLabel + " • " + entry.fullDateLabel;
        }
        if (!jobsContainer) return;

        if (!Array.isArray(entry.jobs) || entry.jobs.length === 0) {
          jobsContainer.innerHTML = '<div class="job-empty-note">Tidak ada data job pada tanggal ' + esc(entry.dateLabel) + '.</div>';
          return;
        }

        const cardsHtml = entry.jobs.map((job, idx) => {
          const cardKey = dateKey + "__" + idx;
          const isOpen = openCardKeys.has(cardKey);
          return (
          '<div class="job434-card' + (isOpen ? ' is-open' : '') + '" data-card-key="' + esc(cardKey) + '">' +
            '<button type="button" class="job434-hdr" aria-expanded="' + (isOpen ? 'true' : 'false') + '">' +
              '<div class="job434-num">' + esc(job.num) + '</div>' +
              '<div class="job434-hdr-box">' + esc(job.wo) + '</div>' +
              '<div class="job434-hdr-box item">' + esc(job.item) + '</div>' +
              '<div class="job434-toggle-icon">▾</div>' +
            '</button>' +
            '<div class="job434-body">' +
              '<div class="job434-row-sect-id">' +
                '<span class="job434-lbl">Sect</span>' +
                '<div class="job434-val-box">' + esc(job.section) + '</div>' +
                '<span class="job434-lbl">ID</span>' +
                '<div class="job434-val-box mono">' + esc(job.partId) + '</div>' +
              '</div>' +
              '<div class="job434-row-3col">' +
                '<span class="job434-lbl">Est</span>' +
                '<div class="job434-val-box">' + esc(job.est) + '</div>' +
                '<span class="job434-lbl">Act</span>' +
                '<div class="job434-val-box">' + esc(job.act) + '</div>' +
                '<span class="job434-lbl">Pcs</span>' +
                '<div class="job434-val-box">' + esc(job.pcs) + '</div>' +
              '</div>' +
              '<div class="job434-row-full">' +
                '<span class="job434-lbl">Next</span>' +
                '<div class="job434-val-box">' + esc(job.next) + '</div>' +
              '</div>' +
              '<div class="job434-row-full">' +
                '<span class="job434-lbl">Ket</span>' +
                '<div class="job434-val-box">' + esc(job.ket) + '</div>' +
              '</div>' +
            '</div>' +
          '</div>'
        );
        }).join("");

        jobsContainer.innerHTML = '<div class="job434-list">' + cardsHtml + '</div>';
      }

      if (jobsContainer) {
        jobsContainer.addEventListener("click", function(ev) {
          const hdrBtn = ev.target.closest ? ev.target.closest(".job434-hdr") : null;
          if (!hdrBtn) return;
          ev.preventDefault();
          ev.stopPropagation();
          const card = hdrBtn.closest(".job434-card");
          if (!card) return;
          const key = card.getAttribute("data-card-key");
          const nowOpen = !card.classList.contains("is-open");
          card.classList.toggle("is-open", nowOpen);
          hdrBtn.setAttribute("aria-expanded", nowOpen ? "true" : "false");
          if (key) {
            if (nowOpen) openCardKeys.add(key);
            else openCardKeys.delete(key);
          }
        });
      }

      if (tbody) {
        tbody.addEventListener("click", function(ev) {
          const row = ev.target.closest("tr[data-kpi-date]");
          if (!row) return;
          const dk = row.getAttribute("data-kpi-date");
          renderJobsForDate(dk);
        });
        const keys = Object.keys(JOBS_BY_DATE);
        const firstWithJobs = keys.find(k => Array.isArray(JOBS_BY_DATE[k].jobs) && JOBS_BY_DATE[k].jobs.length > 0);
        const initialKey = firstWithJobs || keys[0];
        if (initialKey) {
          renderJobsForDate(initialKey);
        }
      }
    })();
  <\/script>
</body>
</html>`;
    }

    function downloadKpiRecapHtml(mode) {
      const anchorStr = (appState.kpiView && appState.kpiView.anchorDate) || appState.selectedDate || getTodayDateKey();
      const meta = getKpiPeriodData(mode, anchorStr);
      const htmlContent = buildStandaloneKpiHtml(mode);
      const blob = new Blob([htmlContent], { type: "text/html;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = meta.fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1200);
      const statusEl = document.getElementById("kpiDownloadStatus");
      if (statusEl) {
        statusEl.textContent = `Diunduh: ${meta.fileName} (${meta.periodTitle})`;
      }
    }
