/* Pilihan tema. Disimpan di hape, tidak ikut data absensi. */
(() => {
  const KUNCI = "absensi_tema";
  const TEMA = [
    ["malam", "Malam", "#070b14", "#38bdf8", "M20 14A8 8 0 1110 4a7 7 0 0010 10z"],
    ["terang", "Terang", "#ffffff", "#4a41cf", "M12 8a4 4 0 100 8 4 4 0 000-8zM12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"],
    ["autumn", "Autumn", "#f7efe4", "#b8420f", "M5 19C4 10 10 4 20 4c0 10-6 16-15 15zM3 21l11-11"],
    ["winter", "Winter", "#b9d1e8", "#1d46c4", "M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M9 3.5l3 2.5 3-2.5M9 20.5l3-2.5 3 2.5"],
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

  function buka() {
    const latar = document.createElement("div");
    latar.id = "temaPilih";
    latar.innerHTML = `<div role="dialog" aria-label="Pilih tema"><b>Pilih tema</b>${TEMA.map(([id, nama, a, b, path]) =>
      `<button type="button" data-id="${id}" aria-pressed="${id === kini()}"><i style="background:linear-gradient(135deg,${a} 50%,${b} 50%)"></i>${gambarIkon(path)}${nama}</button>`).join("")}</div>`;
    latar.addEventListener("click", (e) => {
      const tombol = e.target.closest("button");
      if (tombol) {
        pakai(tombol.dataset.id);
        try { localStorage.setItem(KUNCI, tombol.dataset.id); } catch (err) { /* abaikan */ }
      }
      if (tombol || e.target === latar) latar.remove();
    });
    document.body.appendChild(latar);
  }

  let tersimpan = "malam";
  try { tersimpan = localStorage.getItem(KUNCI) || "malam"; } catch (err) { /* abaikan */ }
  pakai(tersimpan);
  document.addEventListener("click", (e) => {
    if (e.target.closest('button[aria-label="Ganti tema"]')) buka();
  });
})();
