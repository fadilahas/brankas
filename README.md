# 🔐 Brankas — Secure Notes & Password Manager (PWA)

PWA *zero-knowledge* bergaya Microsoft To Do. Offline-first (IndexedDB), terenkripsi AES-256-GCM di perangkat, backup terenkripsi ke Google Sheets. Berjalan di iOS (Add to Home Screen), Android, dan Desktop.

---

## 1. Struktur Proyek (v3.0)

```
brankas/
├── apps-script/Code.gs            # backup endpoint Google Apps Script (tidak berubah)
├── public/
│   ├── ocr/                       # OCR self-host: worker, WASM core, data bahasa eng+ind (~12 MB, di-cache saat scan pertama)
│   └── favicon.svg, icons/, boot.js
├── src/
│   ├── fonts/                     # Plus Jakarta Sans + JetBrains Mono (self-host, tanpa CDN)
│   ├── services/
│   │   ├── EncryptionService.js   # PBKDF2 600k + AES-256-GCM
│   │   ├── DatabaseService.js     # IndexedDB (hanya ciphertext), v4 menghapus store wallpaper lama
│   │   ├── SyncService.js         # backup/restore ke Apps Script
│   │   ├── HealthService.js       # skor Security health (di perangkat)
│   │   ├── OcrService.js, ParseService.js   # Scan screenshot -> entri
│   │   ├── BiometricService.js    # buka kunci sidik jari (WebAuthn PRF)
│   │   └── ShareService.js        # Share to Brankas (Web Share Target)
│   ├── context/                   # Vault (kunci di RAM, auto-lock, auto backup), Prefs, Toast, UI
│   ├── components/                # Splash, LockScreen, Pages (Home/Notes/Passwords/Lists/Search/Health), ScanPage, EntrySheet, SettingsSheet, ...
│   ├── sw.js                      # service worker: offline + cache OCR + penerima Share Target
│   ├── ui.css, theme.js, App.jsx, main.jsx
├── vite.config.js                 # vite-plugin-pwa (injectManifest) + manifest + share_target
└── vercel.json                    # header keamanan (CSP ketat, HSTS, ...)
```

### Yang baru di v3.0
- Desain baru: indigo + aksen per bagian, kartu kaca hitam di dark mode, font halus self-host, dial vault.
- Navigasi: **Home | Notes | + | Passwords | Lists**. Tombol **+** membuka *Add entry*, *Scan screenshot*, *Search*.
- **Security health**: skor 0-100 (lemah, duplikat, lama), dihitung di perangkat.
- **Auto backup** (Settings): 30 detik setelah perubahan terakhir, hanya saat online dan terbuka, minimal jeda 2 menit, juga saat dikunci. Gagal tidak mengganggu.
- **Sidik jari**: butuh browser/perangkat dengan WebAuthn PRF (Chrome Android). Password master tetap diminta setiap 7 hari.
- **Share to Brankas**: hanya PWA terpasang di Android. Teks dititipkan sebentar di Cache lalu dihapus saat aplikasi terbuka; muncul setelah unlock.
- **Scan screenshot**: OCR di perangkat (Tesseract.js). Screenshot tidak disimpan kecuali "Attach screenshot" dinyalakan (terenkripsi).
- Dihapus: wallpaper Home. Getar hanya saat tombol + ditekan (Android).

---

## 2. Deploy ke Vercel (± 3 menit)

**Opsi A — lewat GitHub (disarankan)**
1. Buat repo baru di GitHub, lalu upload seluruh isi folder `brankas/` (tanpa `node_modules` / `dist`).
2. Buka <https://vercel.com/new> → **Import** repo tersebut.
3. Vercel otomatis mendeteksi **Vite**. Tidak perlu mengubah apa pun → klik **Deploy**.
4. Selesai. Buka URL `https://<nama>.vercel.app`.

**Opsi B — lewat CLI**
```bash
cd brankas
npm install
npx vercel --prod
```

**Coba di lokal:** `npm install && npm run dev` (atau `npm run build && npm run preview`).

> PWA wajib HTTPS — Vercel sudah otomatis HTTPS.

### Pasang di HP
- **iPhone/iPad (Safari):** buka URL → tombol **Share** → **Add to Home Screen**.
- **Android (Chrome):** menu ⋮ → **Install app** (atau tombol *Install app* di Settings).
- **Desktop (Chrome/Edge):** ikon install di address bar.

---

## 3. Setup Google Sheets + Apps Script (± 5 menit, tanpa edit kode)

1. Buka <https://sheets.new> → beri nama, misalnya **Brankas Backup**.
2. Menu **Extensions → Apps Script**.
3. Hapus isi `Code.gs` bawaan, lalu **paste seluruh isi** `apps-script/Code.gs` → klik 💾 **Save**.
   *(Tidak perlu mengisi `SPREADSHEET_ID` karena script terikat ke sheet ini.)*
