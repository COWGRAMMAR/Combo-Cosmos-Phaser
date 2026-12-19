# Build & Menjalankan Proyek

> Windows: gunakan PowerShell 5.1+ (7+ disarankan). CMD kurang nyaman untuk perintah build.

> [!IMPORTANT]
> Cek dulu yang tersedia dengan `node --version` dan `npm --version`. Jangan memasang alat atau dependency baru hanya untuk mengikuti panduan ini. Standar tim adalah npm.

---

## 1. First-Time Setup

> Langkah satu kali. Selesaikan sebelum build pertama.

### Alat yang Diperlukan

Proyek ini memakai Node.js 18+ dengan npm dan Git. Di Windows, [scoop](https://scoop.sh/) mempermudah pemasangan.

| Alat | Windows (scoop) | macOS (brew) | Linux (curl/apt) |
| --- | --- | --- | --- |
| **Node.js 18+ dengan npm** | `scoop install nodejs-lts` | `brew install node` | `apt install nodejs npm` |
| **Git** | `scoop install git` | `brew install git` | `apt install git` |

Catatan:

- `node --version` menunjukkan versi runtime. `npm --version` menunjukkan versi npm.
- `apt install nodejs` di Ubuntu/Debian bisa memberi versi lama. Kalau butuh Node 20+, pakai NodeSource atau `nvm`.
- Kolom Linux memakai nama paket Debian/Ubuntu. Untuk Fedora, Arch, dan openSUSE, cari paket setara di `dnf`, `pacman`, atau `zypper`.
- Proyek tidak punya dependency native khusus OS. Perintah npm sama di Windows, Linux, dan macOS.

### Pengaturan Pertama

1. Cek `node --version` dan `npm --version`. Pakai npm. Jangan pasang yang baru hanya untuk mengikuti panduan ini.
2. Clone repo:

   ```bash
   git clone https://github.com/COWGRAMMAR/Combo-Cosmos-Phaser.git
   cd Combo-Cosmos-Phaser
   ```

3. Install dependency dari lockfile:

   ```bash
   npm ci
   ```

Catatan lockfile:

- `package-lock.json` adalah sumber kebenaran versi dependency dan wajib di-commit.
- `npm install` memperbarui lockfile. `npm ci` memakai lockfile apa adanya dan dipakai di CI.
- `bun.lock` dan `pnpm-lock.yaml` sudah dihapus dari repo. Jangan menambah keduanya kembali.

---

## 2. Building & Running

### 2a. Dev Server

```bash
npm run dev
```

Dev server berjalan di `http://localhost:8080` (lihat `vite/config.dev.mjs`).

### 2b. Dev Server LAN

```bash
npm run dev:lan
```

Script ini menambahkan `--host --strictPort` supaya bisa diakses dari perangkat lain di jaringan yang sama.

### 2c. Build Produksi

```bash
npm run build
```

Hasil build ada di `dist/`. Upload seluruh isi `dist/` ke static hosting (GitHub Pages, Netlify, Vercel, Nginx). Konfigurasi build ada di `vite/config.prod.mjs` (minify terser, chunk `phaser` terpisah).

### 2d. Typecheck

```bash
npx tsc --noEmit
```

Tidak menghasilkan file. Hanya memeriksa tipe.

Di Windows/UNC, `npx tsc` bisa gagal karena `tsc.cmd`; pakai:

```bash
node "node_modules\typescript\bin\tsc" --noEmit
```

### 2e. Daftar Perintah

| Kebutuhan | Perintah |
| --- | --- |
| Install dari lockfile | `npm ci` |
| Perbarui lockfile | `npm install` |
| Dev | `npm run dev` |
| Dev LAN | `npm run dev:lan` |
| Build | `npm run build` |
| Typecheck | `npx tsc --noEmit` |
| Cek key bahasa | `node scripts\check-language-keys.mjs` (atau `npm run lang:check` bila bukan UNC) |

Semua script ada di `package.json`. Jalankan semuanya dengan npm supaya hasilnya sama di mesin semua anggota.

### 2f. Aplikasi Desktop (Windows)

Wrapper desktop memakai WPF dan WebView2. Game tetap dibangun dengan Vite, lalu wrapper menampilkan `dist/index.html` di dalam WebView2.

Cara paling singkat: jalankan `.\run-desktop.ps1` dari PowerShell. Script itu selalu membangun game, membangun wrapper, lalu menjalankan executable.

Prasyarat tambahan:

- Windows 10 atau lebih baru.
- .NET SDK 11. Cek dengan `dotnet --version`, hasilnya harus `11.x`. Jika belum, bisa install dengan `winget install Microsoft.DotNet.SDK.11 --accept-package-agreements --accept-source-agreements --source winget`
- Microsoft Edge WebView2 Runtime. Runtime ini sudah terpasang di Windows 11 dan Windows 10 terbaru. Apabila tidak ada terinstall (mungkin setelah debloat), bisa install dengan `winget install Microsoft.EdgeWebView2Runtime --accept-package-agreements --accept-source-agreements --source winget`

Build dan jalankan manual dari PowerShell:

```powershell
npm run build
dotnet build desktop/ComboCosmos.slnx
.\desktop\ComboCosmos\bin\Debug\net11.0-windows\ComboCosmos.exe
```

Script `run-desktop.ps1` selalu menjalankan `npm run build` dan `dotnet build`. Alasannya, `index.html` bisa tetap ada walaupun aset di `public/` berubah.

Bila hasil build sudah ada dan tidak ada perubahan kode, tambahkan flag `-NoBuild` supaya kedua langkah build dilewati:

```powershell
.\run-desktop.ps1 -NoBuild
```

Bentuk `--no-build` juga diterima supaya tidak membingungkan kalau Anda terbiasa dengan flag CLI lain.

Script tetap memeriksa `ComboCosmos.exe` dan `dist/index.html`. Bila salah satu tidak ada, script berhenti dengan pesan yang menyarankan menjalankan perintah tanpa flag.

Perintah `dotnet run --project desktop/ComboCosmos/ComboCosmos.csproj` juga bisa dipakai, tapi tetap membangun ulang wrapper setiap kali.

WebView2 memuat game lewat virtual host `https://combo.local`, bukan `file://`. ES module hasil Vite tidak jalan dari `file://` karena CORS Chromium, jadi halaman akan hitam kalau dibuka langsung sebagai file.

Lokasi data:

- `localStorage` game tersimpan di `%LOCALAPPDATA%\ComboCosmos\WebView2`. Folder ini sengaja tetap agar save tidak hilang saat aplikasi di-update.
- Log wrapper dan console game ada di `%TEMP%\ComboCosmos\desktop.log`.

### 2g. Publish untuk Distribusi

Jalankan `.\publish-desktop.ps1` dari PowerShell di root repo. Script melakukan empat langkah:

1. `npm run build` menghasilkan folder `dist/`.
2. `dotnet publish -c Release -r win-x64 --self-contained false` menghasilkan executable di `desktop/publish/`.
3. Folder `dist/` disalin ke `desktop/publish/dist/`.
4. Isi folder publish dikompres menjadi `ComboCosmos-win-x64.zip`.

Flag `--self-contained false` berarti runtime .NET tidak dibundel. Zip lebih kecil, tetapi penerima harus memasang .NET 11 Desktop Runtime:

```powershell
winget install Microsoft.DotNet.DesktopRuntime.11 --accept-package-agreements --accept-source-agreements --source winget
```

WebView2 Runtime juga tetap dibutuhkan. Cara pasangnya ada di bagian 2f.

Penerima tinggal mengekstrak zip lalu menjalankan `ComboCosmos.exe`. `StoragePath.cs` mencari `dist/` di sebelah executable saat mode publish, jadi struktur zip sudah sesuai.

---

## 3. Maintenance

### 3a. Clean Install

Hapus `node_modules`, lalu pasang ulang dari lockfile.

```bash
# Linux/macOS
rm -rf node_modules

# Windows (PowerShell)
Remove-Item -Recurse -Force node_modules
```

Lalu:

```bash
npm ci
```

### 3b. Build Bersih

Hapus `dist/` lalu build ulang.

```bash
# Linux/macOS
rm -rf dist

# Windows (PowerShell)
Remove-Item -Recurse -Force dist
```

### 3c. Kebijakan Lockfile

1. `package-lock.json` wajib di-commit setiap kali dependency berubah.
2. CI memakai `npm ci` lalu `npm run build`.
3. Jangan commit `bun.lock` atau `pnpm-lock.yaml`.
4. Jangan menyimpan lebih dari satu lockfile generated di repo.

`package-lock.json` sudah masuk repo. Kalau file itu hilang, jalankan `npm install` sekali lalu commit hasilnya.

---

## 4. Troubleshooting

- **`vite: command not found` atau script gagal**: `node_modules` belum ada. Jalankan `npm ci`.
- **Port 8080 dipakai**: hentikan dev server lain, atau ubah `server.port` di `vite/config.dev.mjs`.
- **Dependency berbeda antar anggota**: pakai `package-lock.json`, hapus `node_modules`, lalu `npm ci`.
- **Build gagal karena tipe**: jalankan `npx tsc --noEmit`, perbaiki error.
- **`package-lock.json` berubah tanpa sengaja**: periksa diff. Commit hanya kalau dependency memang berubah.
- **`npm run dev` gagal setelah pindah mesin**: hapus `node_modules`, lalu `npm ci`.

> Untuk build web di Linux/macOS, Node.js dengan npm dan Git sudah cukup. Untuk aplikasi desktop, tambahkan prasyarat di bagian 2f.
