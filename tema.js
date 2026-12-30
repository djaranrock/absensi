/* Pilihan tema. Disimpan di hape, tidak ikut data absensi. */
(() => {
  const KUNCI = "absensi_tema";
  const TEMA = [
    ["malam", "Malam", "#070b14", "#38bdf8"],
    ["terang", "Terang", "#ffffff", "#4a41cf"],
    ["autumn", "Autumn", "#f7efe4", "#b8420f"],
    ["winter", "Winter", "#b9d1e8", "#1d46c4"],
    ["daylight", "Daylight", "#fdf6e3", "#fccb3d"],
  ];
  const kini = () => document.documentElement.dataset.tema || "malam";

  function pakai(id) {
    const tema = TEMA.find((t) => t[0] === id) || TEMA[0];
    if (tema[0] === "malam") delete document.documentElement.dataset.tema;
    else document.documentElement.dataset.tema = tema[0];
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = tema[0] === "malam" ? "#0f172a" : tema[2];
  }

  function buka() {
    const latar = document.createElement("div");
    latar.id = "temaPilih";
    latar.innerHTML = `<div role="dialog" aria-label="Pilih tema"><b>Pilih tema</b>${TEMA.map(([id, nama, a, b]) =>
      `<button type="button" data-id="${id}" aria-pressed="${id === kini()}"><i style="background:linear-gradient(135deg,${a} 50%,${b} 50%)"></i>${nama}</button>`).join("")}</div>`;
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