4. (Disarankan) Pilih fungsi **`setup`** di dropdown → **Run** → **Review permissions** → pilih akun Google →
   *Advanced → Go to (unsafe)* → **Allow**. Sheet "Brankas Backups" akan dibuat otomatis.
5. Klik **Deploy → New deployment** → ikon ⚙️ → pilih **Web app**:
   - **Description:** Brankas backup
   - **Execute as:** **Me**
   - **Who has access:** **Anyone**
   → **Deploy** → salin **Web app URL** (berakhiran `/exec`).
6. Di aplikasi Brankas → **Settings → Google Sheets backup**:
   - Paste URL ke **Apps Script Web App URL**
   - Klik 🎲 untuk **generate Sync token** → klik 📋 dan **simpan token ini di tempat aman** (dibutuhkan saat restore di perangkat baru)
   - **Save** → **Test connection** → akan muncul "Connected ✓"
7. Selesai. Tekan ikon **⟳ Sync** di kanan atas Beranda kapan saja → "Backup to Google Sheet successful!"

**Kenapa "Anyone" aman?** Script hanya menerima blob yang sudah terenkripsi AES-256 di perangkat Anda. Tanpa master password, isinya tidak bisa dibaca siapa pun (termasuk Google). Sync token mencegah orang asing menulis atau membaca baris di sheet Anda. Request pertama yang valid akan "mengklaim" script dengan hash SHA-256 dari token tersebut.

**Lupa token?** Di editor Apps Script, jalankan fungsi `resetToken` → buat token baru di app → *Test connection*.

**Update script nanti:** *Deploy → Manage deployments → ✏️ Edit → Version: New version → Deploy* (URL tidak berubah).

---

## 4. Restore

- **Perangkat yang sama:** Settings → **Restore latest backup** → masukkan master password yang aktif *saat backup tersebut dibuat*.
- **Perangkat baru:** buka app → **Restore from Google Sheet backup** → isi URL + token + master password.
- Restore **mengganti seluruh data lokal** dengan backup terbaru (baris paling bawah di sheet). Sheet menyimpan riwayat 100 backup terakhir.

---

## 5. Arsitektur Keamanan

| Lapisan | Implementasi |
|---|---|
| Derivasi kunci | PBKDF2-HMAC-SHA256, **600.000 iterasi**, salt acak 16 byte |
| Enkripsi | **AES-256-GCM** (authenticated), IV acak 12 byte per operasi |
| Pengikatan konteks | AAD = ID entri, sehingga ciphertext tidak bisa ditukar antar-entri |
| Penyimpanan kunci | `CryptoKey` **non-extractable**, **hanya di RAM**, hilang saat lock/tutup |
| IndexedDB | Hanya ciphertext: judul, tipe, username, isi, dan pengaturan semuanya terenkripsi |
| Password entri | Dienkripsi terpisah; didekripsi hanya saat 👁 intip (auto-hide 10 detik), 📋 salin, atau edit |
| Verifikasi password | "Verifier" terenkripsi; password **tidak pernah disimpan** dalam bentuk apa pun |
| Brute force | PBKDF2 600k + jeda progresif setelah 3x salah |
| Auto-lock | Default 5 menit tanpa aktivitas / saat app lama di background (1–60 menit di Settings) |
| Clipboard | Otomatis dikosongkan setelah 30 detik |
| Backup | Semua record dibungkus dan **dienkripsi ulang** jadi satu blob `BRK1.…`, sehingga jumlah dan ukuran entri pun tersembunyi |
| Web | CSP ketat (`script-src 'self'`, `connect-src` hanya ke Google Apps Script), HSTS, `frame-ancestors 'none'`, no-referrer |
| Dependensi runtime | Hanya `react`, `react-dom`, `idb`; tidak ada library crypto pihak ketiga |

> ⚠️ **Zero-knowledge berarti:** jika master password hilang, data **tidak bisa dipulihkan** oleh siapa pun. Simpan master password dan sync token di tempat aman.

> ℹ️ Mengganti master password akan mengenkripsi ulang data lokal. Backup lama tetap membutuhkan password lama, jadi lakukan *Sync* setelah mengganti password.

---

## 6. Catatan Teknis
- Build: `npm run build` menghasilkan file yang sudah di-minify di `dist/` (JS ±88 KB gzip).
- Mode gelap mengikuti pengaturan sistem (iOS/Android/Windows/macOS).
- Batas sel Google Sheets adalah 50.000 karakter. Backup besar otomatis dipecah ke kolom C, D, dst., lalu digabung kembali saat restore.
- `npm audit` bisa menampilkan peringatan *moderate* pada `workbox-build`. Itu tool build-time saja dan tidak ikut terbawa ke aplikasi.


---

