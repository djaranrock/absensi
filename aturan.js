    const HOLIDAYS_ID = {
      "2024-01-01": "Tahun Baru 2024 Masehi",
      "2024-02-08": "Isra Mikraj Nabi Muhammad SAW",
      "2024-02-10": "Tahun Baru Imlek 2575 Kongzili",
      "2024-03-11": "Hari Suci Nyepi (Tahun Baru Saka 1946)",
      "2024-03-29": "Wafat Yesus Kristus",
      "2024-03-31": "Hari Paskah",
      "2024-04-10": "Idul Fitri 1445 H",
      "2024-04-11": "Idul Fitri 1445 H",
      "2024-05-01": "Hari Buruh Internasional",
      "2024-05-09": "Kenaikan Yesus Kristus",
      "2024-05-23": "Hari Raya Waisak 2568 BE",
      "2024-06-01": "Hari Lahir Pancasila",
      "2024-06-17": "Idul Adha 1445 H",
      "2024-07-07": "Tahun Baru Islam 1446 H",
      "2024-08-17": "Proklamasi Kemerdekaan RI",
      "2024-09-16": "Maulid Nabi Muhammad SAW",
      "2024-12-25": "Hari Raya Natal",
      "2025-01-01": "Tahun Baru 2025 Masehi",
      "2025-01-27": "Isra Mikraj Nabi Muhammad SAW",
      "2025-01-29": "Tahun Baru Imlek 2576 Kongzili",
      "2025-03-29": "Hari Suci Nyepi (Tahun Baru Saka 1947)",
      "2025-03-31": "Idul Fitri 1446 H",
      "2025-04-01": "Idul Fitri 1446 H",
      "2025-04-18": "Wafat Yesus Kristus",
      "2025-04-20": "Hari Paskah",
      "2025-05-01": "Hari Buruh Internasional",
      "2025-05-12": "Hari Raya Waisak 2569 BE",
      "2025-05-29": "Kenaikan Yesus Kristus",
      "2025-06-01": "Hari Lahir Pancasila",
      "2025-06-06": "Idul Adha 1446 H",
      "2025-06-27": "Tahun Baru Islam 1447 H",
      "2025-08-17": "Proklamasi Kemerdekaan RI",
      "2025-09-05": "Maulid Nabi Muhammad SAW",
      "2025-12-25": "Hari Raya Natal",
      "2026-01-01": "Tahun Baru 2026 Masehi",
      "2026-01-16": "Isra Mikraj Nabi Muhammad SAW",
      "2026-02-17": "Tahun Baru Imlek 2577 Kongzili",
      "2026-03-19": "Hari Suci Nyepi Tahun Baru Saka 1948",
      "2026-03-21": "Idul Fitri 1447 H",
      "2026-03-22": "Idul Fitri 1447 H",
      "2026-04-03": "Wafat Yesus Kristus",
      "2026-04-05": "Hari Kebangkitan Yesus Kristus (Paskah)",
      "2026-05-01": "Hari Buruh Internasional",
      "2026-05-14": "Kenaikan Yesus Kristus",
      "2026-05-27": "Idul Adha 1447 H",
      "2026-05-31": "Hari Raya Waisak 2570 BE",
      "2026-06-01": "Hari Lahir Pancasila",
      "2026-06-16": "Tahun Baru Islam 1448 H",
      "2026-08-17": "Proklamasi Kemerdekaan RI",
      "2026-08-25": "Maulid Nabi Muhammad SAW",
      "2026-12-25": "Hari Raya Natal",
      "2027-01-01": "Tahun Baru 2027 Masehi",
      "2027-01-05": "Isra Mikraj Nabi Muhammad SAW",
      "2027-02-06": "Tahun Baru Imlek 2578 Kongzili",
      "2027-03-08": "Hari Suci Nyepi (Tahun Baru Saka 1949)",
      "2027-03-10": "Idul Fitri 1448 Hijriah",
      "2027-03-11": "Idul Fitri 1448 Hijriah",
      "2027-03-26": "Wafat Yesus Kristus",
      "2027-03-28": "Hari Kebangkitan Yesus Kristus (Paskah)",
      "2027-05-01": "Hari Buruh Internasional",
      "2027-05-06": "Kenaikan Yesus Kristus",
      "2027-05-17": "Idul Adha 1448 Hijriah",
      "2027-05-20": "Hari Raya Waisak 2571 BE",
      "2027-06-01": "Hari Lahir Pancasila",
      "2027-06-06": "1 Muharam Tahun Baru Islam 1449 Hijriah",
      "2027-08-15": "Maulid Nabi Muhammad SAW",
      "2027-08-17": "Proklamasi Kemerdekaan RI",
      "2027-12-25": "Kelahiran Yesus Kristus (Natal)",
      "2027-12-26": "Isra Mikraj Nabi Muhammad SAW"
    };

    const MONTHS = [
      "Januari", "Februari", "Maret", "April", "Mei", "Juni",
      "Juli", "Agustus", "September", "Oktober", "November", "Desember"
    ];

    const SHIFT_META = {
      SHIFT_1: { code: "S1", label: "S1 (07:30–15:15)", hasOt: true, weeklyTargetHours: 40 },
      SHIFT_2: { code: "S2", label: "S2 (15:30–23:00 / Sab 12:30–17:30)", hasOt: false, weeklyTargetHours: 40 },
      SHIFT_3: { code: "S3", label: "S3 (19:30–04:00 + OT)", hasOt: true, weeklyTargetHours: 40 },
      SHIFT_4: { code: "S4", label: "S4 (22:00–07:30)", hasOt: false, weeklyTargetHours: 40 }
    };

    function pad(n) { return String(n).padStart(2, "0"); }

    function formatDateKey(y, m, d) {
      return `${y}-${pad(m + 1)}-${pad(d)}`;
    }

    function getTodayDateKey() {
      const nowObj = new Date();
      return formatDateKey(nowObj.getFullYear(), nowObj.getMonth(), nowObj.getDate());
    }

    function getPeriodOfDay(day) {
      return day >= 16 ? "P1" : "P2";
    }

    function formatRupiah(num) {
      const sign = num < 0 ? "-" : "";
      return sign + "Rp " + Math.round(Math.abs(num)).toLocaleString("id-ID");
    }

    function formatHours(h) {
      const sign = h > 0 ? "+" : "";
      return `${sign}${Number(h.toFixed(2))} jam`;
    }

    function ensureRateSnapshots() {
      if (!Array.isArray(appState.rateSnapshots)) {
        appState.rateSnapshots = [];
      }
      appState.rateSnapshots.sort((a, b) => String(a.effectiveDate).localeCompare(String(b.effectiveDate)));
      return appState.rateSnapshots;
    }

    function getActiveEffectiveDateForView() {
      return formatDateKey(appState.year, appState.month, 1);
    }

    function getConfigForDateKey(dateKey) {
      const snaps = ensureRateSnapshots();
      if (!snaps.length) {
        return { ...defaultState().config, ...(appState.config || {}) };
      }
      const target = dateKey || getActiveEffectiveDateForView();
      let matched = null;
      for (let i = 0; i < snaps.length; i++) {
        if (String(snaps[i].effectiveDate) <= String(target)) {
          matched = snaps[i];
        } else {
          break;
        }
      }
      if (matched && matched.config) {
        return { ...defaultState().config, ...matched.config };
      }
      return { ...defaultState().config, ...(appState.config || {}) };
    }

    function getCurrentViewConfig() {
      return getConfigForDateKey(getActiveEffectiveDateForView());
    }

    function getFullGpValue(dateKey) {
      const cfg = getConfigForDateKey(dateKey);
      return Number(cfg.gpFull) || 0;
    }

    function getEffectiveTransportRate(fullGpOverride, maxGpOverride, nominalOverride, dateKey) {
      const cfg = getConfigForDateKey(dateKey);
      const gpVal = typeof fullGpOverride === "number" ? fullGpOverride : (Number(cfg.gpFull) || 0);
      const maxGp = typeof maxGpOverride === "number" ? maxGpOverride : (Number(cfg.transportMaxGp) || 0);
      const nom = typeof nominalOverride === "number" ? nominalOverride : (Number(cfg.transport) || 0);
      if (maxGp <= 0) return 0;
      if ((gpVal * 2) >= maxGp) return 0;
      return nom;
    }

    function getRiceValue(dateKey) {
      const cfg = getConfigForDateKey(dateKey);
      return Number(cfg.rice) || 0;
    }

    function getHourlyRate(period, dateKey) {
      const gp = getFullGpValue(dateKey);
      const rice = getRiceValue(dateKey);
      return ((gp * 2) + rice) / 173;
    }

    // Tahun ISO + nomor minggu. Minggu yang melewati 1 Januari punya SATU tahun ISO
    // (tahun tempat hari Kamis minggu itu berada), jadi 28 Des–3 Jan = satu kunci.
    function getIsoWeekInfo(y, m, d) {
      const target = new Date(Date.UTC(y, m, d));
      const dayNum = target.getUTCDay() || 7;
      target.setUTCDate(target.getUTCDate() + 4 - dayNum);
      const isoYear = target.getUTCFullYear();
      const yearStart = new Date(Date.UTC(isoYear, 0, 1));
      const week = Math.ceil((((target - yearStart) / 86400000) + 1) / 7);
      return { isoYear, week };
    }

    function getYearWeekNumber(y, m, d) {
      return getIsoWeekInfo(y, m, d).week;
    }

    function getWeekKey(y, m, d) {
      const info = getIsoWeekInfo(y, m, d);
      return `${info.isoYear}-W${pad(info.week)}`;
    }

    // Semua minggu ISO dalam satu tahun ISO (52 atau 53 minggu), dari W01 sampai terakhir.
    function listIsoWeekKeys(isoYear) {
      const jan4 = new Date(Date.UTC(isoYear, 0, 4));
      const mon = new Date(jan4);
      mon.setUTCDate(jan4.getUTCDate() - ((jan4.getUTCDay() || 7) - 1));
      const out = [];
      for (let w = 1; w <= 53; w++) {
        const day = new Date(mon);
        day.setUTCDate(mon.getUTCDate() + (w - 1) * 7);
        const info = getIsoWeekInfo(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate());
        if (info.isoYear !== isoYear) break;
        out.push({ week: w, key: `${isoYear}-W${pad(w)}` });
      }
      return out;
    }

    function isNightWeekForDateKey(dateKey) {
      const sp = appState.shiftPlanner || defaultState().shiftPlanner;
      const [y, m, d] = (dateKey || "2026-12-05").split("-").map(Number);
      const wkKey = getWeekKey(y, (m || 1) - 1, d || 1);
      return Boolean(sp.weekNightMap && sp.weekNightMap[wkKey]);
    }

    function isSaturdayNightOff(dateKey) {
      const dt = new Date((dateKey || "2026-12-05") + "T00:00:00");
      return dt.getDay() === 6 && isNightWeekForDateKey(dateKey);
    }

    function isNationalHolidayWeekday(dateKey) {
      const k = dateKey || appState.selectedDate || "2026-12-07";
      const dMeta = (appState.dateMeta && appState.dateMeta[k]) || { color: "default", note: "" };
      if (dMeta.color === "black") return false;
      const dt = new Date(k + "T00:00:00");
      const dow = dt.getDay();
      if (dow === 0) return false;
      if (isSaturdayNightOff(k)) return false;
      if (dMeta.color === "red") return true;
      return Boolean(HOLIDAYS_ID[k]);
    }

    function getShiftRegularHours(shift, dateKey) {
      const dt = new Date((dateKey || "2026-12-07") + "T00:00:00");
      const dow = dt.getDay();
      if (shift === "SHIFT_1") {
        if (dow === 5) return 6.5;
        if (dow === 6) return 5.5;
        return 7;
      }
      if (shift === "SHIFT_2") {
        if (dow === 6) return 5;
        return 7;
      }
      if (shift === "SHIFT_3" || shift === "SHIFT_4") {
        return 8;
      }
      return 0;
    }

    function fmtCalNum(val) {
      const n = Number((Number(val) || 0).toFixed(2));
      return `${n}`;
    }

    function fmtCalSigned(val) {
      const n = Number((Number(val) || 0).toFixed(2));
      if (n > 0) return `+${n}`;
      return `${n}`;
    }

    function isCalendarOffDate(dateKey) {
      const k = dateKey || appState.selectedDate || "2026-12-07";
      const dMeta = (appState.dateMeta && appState.dateMeta[k]) || { color: "default", note: "" };
      if (dMeta.color === "red") return true;
      if (dMeta.color === "black") return false;
      const dt = new Date(k + "T00:00:00");
      const dow = dt.getDay();
      const isSun = dow === 0;
      const isHol = Boolean(HOLIDAYS_ID[k]);
      return isSun || isHol || isSaturdayNightOff(k);
    }

    function getAvailableShiftsForDate(dateKey) {
      if (isCalendarOffDate(dateKey)) {
        return [];
      }
      if (isNightWeekForDateKey(dateKey)) {
        return ["SHIFT_3", "SHIFT_4"];
      }
      return ["SHIFT_1", "SHIFT_2"];
    }

    function getScheduleSummaryText(shift, dateKey) {
      const dt = new Date((dateKey || "2026-12-05") + "T00:00:00");
      const dow = dt.getDay();
      if (isCalendarOffDate(dateKey)) {
        return "Tanggal OFF — Input shift dan jam kerja dikunci.";
      }
      if (!shift) {
        return "Shift kosong. Patokan wajib mingguan: 40 jam.";
      }
      if (shift === "SHIFT_1") {
        if (dow >= 1 && dow <= 4) {
          return "S1 Sen–Kam: 07:30–15:15, istirahat 11:00 (45 mnt), istirahat OT 15:30–16:00 (0,5 jam) • Wajib 40j/mgg.";
        }
        if (dow === 5) {
          return "S1 Jum'at: 07:30–15:30, istirahat 11:30 (1,5 jam), pulang normal 15:30 (0 jam), OT 17:00/17:30/18:00 • Wajib 40j/mgg.";
        }
        if (dow === 6) {
          return "S1 Sabtu: 07:30–13:45 (1:45 PM), istirahat 11:00 (45 mnt), pulang normal 13:45 (0 jam), opsi 15:00 (+2j) & 15:30 (+3j) • Wajib 40j/mgg.";
        }
      }
      if (shift === "SHIFT_2") {
        if (dow === 6) {
          return "S2 Sabtu: 12:30–17:30 (5:30 PM), tanpa istirahat = 5,0 jam, tanpa OT • Wajib 40j/mgg.";
        }
        return "S2 Sen–Jum: 15:30–23:00, istirahat 18:00 (30 mnt) = 7,0 jam/hari, tanpa OT • Wajib 40j/mgg.";
      }
      if (shift === "SHIFT_3") {
        return "S3: 19:30–04:00, istirahat 23:30 (30 mnt); OT setelah 04:00 istirahat 04:00–05:00 (1 jam), hasil 04:00=0, 06:00=1,5, 06:30=2,5, 07:00=3,5, 07:30=4,5 • Wajib 40j/mgg.";
      }
      if (shift === "SHIFT_4") {
        return "S4: 22:00–07:30, istirahat 23:00 (30 mnt) + 04:00 (1 jam), tanpa OT • Wajib 40j/mgg.";
      }
      return "Jam wajib mingguan: 40 jam.";
    }

    function fmtPureSigned(val) {
      const n = Number((Number(val) || 0).toFixed(2));
      if (n > 0) return `+${n}`;
      return `${n}`;
    }

    function getStatusList(shift, dateKey) {
      const dt = new Date((dateKey || "2026-12-07") + "T00:00:00");
      const dow = dt.getDay();

      const regShiftHrs = getShiftRegularHours(shift, dateKey) || 7;
      const commonTail = [
        { id: "pulang_awal", label: "Pulang awal (PA)", pureHours: null, wageHours: null },
        { id: "cuti_sakit", label: "CT/BC/CB/Sakit", pureHours: 0, wageHours: 0 },
        { id: "permisi_mangkir", label: "Permisi (PM) / Mangkir (MK)", pureHours: -regShiftHrs, wageHours: -regShiftHrs }
      ];

      if (shift === "SHIFT_1") {
        if (dow === 5) {
          return [
            { id: "15:15", label: "15:15 (-0,25 jam)", pureHours: -0.25, wageHours: -0.25 },
            { id: "15:30", label: "15:30 (0 jam)", pureHours: 0, wageHours: 0 },
            { id: "17:00", label: "17:00 (+1 jam)", pureHours: 1, wageHours: 1.5 },
            { id: "17:30", label: "17:30 (+1,5 jam)", pureHours: 1.5, wageHours: 2.5 },
            { id: "18:00", label: "18:00 (+2 jam)", pureHours: 2, wageHours: 3.5 },
            ...commonTail
          ];
        }
        if (dow === 6) {
          return [
            { id: "13:45", label: "13:45 (0 jam)", pureHours: 0, wageHours: 0 },
            { id: "15:00", label: "15:00 (+1,25 jam)", pureHours: 1.25, wageHours: 2 },
            { id: "15:30", label: "15:30 (+1,75 jam)", pureHours: 1.75, wageHours: 3 },
            ...commonTail
          ];
        }
        return [
          { id: "15:15", label: "15:15 (0 jam)", pureHours: 0, wageHours: 0 },
          { id: "15:30", label: "15:30 (+0,25 jam)", pureHours: 0.25, wageHours: 0.375 },
          { id: "17:00", label: "17:00 (+1 jam)", pureHours: 1, wageHours: 2 },
          { id: "17:30", label: "17:30 (+1,5 jam)", pureHours: 1.5, wageHours: 3 },
          { id: "18:00", label: "18:00 (+2 jam)", pureHours: 2, wageHours: 4 },
          ...commonTail
        ];
      }

      if (shift === "SHIFT_3") {
        return [
          { id: "04:00", label: "04:00 (0 jam)", pureHours: 0, wageHours: 0 },
          { id: "06:00", label: "06:00 (+1 jam)", pureHours: 1, wageHours: 1.5 },
          { id: "06:30", label: "06:30 (+1,5 jam)", pureHours: 1.5, wageHours: 2.5 },
          { id: "07:00", label: "07:00 (+2 jam)", pureHours: 2, wageHours: 3.5 },
          { id: "07:30", label: "07:30 (+2,5 jam)", pureHours: 2.5, wageHours: 4.5 },
          ...commonTail
        ];
      }

      if (shift === "SHIFT_2") {
        return [
          { id: "23:00", label: dow === 6 ? "17:30 (0 jam)" : "23:00 (0 jam)", pureHours: 0, wageHours: 0 },
          { id: "pulang_awal", label: "Pulang awal (PA)", pureHours: null, wageHours: null }
        ];
      }

      if (shift === "SHIFT_4") {
        return [
          { id: "07:30", label: "07:30 (0 jam)", pureHours: 0, wageHours: 0 },
          { id: "pulang_awal", label: "Pulang awal (PA)", pureHours: null, wageHours: null }
        ];
      }

      return [
        { id: "none", label: "Kosong (0 jam)", pureHours: 0, wageHours: 0 }
      ];
    }

    function calcEarlyOutHours(shift, dateKey, hhmm) {
      if (!hhmm || !hhmm.includes(":")) return 0;
      const [h, m] = hhmm.split(":").map(Number);
      let mins = h * 60 + m;
      const dt = new Date((dateKey || "2026-12-07") + "T00:00:00");
      const dow = dt.getDay();

      let targetEnd = 15 * 60 + 15;
      if (shift === "SHIFT_1") {
        targetEnd = dow === 6 ? (13 * 60 + 45) : (dow === 5 ? (15 * 60 + 30) : (15 * 60 + 15));
      } else if (shift === "SHIFT_2") {
        targetEnd = dow === 6 ? (17 * 60 + 30) : (23 * 60);
      } else if (shift === "SHIFT_3") {
        if (h < 12) mins += 24 * 60;
        targetEnd = 28 * 60;
      } else if (shift === "SHIFT_4") {
        if (h < 15) mins += 24 * 60;
        targetEnd = 31 * 60 + 30;
      }

      const diffHours = (mins - targetEnd) / 60;
      return diffHours < 0 ? +diffHours.toFixed(3) : 0;
    }

    function evaluateEntry(entry, dateKey) {
      if (!entry) {
        return {
          pureHours: 0,
          wageHours: 0,
          hours: 0,
          otHours: 0,
          shortHours: 0,
          isWork: false,
          countsTransport: false,
          deductPremi: false
        };
      }
      const shift = entry.shift || "";
      const pid = entry.presetId || "15:15";
      const meta = SHIFT_META[shift] || SHIFT_META.SHIFT_1;

      let pureH = 0;
      let wageH = 0;
      let countsTransport = Boolean(shift);
      let deductPremi = false;

      if (pid === "cuti_sakit") {
        pureH = 0;
        wageH = 0;
        countsTransport = false;
      } else if (pid === "permisi_mangkir") {
        pureH = 0;
        wageH = 0;
        countsTransport = false;
        deductPremi = true;
      } else if (pid === "pulang_awal") {
        const eo = calcEarlyOutHours(shift, dateKey, entry.earlyOutTime);
        pureH = eo < 0 ? eo : 0;
        wageH = pureH;
        countsTransport = Boolean(shift);
      } else if (pid === "none") {
        pureH = 0;
        wageH = 0;
        countsTransport = false;
      } else {
        const list = getStatusList(shift, dateKey);
        const found = list.find(x => x.id === pid);
        pureH = found && typeof found.pureHours === "number" ? found.pureHours : 0;
        wageH = found && typeof found.wageHours === "number" ? found.wageHours : pureH;
      }

      if (!meta.hasOt) {
        if (pureH > 0) pureH = 0;
        if (wageH > 0) wageH = 0;
      }

      return {
        pureHours: pureH,
        wageHours: wageH,
        hours: wageH,
        otHours: wageH > 0 ? wageH : 0,
        shortHours: wageH < 0 ? Math.abs(wageH) : 0,
        isWork: Boolean(shift) && pid !== "cuti_sakit" && pid !== "permisi_mangkir" && pid !== "none",
        countsTransport,
        deductPremi
      };
    }
