# 🔐 Brankas — Secure Notes & Password Manager (PWA)

PWA *zero-knowledge* bergaya Microsoft To Do. Offline-first (IndexedDB), terenkripsi AES-256-GCM di perangkat, backup terenkripsi ke Google Sheets. Berjalan di iOS (Add to Home Screen), Android, dan Desktop.

---

## 1. Struktur Proyek

```
brankas/
├── apps-script/
│   └── Code.gs                  # Google Apps Script (backup endpoint, doPost)
├── public/
│   ├── favicon.svg              # ikon sumber
│   └── icons/                   # icon-192, icon-512, maskable-512, apple-touch-icon
├── scripts/generate-icons.mjs   # (opsional) render ulang ikon PNG dari SVG
├── src/
│   ├── services/
│   │   ├── EncryptionService.js # PBKDF2 + AES-256-GCM (Web Crypto native)
│   │   ├── DatabaseService.js   # CRUD IndexedDB (hanya ciphertext)
│   │   └── SyncService.js       # backup/restore ke Apps Script
│   ├── context/
│   │   ├── VaultContext.jsx     # kunci di RAM, auto-lock, semua operasi vault
│   │   └── ToastContext.jsx     # snackbar
│   ├── hooks/useClipboard.js    # salin + auto-clear clipboard 30 detik
│   ├── components/
│   │   ├── LockScreen.jsx       # buat vault / unlock / restore perangkat baru
│   │   ├── HomePage.jsx         # header gradien "My Day" + tombol Sync
│   │   ├── EntryItem.jsx        # baris entri: blur •••, intip 👁, salin 📋, ⭐
│   │   ├── EntryPanel.jsx       # form tambah/edit (side panel / bottom sheet)
│   │   ├── ListPage.jsx         # halaman Notes / Passwords
│   │   ├── SearchPage.jsx       # pencarian
│   │   ├── SettingsPage.jsx     # Sync config, restore, ganti master password, auto-lock
│   │   ├── Navigation.jsx       # Sidebar (desktop) + Bottom bar (mobile)
│   │   ├── Layout.jsx, ui.jsx, Icons.jsx
│   ├── theme.js                 # warna per bagian + sapaan dinamis
│   ├── App.jsx, main.jsx, index.css
├── index.html                   # meta iOS PWA
├── vite.config.js               # vite-plugin-pwa (manifest + service worker)
├── tailwind.config.js, postcss.config.js
├── vercel.json                  # header keamanan (CSP ketat, HSTS, dll.)
└── package.json
```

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