## Revisi 2.0 — ringkasan perubahan

- **Settings** dibuka dengan mengklik logo + "Brankas" (sidebar di desktop/tablet, header di phone). Isinya ringkas: Brankas Owner, Theme (Lt/Dk/Au), Text size (S/M/L/XL), Unlock Sound, lalu Security, Google Sheets backup, Install app, Danger zone.
- **Tanpa wallpaper**: kanvas putih/hitam mengikuti Theme. *Transparency* mengatur kekuatan warna (tint) blok entri; default 90% (= tint 10%).
- **Lists**: grup buatan sendiri (nama + warna). List disimpan di dalam data terenkripsi, sehingga ikut ter-backup. Entri berwarna sesuai list-nya.
- **Favourites** punya halaman sendiri; gradien: Favourites merah→kuning, Notes kuning→hijau, Passwords hijau→biru.
- **AIO Search** selalu mencari semua data (judul, username, isi catatan, nama list; tidak pernah nilai password).
- **Unlock Sound**: bunyi "klink" singkat setelah berhasil membuka brankas (bisa dimatikan).
- **Splash** 2 detik, lalu layar kunci "Welcome back, <nama>" tanpa scroll.
- **Font**: UI sans-serif tebal; isi entri/password/daftar memakai SF Mono (perangkat non-Apple memakai monospace sistem; SF Mono tidak boleh dibundel karena lisensi Apple).
- Tidak ada cuaca/lokasi/API pihak ketiga. CSP tidak berubah. `Code.gs` tidak berubah (tidak perlu deploy ulang).

**Catatan privasi:** nama tampilan, tema, ukuran teks, transparansi, dan saklar suara disimpan *tidak terenkripsi* di localStorage (`brankas:prefs`) supaya layar kunci bisa menyapa nama Anda. Isi vault tetap hanya berupa ciphertext.

## Revisi 2.1 — ringkasan tambahan

- **Panel entri** (klik kartu): judul + ⭐, username/password, **Add task** (sub-item; tiap sub-item punya 👁 sembunyikan/tampilkan, salin, ⭐), **Add Due Date** (kalender → Set), **Add File**, **Add Note**, Created + hapus.
- **Sub-item yang disembunyikan** hanya disembunyikan di tampilan (••••); teksnya tetap terenkripsi seperti isi entri lainnya dan tidak ikut pencarian AIO.
- **Lampiran file**: maks. 5 MB per file dan 10 MB total. Setiap file di-**ZIP (gzip)** lalu dienkripsi AES-256-GCM sebelum disimpan di IndexedDB. File **ikut backup Google Sheets**: seluruh isi backup (entri + lampiran) di-zip lalu dienkripsi (format `BRK1` v2; backup v1 lama tetap bisa direstore).
- **Code.gs**: `MAX_BACKUPS` diturunkan 100 → 30 karena backup bisa berisi lampiran. Ini opsional; kalau Anda ingin memakainya, tempel ulang `Code.gs` dan Deploy → Manage deployments → New version (token & URL tidak berubah).
- **Warna soft solid** (tanpa gradasi) untuk Home/Favourites/Notes/Passwords/Lists dan 8 pilihan warna list yang soft (list lama otomatis dipetakan).
- Brand: "made by fadilahas" di bawah Brankas. Status bar iOS ikut warna panel (`black-translucent`).

## Revisi 2.2 — Home wallpaper, layar kunci polos

- **Home wallpaper** (opsional, foto pribadi): Settings → Home wallpaper → Choose/Change/Remove. Gambar dikecilkan otomatis (maks. 1600 px, JPEG < 400 KB; metadata EXIF seperti lokasi ikut terhapus) dan disimpan **hanya di IndexedDB perangkat ini** — tidak dienkripsi, tidak ikut backup, tidak diunggah. Hanya tampil di Home (setelah unlock); halaman lain tetap warna polos. CSP tidak berubah (gambar dimuat sebagai `data:`).
- **AIO Search besar di Home** (hasil tampil langsung di bawahnya); ikon search di header Home dihapus.
- **Splash (2 detik) dan layar kunci memakai desain gradasi biru-ungu** — desain ini ditetapkan tetap (jangan diubah). Wallpaper tidak pernah tampil di sana.

## Revisi 3.0 — perubahan CSP dan data
- CSP: `script-src` ditambah `'wasm-unsafe-eval'` (hanya agar OCR WebAssembly bisa jalan) dan `img-src` ditambah `blob:` (pratinjau gambar yang dipilih). Tidak ada host luar baru. Kamera tetap diblokir (Scan memakai pemilih galeri).
- Pembaruan dari 2.x aman: store wallpaper dihapus otomatis, semua entri dan backup lama tetap terbaca.

© Aplikasi Brankas by Fadhillah Andi Sudibyo™ 2026
