# Absensi & Jam Kerja

Aplikasi untuk mencatat absensi, jam kerja, cuti, KPI kehadiran, Job 434, dan menghitung rekap gaji per periode. Jalan di browser hape dan bisa dipasang seperti aplikasi biasa (PWA). Bisa dipakai tanpa internet setelah dibuka sekali.

**Link aplikasi:** (tempel link GitHub Pages di sini, bentuknya `https://namakamu.github.io/nama-repo/`)

> Semua data disimpan **di hapemu sendiri**. Tidak ada server, tidak ada akun, dan tidak ada data yang dikirim ke mana pun.

---

## Isi aplikasi

| Tab | Fungsi |
|---|---|
| **Absensi** | Kalender bulanan, isi shift dan status per hari, jam pulang awal, izin keluar, catatan, cuti dan cuti besar |
| **KPI** | KPI kehadiran mingguan dan bulanan, bisa diunduh sebagai rekap HTML |
| **Job** | Catatan Job 434 per tanggal beserta pencarian |
| **Upah** | Rincian slip per periode (1-15 dan 16-31) dan pengaturan gaji |
| **Info** | Panduan, serta menu **Olah Data** (export, import, reset, backup) |

---

## Cara pasang di hape

1. Buka link aplikasi di **Chrome** atau **Brave** (Android).
2. Tekan menu titik tiga, lalu pilih **Tambahkan ke layar utama** atau **Instal aplikasi**.
3. Buka aplikasi dari ikon di layar utama.

Catatan: iPhone belum diuji. Di Safari, pasangnya lewat tombol **Bagikan → Tambah ke Layar Utama**.

## Cara mulai pakai

1. Buka tab **Upah**, lalu isi gaji pokok dan komponen lainnya. Semua angka awalnya 0.
2. Buka tab **Absensi**, pilih tanggal, lalu isi shift dan statusnya.
3. Lihat hasilnya di tab **Upah** (slip) dan tab **KPI**.

---

## Data dan backup (penting)

- Data tersimpan di penyimpanan browser (IndexedDB), dipecah per tahun, jadi tetap ringan untuk banyak tahun.
- **Jangan hapus "data situs" / "data browser" untuk aplikasi ini.** Kalau dihapus, datamu hilang.
- Buat **backup** secara rutin: **Info → Olah Data → Export data**. File yang dihasilkan bernama `absensi_tahun-bulan-tanggal.json` dan berisi semua tahun.
- Simpan salinan backup **di luar hape** (Google Drive atau email). Tombol **Kirim backup ke Drive / Email…** akan mengirim berkas `.txt` yang isinya sama persis dengan backup `.json`.
- Aplikasi mengingatkan backup kalau sudah **14 hari** belum backup.
- **Ganti hape atau data hilang:** pasang aplikasi lagi, lalu **Olah Data → Import data** dan pilih file backup (`.json` atau `.txt`).
- Sebelum import menimpa data, aplikasi menyimpan salinan data yang lama. Kalau salah pilih file, tekan **Kembalikan data sebelum import**.
- Tombol **Reset data** menghapus semua data di hape ini, termasuk salinan pengaman tadi. Lakukan backup dulu.

## Update aplikasi

Kalau muncul tulisan **"Versi baru tersedia"**, tekan **Muat ulang**. Update tidak menyentuh datamu.

## Kalau ada masalah

- **Muncul kotak merah di layar:** tekan **Salin**, lalu kirim isinya ke pembuat aplikasi beserta merek dan tipe hapemu.
- **Tampilan tidak berubah setelah update:** tutup aplikasi sepenuhnya (geser dari daftar aplikasi), lalu buka lagi.
- **Data hilang:** import file backup terakhir.

---

## Untuk pemelihara

### Susunan file

Semua file ada di satu folder (tanpa subfolder) supaya mudah diunggah dari hape.

| File | Isi |
|---|---|
| `index.html` | Kerangka halaman |
| `style.css` | Seluruh tampilan |
| `galat.js` | Kotak galat merah di layar |
| `aturan.js` | Hari libur, tarif dan gaji, shift, status, minggu ISO, hitung jam |
| `data.js` | Penyimpanan (IndexedDB per tahun), pindah data lama, mode darurat, laci Olah Data |
| `backup.js` | Backup bertanggal, import, pengaman import, pengingat backup, tombol kirim |
| `cuti.js` | Cuti dan cuti besar |
| `kalender.js` | Kalender dan editor harian |
| `slip.js` | Slip dan pengaturan gaji |
| `job.js` | Job 434 dan hitung KPI kehadiran |
| `kpi.js` | Tampilan KPI dan rekap HTML untuk diunduh |
| `app.js` | Pengontrol: navigasi, panduan, urutan start |
| `sw.js` | Service worker (offline dan pemberitahuan versi baru) |
| `manifest.json` | Nama dan ikon aplikasi |
| `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `apple-touch-icon.png` | Ikon |

### Cara update

1. Di GitHub: **Add file → Upload files**, unggah file yang berubah (nama sama otomatis menimpa), lalu **Commit changes**.
2. **Selalu naikkan nomor versi** di `sw.js`, pada baris `const VERSI = "pwa-15";` (jadi `pwa-16`, `pwa-17`, dan seterusnya). Tanpa ini, hape pengguna tidak tahu ada versi baru.
3. Kalau menambah file baru, tambahkan juga namanya ke daftar `FILE_APP` di `sw.js` dan ke `index.html`.

### Hari libur nasional

Daftar hari libur ada di `aturan.js` (`HOLIDAYS_ID`) dan saat ini hanya mencakup **2026 dan 2027**. Tambahkan tahun berikutnya sebelum tahun itu tiba.

### Aturan perubahan data

Data punya nomor versi (`VERSI_DATA` di `data.js`). Menambah isian baru boleh. **Jangan mengubah atau menghapus isian lama**. Kalau bentuk data harus berubah, tambahkan "penerjemah" di `TERJEMAH_DATA` supaya data dan backup lama tetap terbaca.

### Dasar

Dibuat dari satu file HTML (versi 4.4.6) yang dipecah menjadi beberapa file. Rumus dan logika perhitungannya dipindahkan apa adanya.
