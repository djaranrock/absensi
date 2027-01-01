# Absensi & Jam Kerja

Aplikasi untuk mencatat absensi, jam kerja, cuti, KPI kehadiran, Job 434, dan menghitung rekap gaji per periode. Jalan di browser hape dan bisa dipasang seperti aplikasi biasa (PWA). Bisa dipakai tanpa internet setelah dibuka sekali.

**Link aplikasi:**
https://djaranrock.github.io/absensi/

> Semua data disimpan **di hapemu sendiri**. Tidak ada server, tidak ada akun, dan tidak ada data yang dikirim ke mana pun.

---

## Apakah aplikasi ini aman?

Wajar kalau kamu ragu memasang aplikasi dari link yang belum kamu kenal. Di bawah ini penjelasan jujurnya, dan **cara membuktikannya sendiri**, jadi kamu tidak perlu percaya begitu saja.

### Yang TIDAK dilakukan aplikasi ini

| | Penjelasan |
|---|---|
| **Tidak mengirim datamu ke mana pun** | Kode aplikasi tidak punya perintah untuk mengirim data ke internet. Datamu (absensi, gaji, cuti, job) hanya ada di hapemu. Pembuat aplikasi **tidak bisa melihat** datamu karena datanya memang tidak pernah sampai ke pembuat. |
| **Bukan phishing** | Phishing adalah situs palsu yang meniru situs lain untuk mencuri password atau data. Aplikasi ini tidak meniru situs atau aplikasi apa pun, tidak punya halaman login, dan **tidak pernah meminta password akun, OTP, nomor rekening, KTP, email, atau nomor telepon**. Satu-satunya kolom sandi adalah **PIN 4 angka buatanmu sendiri** (opsional) untuk menutup angka gaji. |
| **Tanpa akun dan tanpa server** | Tidak perlu daftar atau masuk. Tidak ada server milik pembuat yang menyimpan data pengguna. |
| **Tanpa iklan dan pelacak** | Tidak ada iklan, tidak ada analitik, dan tidak memuat skrip, gambar, atau huruf dari situs lain. Semua kode ada di repo ini dan bisa dibaca siapa saja. |
| **Tidak meminta izin hape** | Lokasi, kamera, mikrofon, kontak, dan notifikasi tidak dipakai. Satu-satunya permintaan ke browser adalah **perlindungan penyimpanan**, supaya datamu tidak dihapus otomatis saat memori hape penuh. |
| **Gratis dan mudah dilepas** | Tidak ada pembayaran. Dipasang lewat browser, bukan file APK. Cukup hapus ikonnya kalau tidak mau memakainya lagi. |

### Yang perlu kamu tahu juga (jujur apa adanya)

- Saat kamu membuka link atau saat ada update, browser mengunduh file aplikasi dari **GitHub** (tempat aplikasi ini dihosting). Seperti situs mana pun, GitHub bisa mencatat alamat IP dan waktu pengunduhan. Aplikasi ini tidak menambah pelacakan apa pun. Setelah terpasang, aplikasi bisa dipakai tanpa internet.
- Data di hapemu **tidak dienkripsi oleh aplikasi**. Pakai kunci layar hape, supaya orang lain tidak bisa membuka aplikasinya.
- **PIN bukan pengaman data.** Fungsinya cuma menutup angka gaji di layar. PIN disimpan di hape, tidak dikirim, dan tidak ikut di file backup. Jangan pakai PIN ATM.
- File backup berisi **semua** datamu. Simpan di Drive atau email milikmu sendiri, jangan dikirim ke orang lain.
- Hasil hitungan di aplikasi adalah alat bantu pribadi, **bukan slip gaji resmi**. Cocokkan dengan slip dari perusahaan.
- Penjelasan di atas berlaku untuk versi sekarang. Kalau suatu hari aplikasi ditambah fitur yang memakai internet, bagian ini akan diperbarui.

### Cara membuktikan sendiri (tanpa perlu jadi programmer)

1. **Coba mode pesawat.** Nyalakan mode pesawat lalu buka aplikasi dari ikon di layar utama. Kalau tetap jalan, berarti aplikasinya tidak butuh internet untuk bekerja.
2. **Cek izin.** Tekan lama ikon aplikasi, pilih **Info aplikasi → Izin**. Seharusnya tidak ada izin yang diberikan.
3. **Baca sendiri kodenya.** Repo ini publik. Semua file dan riwayat perubahannya (**Commits**) bisa dibuka siapa saja.
4. **Minta AI memeriksanya.** Caranya ada di bawah.

