    function formatSlipNum(num) {
      const val = Math.round(Math.abs(Number(num) || 0));
      if (val === 0) return "0";
      return val.toLocaleString("en-US");
    }

    function formatSlipHourShort(h) {
      const n = Number((Number(h) || 0).toFixed(2));
      return String(n).replace(".", ",");
    }

    function splitOtPureHours(pureH, wageH) {
      const p = Number(pureH) || 0;
      const w = Number(wageH) || 0;
      if (p <= 0 || w <= 0) return { ot1Pure: 0, ot2Pure: 0 };
      if (w <= 1.5 + 1e-6) {
        return { ot1Pure: +(w / 1.5).toFixed(4), ot2Pure: 0 };
      }
      const ot1 = 1;
      const ot2 = Math.max(0, +((w - 1.5) / 2).toFixed(4));
      return { ot1Pure: ot1, ot2Pure: ot2 };
    }

    function renderSlip() {
      const y = appState.year;
      const m = appState.month;
      const period = appState.activePeriod;
      const prefix = `${y}-${pad(m + 1)}-`;

      document.querySelectorAll(".period-tab").forEach(btn => {
        btn.classList.toggle("active", btn.dataset.period === period);
      });

      const isP1 = period === "P1";
      document.getElementById("slipPeriodTitle").textContent = isP1
        ? `Rekap Periode 16–31 (${MONTHS[m].slice(0,3)} ${y})`
        : `Rekap Periode 1–15 (${MONTHS[m].slice(0,3)} ${y})`;

      const totalDaysInMonth = new Date(y, m + 1, 0).getDate();
      const effectiveEntries = {};
      const holidayOkSet = {};
      for (let dAll = 1; dAll <= totalDaysInMonth; dAll++) {
        const kAll = formatDateKey(y, m, dAll);
        if (isNationalHolidayWeekday(kAll)) {
          holidayOkSet[kAll] = true;
        } else if (appState.entries[kAll] && !isCalendarOffDate(kAll)) {
          effectiveEntries[kAll] = appState.entries[kAll];
        }
      }

      let hasPmOrMkInMonth = false;
      for (let dScan = 1; dScan <= totalDaysInMonth; dScan++) {
        const kScan = formatDateKey(y, m, dScan);
        const eScan = effectiveEntries[kScan];
        if (eScan && eScan.presetId === "permisi_mangkir") {
          hasPmOrMkInMonth = true;
          break;
        }
      }

      let workDays = 0;
      let transportDays = 0;
      let totalWorkHours = 0;
      let totalOt1Pure = 0;
      let totalOt2Pure = 0;
      let totalShortHours = 0;
      let countCuti = 0;
      let countSakit = 0;
      let countPermisi = 0;
      let countMangkir = 0;
      let pmMkDaysInPeriod = 0;
      const logs = [];

      for (let day = 1; day <= totalDaysInMonth; day++) {
        if (getPeriodOfDay(day) !== period) continue;
        const key = formatDateKey(y, m, day);
        if (holidayOkSet[key]) {
          const dMetaHol = (appState.dateMeta && appState.dateMeta[key]) || { color: "default", note: "" };
          const holLabel = HOLIDAYS_ID[key] || (dMetaHol.note && String(dMetaHol.note).trim()) || "Libur Manual";
          const isNightHol = isNightWeekForDateKey(key);
          const holShift = isNightHol ? "SHIFT_3" : "SHIFT_1";
          const holShiftCode = isNightHol ? "S3" : "S1";
          const evHol = {
            pureHours: 0,
            wageHours: 0,
            hours: 0,
            otHours: 0,
            shortHours: 0,
            isWork: true,
            countsTransport: false,
            deductPremi: false
          };
          workDays += 1;
          totalWorkHours += getShiftRegularHours(holShift, key);
          logs.push({ day, desc: `${holShiftCode} OFF (${holLabel} — OW tanpa transport)`, ev: evHol });
          continue;
        }
        const entry = effectiveEntries[key];
        if (!entry) continue;
        const ev = evaluateEntry(entry, key);
        const meta = SHIFT_META[entry.shift] || (entry.shift ? SHIFT_META.SHIFT_1 : { code: "-" });

        if (ev.isWork) {
          workDays += 1;
          const regH = getShiftRegularHours(entry.shift, key);
          const adjRegH = ev.pureHours < 0 ? Math.max(0, regH + ev.pureHours) : regH;
          const pureOt = ev.pureHours > 0 ? ev.pureHours : 0;
          totalWorkHours += (adjRegH + pureOt);
        }

        if (entry.presetId === "cuti_sakit") {
          const lt = normalizeLeaveSubType(entry.leaveType);
          if (lt === "S") countSakit += 1;
          else countCuti += 1;
        } else if (entry.presetId === "permisi_mangkir") {
          pmMkDaysInPeriod += 1;
          if (entry.permitType === "MANGKIR") countMangkir += 1;
          else countPermisi += 1;
        }

        if (ev.countsTransport) transportDays += 1;
        if (ev.pureHours > 0 && ev.wageHours > 0) {
          const split = splitOtPureHours(ev.pureHours, ev.wageHours);
          totalOt1Pure += split.ot1Pure;
          totalOt2Pure += split.ot2Pure;
        }
        totalShortHours += ev.shortHours;

        let desc = `${meta.code}`;
        if (entry.presetId === "cuti_sakit") desc += ` (${entry.leaveType || "Cuti"})`;
        else if (entry.presetId === "permisi_mangkir") desc += ` (${entry.permitType === "MANGKIR" ? "MK" : "PM"})`;
        else if (entry.presetId === "pulang_awal") desc += entry.earlyOutTime ? ` (PA ${entry.earlyOutTime})` : ` (PA)`;
        else if (entry.presetId && entry.presetId !== "none") desc += ` (${entry.presetId})`;
        if (entry.note) desc += ` — ${entry.note}`;

        logs.push({ day, desc, ev, isPmMk: entry.presetId === "permisi_mangkir" });
      }

      let refDateKey = formatDateKey(y, m, 1);
      const periodEntryKeys = Object.keys(appState.entries).filter(k => {
        if (!k.startsWith(prefix)) return false;
        const dNum = Number(k.split("-")[2]);
        return getPeriodOfDay(dNum) === period;
      }).sort();
      if (periodEntryKeys.length > 0) {
        refDateKey = periodEntryKeys[periodEntryKeys.length - 1];
      }

      const cfg = getConfigForDateKey(refDateKey);
      const rate = getHourlyRate(period, refDateKey);

      const gpFullVal = Number(cfg.gpFull) || 0;
      const basePay = gpFullVal;
      const dpi = Number(cfg.dpi) || 0;
      const premiRaw = Number(cfg.premi) || 0;
      const premiNet = isP1 ? (hasPmOrMkInMonth ? 0 : premiRaw) : 0;
      const riceRaw = Number(cfg.rice) || 0;
      const rice = !isP1 ? riceRaw : 0;
      const rawTransportRate = Number(cfg.transport) || 0;
      const transportRate = getEffectiveTransportRate(gpFullVal, Number(cfg.transportMaxGp) || 0, rawTransportRate, refDateKey);
      const transportTotal = transportDays * transportRate;

      const ot1Pay = (totalOt1Pure * 1.5) * rate;
      const ot2Pay = (totalOt2Pure * 2) * rate;
      const shortPay = totalShortHours * rate;
      const pmMkDailyRate = (gpFullVal * 2) / 30;
      const potGajiPmMk = pmMkDaysInPeriod * pmMkDailyRate;

      const spsiRaw = Number(cfg.spsiSingle) || 0;
      const bpjsRaw = Number(cfg.bpjsSingle) || 0;
      const jhtRaw = Number(cfg.jhtSingle) || 0;
      const pensionRaw = Number(cfg.pensionSingle) || 0;

      const spsi = !isP1 ? spsiRaw : 0;
      const bpjs = isP1 ? bpjsRaw : 0;
      const jht = isP1 ? jhtRaw : 0;
      const pension = isP1 ? pensionRaw : 0;

      const grossTotal = basePay + dpi + premiNet + rice + transportTotal + ot1Pay + ot2Pay;
      const deductTotal = spsi + bpjs + jht + pension + shortPay + potGajiPmMk;
      const netTotal = grossTotal - deductTotal;
      const paymentRounded = netTotal > 0 ? Math.ceil(Math.round(netTotal) / 500) * 500 : 0;

      const ot1Disp = formatSlipHourShort(totalOt1Pure);
      const ot2Disp = formatSlipHourShort(totalOt2Pure);

      const pendapatanRows = [
        { lbl: "GAJI POKOK", val: formatSlipNum(basePay), isZero: Math.round(basePay) === 0, cls: "" },
        { lbl: "COMPENSATION", val: "0", isZero: true, cls: "" },
        { lbl: "DPI", val: formatSlipNum(dpi), isZero: Math.round(dpi) === 0, cls: "" },
        { lbl: "INSEN", val: "0", isZero: true, cls: "" },
        { lbl: "PREMI", val: formatSlipNum(premiNet), isZero: Math.round(premiNet) === 0, cls: "" },
        { lbl: "U BERAS", val: formatSlipNum(rice), isZero: Math.round(rice) === 0, cls: "" },
        { lbl: "ALLOWANCE", val: "0", isZero: true, cls: "" },
        { lbl: "SUMBANGAN", val: "0", isZero: true, cls: "" },
        { lbl: "TRANS", val: formatSlipNum(transportTotal), isZero: Math.round(transportTotal) === 0, cls: "" },
        { lbl: "UANGMAKAN", val: "0", isZero: true, cls: "" },
        { lbl: "KOREKSI", val: "0", isZero: true, cls: "" },
        { lbl: `LEMBUR 1 (${ot1Disp}j)`, val: formatSlipNum(ot1Pay), isZero: Math.round(ot1Pay) === 0, cls: "pos" },
        { lbl: `LEMBUR 2 (${ot2Disp}j)`, val: formatSlipNum(ot2Pay), isZero: Math.round(ot2Pay) === 0, cls: "pos" },
        { lbl: "LEMBUR 3 (0j)", val: "0", isZero: true, cls: "" },
        { lbl: "LEMBUR 4 (0j)", val: "0", isZero: true, cls: "" }
      ];

      document.getElementById("slipPendapatanList").innerHTML = pendapatanRows.map(r => `
        <div class="slip-mini-row${r.isZero ? " is-zero" : ""}">
          <span class="lbl" title="${r.lbl}">${r.lbl}</span>
          <span class="val ${r.isZero ? "" : r.cls}">${r.val}</span>
        </div>
      `).join("");

      document.getElementById("slipGrossTotal").textContent = formatSlipNum(grossTotal);

      const hutangVal = spsi;
      const potonganRows = [
        { lbl: "BPJS 0.5", val: formatSlipNum(bpjs), isZero: Math.round(bpjs) === 0, cls: "neg" },
        { lbl: "JHT-2", val: formatSlipNum(jht), isZero: Math.round(jht) === 0, cls: "neg" },
        { lbl: "TELAT / PA", val: formatSlipNum(shortPay), isZero: Math.round(shortPay) === 0, cls: "neg" },
        { lbl: "HUTANG", val: formatSlipNum(hutangVal), isZero: Math.round(hutangVal) === 0, cls: "neg" },
        { lbl: "POT GAJI", val: formatSlipNum(potGajiPmMk), isZero: Math.round(potGajiPmMk) === 0, cls: "neg" },
        { lbl: "PENSION", val: formatSlipNum(pension), isZero: Math.round(pension) === 0, cls: "neg" }
      ];

      document.getElementById("slipPotonganList").innerHTML = potonganRows.map(r => `
        <div class="slip-mini-row${r.isZero ? " is-zero" : ""}">
          <span class="lbl">${r.lbl}</span>
          <span class="val ${r.isZero ? "" : r.cls}">${r.val}</span>
        </div>
      `).join("");

      const deductEl = document.getElementById("slipDeductTotal");
      if (deductEl) {
        deductEl.textContent = formatSlipNum(deductTotal);
      }

      const totalOwHours = Number(Math.max(0, totalWorkHours - (totalOt1Pure + totalOt2Pure)).toFixed(2));
      const totalLemburPureHours = Number(Math.max(0, totalOt1Pure + totalOt2Pure).toFixed(2));
      const jamKerjaOwDisp = formatSlipHourShort(totalOwHours);
      const jamLemburOtDisp = formatSlipHourShort(totalLemburPureHours);
      const kehadiranRows = [
        { lbl: "HARI KERJA", val: `${workDays} Hari`, isZero: workDays === 0, cls: "" },
        { lbl: "JAM KERJA", val: `${jamKerjaOwDisp} Jam`, isZero: Number(totalOwHours.toFixed(2)) === 0, cls: "" },
        { lbl: "JAM LEMBUR", val: `${jamLemburOtDisp} Jam`, isZero: Number(totalLemburPureHours.toFixed(2)) === 0, cls: "pos" },
        { lbl: "CUTI", val: `${countCuti} Hari`, isZero: countCuti === 0, cls: "acc" },
        { lbl: "SAKIT", val: `${countSakit} Hari`, isZero: countSakit === 0, cls: "acc" },
        { lbl: "PERMISI", val: `${countPermisi} Hari`, isZero: countPermisi === 0, cls: "neg" },
        { lbl: "MANGKIR", val: `${countMangkir} Hari`, isZero: countMangkir === 0, cls: "neg" }
      ];

      document.getElementById("slipKehadiranList").innerHTML = kehadiranRows.map(r => `
        <div class="slip-mini-row${r.isZero ? " is-zero" : ""}">
          <span class="lbl">${r.lbl}</span>
          <span class="val ${r.isZero ? "" : r.cls}">${r.val}</span>
        </div>
      `).join("");

      document.getElementById("slipFormulaText").textContent = `${formatSlipNum(grossTotal)} - ${formatSlipNum(deductTotal)}`;

      const netEl = document.getElementById("slipNetTotal");
      netEl.textContent = formatRupiah(netTotal);
      netEl.className = netTotal >= 0 ? "pos" : "neg";

      document.getElementById("slipPaymentTotal").textContent = formatRupiah(paymentRounded);

      document.getElementById("logCount").textContent = `${logs.length} entri`;
      const logList = document.getElementById("periodLogList");
      if (!logs.length) {
        logList.innerHTML = `<div style="color:var(--muted); font-size:12px;">Belum ada catatan di periode ini.</div>`;
      } else {
        logList.innerHTML = logs.map(item => {
          const nom = item.isPmMk
            ? (pmMkDailyRate > 0 ? `<span class="neg">${formatRupiah(-pmMkDailyRate)}</span>` : `<span>Rp 0</span>`)
            : item.ev.hours > 0
              ? `<span class="pos">${formatRupiah(item.ev.hours * rate)}</span>`
              : item.ev.hours < 0
                ? `<span class="neg">${formatRupiah(item.ev.hours * rate)}</span>`
                : `<span>Rp 0</span>`;
          return `
            <div class="log-item">
              <div><strong>Tgl ${item.day}</strong> • ${item.desc}</div>
              <div>${nom}</div>
            </div>
          `;
        }).join("");
      }
    }
    function syncTransportInputLock() {
      const gpEl = document.getElementById("cfgGpFull");
      const maxGpEl = document.getElementById("cfgTransportMaxGp");
      const nomEl = document.getElementById("cfgTransport");
      if (!maxGpEl || !nomEl) return;
      const gpVal = gpEl ? (Number(gpEl.value) || 0) : (Number(appState.config.gpFull) || 0);
      const maxGpVal = Number(maxGpEl.value) || 0;
      const canInput = maxGpVal > 0 && (gpVal * 2) < maxGpVal;
      nomEl.disabled = !canInput;
      if (!canInput) {
        nomEl.value = 0;
      }
      nomEl.style.opacity = canInput ? "1" : "0.55";
      nomEl.style.cursor = canInput ? "text" : "not-allowed";
    }

    function syncNominalZeroGrayState() {
      syncTransportInputLock();
      document.querySelectorAll("input.nominal-zero-gray").forEach(inp => {
        const raw = String(inp.value ?? "").trim();
        const isZero = raw === "" || Number(raw) === 0;
        inp.classList.toggle("is-zero", isZero);
      });
      const prevEl = document.getElementById("cfgHourlyPreview");
      if (prevEl) {
        const gpInput = document.getElementById("cfgGpFull");
        const riceInput = document.getElementById("cfgRice");
        const gpVal = gpInput ? (Number(gpInput.value) || 0) : getFullGpValue();
        const riceVal = riceInput ? (Number(riceInput.value) || 0) : getRiceValue();
        const rateVal = ((gpVal * 2) + riceVal) / 173;
        prevEl.classList.toggle("is-zero", Math.round(rateVal) === 0);
      }
    }

    function loadConfigInputs() {
      const cfg = getCurrentViewConfig();
      appState.config = { ...cfg };
      const map = {
        cfgGpFull: "gpFull",
        cfgDpi: "dpi",
        cfgPremi: "premi",
        cfgRice: "rice",
        cfgTransportMaxGp: "transportMaxGp",
        cfgTransport: "transport",
        cfgSpsiSingle: "spsiSingle",
        cfgBpjsSingle: "bpjsSingle",
        cfgJhtSingle: "jhtSingle",
        cfgPensionSingle: "pensionSingle"
      };
      Object.entries(map).forEach(([elId, prop]) => {
        const el = document.getElementById(elId);
        if (el) el.value = Number(cfg[prop]) || 0;
      });
      syncNominalZeroGrayState();
      document.getElementById("cfgHourlyPreview").textContent = `${formatRupiah(getHourlyRate(appState.activePeriod))} / jam`;
    }

    function saveConfigInputs() {
      const map = {
        cfgGpFull: "gpFull",
        cfgDpi: "dpi",
        cfgPremi: "premi",
        cfgRice: "rice",
        cfgTransportMaxGp: "transportMaxGp",
        cfgTransport: "transport",
        cfgSpsiSingle: "spsiSingle",
        cfgBpjsSingle: "bpjsSingle",
        cfgJhtSingle: "jhtSingle",
        cfgPensionSingle: "pensionSingle"
      };
      Object.entries(map).forEach(([elId, prop]) => {
        const el = document.getElementById(elId);
        if (el) appState.config[prop] = Number(el.value) || 0;
      });
      const gpNow = Number(appState.config.gpFull) || 0;
      const maxGpNow = Number(appState.config.transportMaxGp) || 0;
      if (maxGpNow <= 0 || (gpNow * 2) >= maxGpNow) {
        appState.config.transport = 0;
        const tEl = document.getElementById("cfgTransport");
        if (tEl) tEl.value = 0;
      }

      const effDate = getActiveEffectiveDateForView();
      const snaps = ensureRateSnapshots();
      const snapshotCopy = JSON.parse(JSON.stringify(appState.config));
      const existingIdx = snaps.findIndex(s => String(s.effectiveDate) === String(effDate));
      if (existingIdx >= 0) {
        snaps[existingIdx].config = snapshotCopy;
      } else {
        snaps.push({ effectiveDate: effDate, config: snapshotCopy });
      }
      snaps.sort((a, b) => String(a.effectiveDate).localeCompare(String(b.effectiveDate)));

      syncNominalZeroGrayState();
      saveState();
      document.getElementById("cfgHourlyPreview").textContent = `${formatRupiah(getHourlyRate(appState.activePeriod, effDate))} / jam`;
      renderAll();
      const saveBtn = document.getElementById("saveCfgBtn");
      if (saveBtn) {
        const origText = saveBtn.textContent;
        saveBtn.textContent = "Tersimpan ✓";
        setTimeout(() => { saveBtn.textContent = origText; }, 1000);
      }
    }
