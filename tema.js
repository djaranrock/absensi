/* Pilihan tema. Disimpan di hape, tidak ikut data absensi. */
(() => {
  const KUNCI = "absensi_tema";
  const TEMA = [
    ["malam", "Malam", "#070b14", "#38bdf8", "M20 14A8 8 0 1110 4a7 7 0 0010 10z"],
    ["terang", "Terang", "#ffffff", "#4a41cf", "M12 8a4 4 0 100 8 4 4 0 000-8zM12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"],
    ["autumn", "Autumn", "#f7efe4", "#b8420f", "M5 19C4 10 10 4 20 4c0 10-6 16-15 15zM3 21l11-11"],
    ["winter", "Winter", "#b9d1e8", "#1d46c4", "M12 12L12.0 2.0M9.8 4.2L12.0 6.2L14.2 4.2M12 12L3.3 7.0M4.1 10.0L7.0 9.1L6.4 6.2M12 12L3.3 17.0M6.4 17.8L7.0 14.9L4.1 14.0M12 12L12.0 22.0M14.2 19.8L12.0 17.8L9.8 19.8M12 12L20.7 17.0M19.9 14.0L17.0 14.9L17.6 17.8M12 12L20.7 7.0M17.6 6.2L17.0 9.1L19.9 10.0"],
    ["daylight", "Daylight", "#fdf6e3", "#fccb3d", "M7 17a5 5 0 0110 0M3 17h18M6 21h12M12 9V3M9 6l3-3 3 3M4.5 10.5L6 12M19.5 10.5L18 12"],
  ];
  const kini = () => document.documentElement.dataset.tema || "malam";

  // ikon tombol tema mengikuti tema yang dipakai
  const gambarIkon = (path) => (window.ikonSvg ? window.ikonSvg(path) : "");
  window.ikonTema = () => gambarIkon((TEMA.find((t) => t[0] === kini()) || TEMA[0])[4]);

  function pakai(id) {
    const tema = TEMA.find((t) => t[0] === id) || TEMA[0];
    if (tema[0] === "malam") delete document.documentElement.dataset.tema;
    else document.documentElement.dataset.tema = tema[0];
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = tema[0] === "malam" ? "#0f172a" : tema[2];
    document.querySelectorAll('button[aria-label="Ganti tema"]').forEach((b) => { b.innerHTML = window.ikonTema(); });
  }

  let tersimpan = "malam";
  try { tersimpan = localStorage.getItem(KUNCI) || "malam"; } catch (err) { /* abaikan */ }
  pakai(tersimpan);
  // tiap tekan tombol langsung pindah ke tema berikutnya, tanpa popup
  document.addEventListener("click", (e) => {
    if (!e.target.closest('button[aria-label="Ganti tema"]')) return;
    const berikut = TEMA[(TEMA.findIndex((t) => t[0] === kini()) + 1) % TEMA.length][0];
    pakai(berikut);
    try { localStorage.setItem(KUNCI, berikut); } catch (err) { /* abaikan */ }
  });
})();