<details>
<summary><b>Cara cek semua file pakai AI (ChatGPT, Gemini, Claude, atau AI apa saja)</b></summary>

#### Langkah 1: Berikan kodenya ke AI

File yang perlu dicek: `index.html`, `sw.js`, `manifest.json`, `galat.js`, `data.js`, `backup.js`, `aturan.js`, `cuti.js`, `kalender.js`, `slip.js`, `job.js`, `kpi.js`, `app.js`, `baru.js`, `revisi.js`, `tema.js`.
(`warna.css`, `tema.css`, `style.css` dan `baru.css` hanya tampilan, dan file `.png` hanya gambar ikon.)

**Cara A: kalau AI-mu bisa membuka link.** Berikan link mentah (raw) tiap file. Bentuknya:

```
https://raw.githubusercontent.com/djaranrock/absensi/main/sw.js
```

Sesuai alamat repo ini, dan ganti `sw.js` dengan nama file lain untuk file berikutnya. Kalau AI bilang tidak bisa membuka link, pakai Cara B.

**Cara B: unggah atau salin file.** Di halaman repo tekan **Code → Download ZIP**, lalu unggah file-file di atas ke AI (kebanyakan AI bisa menerima file). Atau buka tiap file di GitHub, tekan **Raw**, pilih semua, salin, lalu tempel ke AI. Kalau AI membatasi panjang, cek per kelompok, dan mulai dari yang paling penting: `sw.js`, `index.html`, `data.js`, `backup.js`.

#### Langkah 2: Tempel perintah ini

```
Saya bukan programmer. Tolong periksa kode aplikasi web ini (file terlampir
atau link di atas). Jawab dalam bahasa Indonesia yang sederhana.

Periksa dan jawab satu per satu, sebutkan nama file dan nomor baris sebagai bukti:
1. Apakah ada kode yang mengirim data ke internet atau server lain
   (fetch, XMLHttpRequest, WebSocket, sendBeacon, form yang dikirim, gambar atau
   skrip dari alamat luar)? Kalau ada, apa tujuannya dan data apa yang dikirim?
2. Apakah ada kode yang meminta izin perangkat (lokasi, kamera, mikrofon,
   kontak, notifikasi)?
3. Apakah ada kolom password, login, nomor rekening, KTP, OTP, atau pembayaran?
4. Apakah ada kode yang disembunyikan atau dikaburkan, memakai eval, atau memuat
   kode lain dari luar?
5. Data apa saja yang disimpan, dan disimpan di mana?
6. Apakah ada hal mencurigakan lain, atau fungsi yang tidak sesuai dengan tujuan
   aplikasi absensi dan jam kerja?

Jangan menebak. Kalau kamu tidak yakin atau tidak bisa membaca bagian tertentu,
katakan dengan jelas. Tutup dengan kesimpulan: aman atau tidak, beserta alasannya.
```

#### Langkah 3: Cocokkan jawaban AI dengan yang seharusnya

- Tidak ada pengiriman data ke luar. Satu-satunya aktivitas jaringan ada di `sw.js`, yaitu mengambil file aplikasi dari situs ini sendiri supaya bisa dipakai offline.
- Tidak ada permintaan izin perangkat dan tidak ada login. Kolom PIN lokal di `baru.js` berupa kolom angka yang disamarkan; tipe `password` cuma jadi cadangan di browser lama.
- Data hanya disimpan di hape (IndexedDB, dan `localStorage` untuk data versi lama dan mode darurat).

Catatan: AI bisa keliru. Karena itu minta bukti nama file dan nomor baris, dan kalau mau lebih yakin, tanya **dua AI yang berbeda**.

#### Cara cek manual tanpa AI

Buka satu file di GitHub, lalu pakai **Cari di halaman** dari menu browser (titik tiga). Cari kata-kata ini:

| Kata yang dicari | Hasil yang seharusnya |
|---|---|
| `http` | Tidak ada sama sekali di semua file kode, artinya tidak ada alamat internet yang ditulis di kode |
| `fetch` | Hanya ada di `sw.js`, untuk mengambil file aplikasi dari situs sendiri |
| `XMLHttpRequest`, `WebSocket`, `sendBeacon` | Tidak ada |
| `eval(` | Tidak ada |
| `password` | Hanya di `baru.js`, cadangan kolom PIN untuk browser lama |
| `cookie`, `geolocation` | Tidak ada |
| `indexedDB` | Hanya di `data.js`, tempat data disimpan di hape |

