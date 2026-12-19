    const STORAGE_KEY = "slip_jam_kerja_v4_3_6";

    function defaultState() {
      const initNow = new Date();
      const initY = initNow.getFullYear();
      const initM = initNow.getMonth();
      const initD = initNow.getDate();
      const initKey = formatDateKey(initY, initM, initD);
      return {
        year: initY,
        month: initM,
        selectedDate: initKey,
        activePeriod: getPeriodOfDay(initD),
        entries: {},
        dateMeta: {},
        shiftPlanner: {
          appliedLabel: "NS",
          shiftChoice: "NS",
          waktuChoice: "PAGI",
          scopeChoice: "1_MINGGU",
          weekNightMap: {}
        },
        cutiData: {
          turunDate: "",
          masaBerlakuDate: "",
          hakCuti: 0,
          markedDates: {}
        },
        config: {
          gpFull: 0, dpi: 0, premi: 0, rice: 0, transport: 0, transportMaxGp: 0,
          spsiSingle: 0, bpjsSingle: 0, jhtSingle: 0, pensionSingle: 0
        },
        rateSnapshots: []
      };
    }

    let appState = loadState();

    function loadState() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return defaultState();
        const parsed = JSON.parse(raw);
        const base = defaultState();
        const parsedCuti = { ...base.cutiData, ...(parsed.cutiData || {}) };
        if (parsedCuti.hakCuti === undefined || parsedCuti.hakCuti === null || parsedCuti.hakCuti === "") {
          parsedCuti.hakCuti = 12;
        }
        const loaded = {
          ...base,
          ...parsed,
          entries: parsed.entries || {},
          dateMeta: parsed.dateMeta || {},
          cutiData: {
            ...parsedCuti,
            markedDates: { ...(parsedCuti.markedDates || {}) }
          },
          shiftPlanner: {
            ...base.shiftPlanner,
            ...(parsed.shiftPlanner || {}),
            weekNightMap: { ...((parsed.shiftPlanner && parsed.shiftPlanner.weekNightMap) || {}) }
          },
          rateSnapshots: Array.isArray(parsed.rateSnapshots) ? parsed.rateSnapshots : [],
          config: { ...base.config, ...(parsed.config || {}) }
        };
        delete loaded.entryHistory;
        delete loaded.dateMetaHistory;
        return loaded;
      } catch {
        return defaultState();
      }
    }

    function saveState() {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
    }

    let resetAllConfirmTimer = null;

    function disarmResetAllButton() {
      if (resetAllConfirmTimer) {
        clearTimeout(resetAllConfirmTimer);
        resetAllConfirmTimer = null;
      }
      const btn = document.getElementById("resetAllDataBtn");
      const box = document.getElementById("resetAllConfirmBox");
      if (btn) btn.classList.remove("is-confirm-armed");
      if (box) box.classList.remove("open");
    }

    function armResetAllConfirmation() {
      const btn = document.getElementById("resetAllDataBtn");
      const box = document.getElementById("resetAllConfirmBox");
      if (btn) btn.classList.add("is-confirm-armed");
      if (box) box.classList.add("open");
      if (resetAllConfirmTimer) clearTimeout(resetAllConfirmTimer);
      resetAllConfirmTimer = setTimeout(() => {
        disarmResetAllButton();
      }, 6000);
    }

    function executeResetAllData() {
      localStorage.removeItem(STORAGE_KEY);
      appState = defaultState();
      saveState();
      disarmResetAllButton();
      disarmResetCutiButton();
      loadConfigInputs();
      syncCalShiftPanel();
      renderAll();

      const confirmYesBtn = document.getElementById("confirmResetAllYesBtn");
      if (confirmYesBtn) {
        const orig = confirmYesBtn.textContent;
        confirmYesBtn.textContent = "Direset ✓";
        setTimeout(() => {
          confirmYesBtn.textContent = orig;
        }, 1200);
      }
    }

    // === OLAH DATA INTERACTIVE HANDLERS (V4.4.2) ===
    function initOlahDataHandlers() {
      const toggleBtn = document.getElementById("olahDataToggleBtn");
      const drawer = document.getElementById("olahDataDrawer");
      const chev = document.getElementById("olahDataChevron");
      const resetBtn = document.getElementById("resetAllDataBtn");
      const resetPanel = document.getElementById("olahResetPanel");
      const yesResetBtn = document.getElementById("confirmResetAllYesBtn");
      const noResetBtn = document.getElementById("confirmResetAllNoBtn");
      const importBtn = document.getElementById("importDataBtn");
      const importFileInp = document.getElementById("importDataFileInput");
      const exportBtn = document.getElementById("exportDataBtn");

      const toastEl = document.getElementById("olahDataStatusToast");

      let selectedHtmlVisualMode = null;

      function showOlahToast(msg, isError) {
        if (!toastEl) return;
        toastEl.textContent = msg || "";
        toastEl.classList.toggle("is-error", Boolean(isError));
        toastEl.classList.toggle("show", Boolean(msg));
      }

      function closeOlahSubpanels() {
        if (resetPanel) resetPanel.classList.remove("open");
        if (resetBtn) resetBtn.classList.remove("armed");
      }

      function setOlahDrawerOpen(open) {
        if (!drawer || !toggleBtn) return;
        drawer.classList.toggle("open", open);
        toggleBtn.classList.toggle("open", open);
        toggleBtn.setAttribute("aria-expanded", open ? "true" : "false");
        if (chev) chev.textContent = open ? "▾" : "▴";
        if (!open) {
          closeOlahSubpanels();
          showOlahToast("");
        }
      }

      if (toggleBtn) {
        toggleBtn.addEventListener("click", (ev) => {
          ev.stopPropagation();
          const nextOpen = !(drawer && drawer.classList.contains("open"));
          setOlahDrawerOpen(nextOpen);
        });
      }

      if (resetBtn) {
        resetBtn.onclick = (ev) => {
          ev.stopPropagation();
          const willOpen = !(resetPanel && resetPanel.classList.contains("open"));
          closeOlahSubpanels();
          if (willOpen) {
            if (resetPanel) resetPanel.classList.add("open");
            resetBtn.classList.add("armed");
          }
        };
      }

      if (noResetBtn) {
        noResetBtn.onclick = (ev) => {
          ev.stopPropagation();
          closeOlahSubpanels();
          showOlahToast("");
        };
      }

      if (yesResetBtn) {
        yesResetBtn.onclick = (ev) => {
          ev.stopPropagation();
          executeResetAllData();
          closeOlahSubpanels();
          showOlahToast("Semua data telah direset ke kondisi awal.", false);
        };
      }

      if (exportBtn) {
        exportBtn.addEventListener("click", (ev) => {
          ev.stopPropagation();
          closeOlahSubpanels();
          try {
            const payload = {
              app: "absensi-jam-kerja",
              schemaVersion: "v4.4.5",
              exportedAt: new Date().toISOString(),
              state: appState
            };
            const jsonStr = JSON.stringify(payload, null, 2);
            const blob = new Blob([jsonStr], { type: "application/json;charset=utf-8" });
            const url = URL.createObjectURL(blob);
            const stamp = new Date().toISOString().slice(0, 10);
            const a = document.createElement("a");
            a.href = url;
            a.download = `absensi-jam-kerja-backup-${stamp}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            setTimeout(() => URL.revokeObjectURL(url), 1200);
            showOlahToast("Backup JSON berhasil diunduh.", false);
          } catch (err) {
            showOlahToast("Gagal mengekspor data JSON.", true);
          }
        });
      }

      if (importBtn && importFileInp) {
        importBtn.addEventListener("click", (ev) => {
          ev.stopPropagation();
          closeOlahSubpanels();
          importFileInp.value = "";
          importFileInp.click();
        });

        importFileInp.addEventListener("change", () => {
          const file = importFileInp.files && importFileInp.files[0];
          if (!file) return;
          const reader = new FileReader();
          reader.onload = () => {
            try {
              const parsed = JSON.parse(String(reader.result || ""));
              const candidate = (parsed && typeof parsed === "object" && parsed.state && typeof parsed.state === "object")
                ? parsed.state
                : parsed;
              if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) {
                showOlahToast("Format file tidak valid. Gunakan file backup JSON aplikasi.", true);
                return;
              }
              const hasKnownKeys = ["entries", "dateMeta", "cutiData", "config", "jobEntries", "kpiView"]
                .some(k => Object.prototype.hasOwnProperty.call(candidate, k));
              if (!hasKnownKeys) {
                showOlahToast("Struktur data JSON tidak dikenali.", true);
                return;
              }
              localStorage.setItem(STORAGE_KEY, JSON.stringify(candidate));
              appState = loadState();
              ensureJobAndKpiState();
              saveState();
              loadConfigInputs();
              syncCalShiftPanel();
              renderAll();
              renderJobView();
              renderKpiView();
              showOlahToast(`Import berhasil dari "${file.name}".`, false);
            } catch (err) {
              showOlahToast("File JSON rusak atau tidak dapat dibaca.", true);
            }
          };
          reader.onerror = () => {
            showOlahToast("Gagal membaca file yang dipilih.", true);
          };
          reader.readAsText(file, "utf-8");
        });
      }

      document.addEventListener("click", (ev) => {
        const dock = document.getElementById("guideCardResetAll");
        if (!dock) return;
        if (!dock.contains(ev.target)) {
          setOlahDrawerOpen(false);
        }
      }, true);
    }