Hasil di atas berlaku untuk versi sekarang (`pwa-67`). Kalau aplikasi diperbarui, angkanya bisa berubah.

</details>

---

## Tentang pembuat dan kontak

- **Dibuat oleh:** djaranrock
- **Kontak:** WA @djaranrock
- **Tujuan aplikasi:**  Mencatat absensi dan rapot kerja

Kalau ada yang bertanya, silakan hubungi lewat kontak di atas.

---

## Isi aplikasi

| Tab | Fungsi |
|---|---|
| **Absensi** | Kalender mingguan dan bulanan, isi jam kerja, atur shift, edit tanggal, cuti, 4 kotak info |
| **KPI** | Rekap absensi dan job per minggu atau bulan, bisa diunduh |
| **Job** | Catatan WO per tanggal (maksimal 20 per hari) dan pencarian |
| **Upah** | Rincian per periode (1-15 dan 16-31), atur nominal, bisa ditutup PIN |
| **Info** | Panduan, Set PIN, dan menu **Olah Data** (export, import, reset, backup) |

Lonceng di atas mengingatkan isian yang kosong, jadwal backup, versi baru, dan (mulai 15 September) libur nasional tahun depan yang belum diisi.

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
- Aplikasi mengingatkan backup tiap **tanggal 15 dan akhir bulan**.
- **Ganti hape atau data hilang:** pasang aplikasi lagi, lalu **Olah Data → Import data** dan pilih file backup (`.json` atau `.txt`).
- Sebelum import menimpa data, aplikasi menyimpan salinan data yang lama. Kalau salah pilih file, tekan **Kembalikan data sebelum import**.
- Tombol **Reset data** menghapus semua data di hape ini, termasuk salinan pengaman tadi. Lakukan backup dulu.

## Update aplikasi

Kalau ada versi baru, muncul pemberitahuan (juga di lonceng). Tekan **Update sekarang** atau **Muat ulang**. Update tidak menyentuh datamu.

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
| `warna.css` | Semua warna. Warna pokok tema: `--pokok` |
| `tema.css`, `tema.js` | Pilihan tema (Malam, Terang, Autumn, Winter, Daylight) |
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
| `revisi.js` | Tambahan tampilan dan pop-up |
| `baru.js`, `baru.css` | Tampilan baru, kotak info, lonceng, PIN |
| `sw.js` | Service worker (offline dan pemberitahuan versi baru) |
| `manifest.json` | Nama dan ikon aplikasi |
| `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `apple-touch-icon.png` | Ikon |

### Cara update

1. Di GitHub: **Add file → Upload files**, unggah file yang berubah (nama sama otomatis menimpa), lalu **Commit changes**.
2. **Selalu naikkan nomor versi** di `sw.js`, pada baris `const VERSI = "pwa-67";` (jadi `pwa-68`, `pwa-69`, dan seterusnya). Tanpa ini, hape pengguna tidak tahu ada versi baru.
3. Kalau menambah file baru, tambahkan juga namanya ke daftar `FILE_APP` di `sw.js` dan ke `index.html`.
4. Kalau suatu hari menambah fitur yang memakai internet atau meminta izin hape, **perbarui bagian "Apakah aplikasi ini aman?"** di README ini, supaya penjelasannya tetap jujur. Angka di tabel "Cara cek manual" juga ikut dicek ulang.

### Hari libur nasional

Daftar hari libur ada di `aturan.js` (`HOLIDAYS_ID`) dan mencakup **2024 sampai 2027** (libur nasional sesuai SKB 3 Menteri, tanpa cuti bersama). SKB tahun depan biasanya terbit September atau Oktober. Pilihan tahun di aplikasi sampai tahun berjalan +5.

### Aturan perubahan data

Data punya nomor versi (`VERSI_DATA` di `data.js`). Menambah isian baru boleh. **Jangan mengubah atau menghapus isian lama**. Kalau bentuk data harus berubah, tambahkan "penerjemah" di `TERJEMAH_DATA` supaya data dan backup lama tetap terbaca.

### Dasar

Dibuat dari satu file HTML (versi 4.4.6) yang dipecah menjadi beberapa file. Rumus dan logika perhitungannya dipindahkan apa adanya.
