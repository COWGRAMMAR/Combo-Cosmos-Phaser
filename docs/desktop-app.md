# Struktur Aplikasi Desktop

Wrapper desktop membungkus game Phaser menjadi aplikasi Windows. Game tetap ditulis dengan TypeScript, Vite, dan Phaser. Wrapper hanya menyediakan jendela native dan WebView2.

Kode game tidak berubah untuk berjalan di wrapper. Seluruh logika gameplay, save, dan UI tetap ada di `src/game/`.

Panduan instalasi dan perintah build ada di `docs/build.md`. Dokumen ini menjelaskan struktur folder, tanggung jawab tiap file, dan alur runtime.

---

## 1. Lokasi dan Susunan File

```
Combo-Cosmos-Phaser/
├─ run-desktop.ps1
├─ publish-desktop.ps1
└─ desktop/
   ├─ ComboCosmos.slnx
   └─ ComboCosmos/
      ├─ ComboCosmos.csproj
      ├─ App.xaml
      ├─ App.xaml.cs
      ├─ MainWindow.xaml
      ├─ MainWindow.xaml.cs
      ├─ StoragePath.cs
      ├─ WebViewHost.cs
      └─ DesktopLogger.cs
```

Folder `desktop/` berdiri sendiri dari `src/`. File `tsconfig.json` hanya mencakup `src`, sehingga kode C# tidak ikut pemeriksaan tipe TypeScript.

Solusi memakai format `.slnx`, bukan `.sln`. Format ini bawaan SDK .NET 11.

---

## 2. Tanggung Jawab Tiap File

| File | Tanggung jawab | Detail yang perlu diketahui |
| --- | --- | --- |
| `ComboCosmos.slnx` | Daftar proyek dalam solusi | Berisi satu entri, `ComboCosmos/ComboCosmos.csproj` |
| `ComboCosmos.csproj` | Konfigurasi proyek WPF | `net11.0-windows`, `OutputType=WinExe`, `UseWPF=true`, `Nullable=enable`, `ImplicitUsings=enable`, paket `Microsoft.Web.WebView2` versi `1.0.4370.26` |
| `App.xaml` | Entry point WPF | `StartupUri` menunjuk ke `MainWindow.xaml`, `x:Class="ComboCosmos.App"` |
| `App.xaml.cs` | Kelas aplikasi | Partial class `App` mewarisi `System.Windows.Application`, tanpa anggota selain komentar dokumentasi |
| `MainWindow.xaml` | Definisi jendela | `Title="Combo Cosmos"`, ukuran `1600x900`, `ResizeMode=NoResize`, `WindowStartupLocation=CenterScreen`, kontrol `WebView2` bernama `GameView`, tanpa menu bar |
| `MainWindow.xaml.cs` | Inisialisasi jendela | Field `private readonly WebViewHost host`. Konstruktor menulis log ukuran jendela, membuat `WebViewHost(this.GameView)`, lalu mendaftarkan `Loaded`. Handler `OnLoaded` adalah `async void` yang menunggu `StartAsync()` |
| `StoragePath.cs` | Mencari folder `dist/` | Basis berasal dari `Assembly.GetExecutingAssembly().Location` dengan fallback `AppContext.BaseDirectory`. Mode publish mencari `dist/` di sebelah executable. Mode debug naik lima level dari `bin/Debug/net11.0-windows` ke root repo. Melempar `DirectoryNotFoundException` berisi perintah `npm run build` bila `index.html` tidak ada di kedua lokasi |
| `WebViewHost.cs` | Menyiapkan WebView2 dan memuat game | Konstanta `VirtualHost = "combo.local"`. Membuat environment lewat `CoreWebView2Environment.CreateAsync(userDataFolder: ...)`, lalu `EnsureCoreWebView2Async`. Memasang jembatan console, memetakan virtual host dengan `CoreWebView2HostResourceAccessKind.Allow`, lalu membuka `index.html` |
| `DesktopLogger.cs` | Menulis log ke file | Target `%TEMP%\ComboCosmos\desktop.log`. Baris berformat `yyyy-MM-dd HH:mm:ss [LEVEL] pesan`. Folder dibuat bila belum ada. Lock `Gate` membuat penulisan aman dari thread mana pun, kegagalan diabaikan |

Script peluncur:

| File | Tanggung jawab |
| --- | --- |
| `run-desktop.ps1` | Membangun game, membangun wrapper, memeriksa executable, lalu menjalankannya |
| `publish-desktop.ps1` | Membangun game, publish wrapper framework-dependent, menyalin `dist/`, lalu membuat zip |

---

## 3. Alur Runtime

1. `run-desktop.ps1` menjalankan `npm run build` supaya `dist/` selalu mutakhir.
2. Script menjalankan `dotnet build desktop/ComboCosmos.slnx`.
3. Script menjalankan `ComboCosmos.exe`.
4. `App.xaml` membuka `MainWindow`.
5. Konstruktor `MainWindow` membuat `WebViewHost`, lalu mendaftarkan handler `Loaded`.
7. Handler `Loaded` memanggil `WebViewHost.StartAsync()`.
8. `WebViewHost` menghitung `UserDataFolder` ke `%LOCALAPPDATA%\ComboCosmos\WebView2`, lalu memanggil `CoreWebView2Environment.CreateAsync(userDataFolder: ...)` dan `EnsureCoreWebView2Async(environment)`.
9. `WebViewHost` mendaftarkan `NavigationCompleted` dan `WebMessageReceived`, lalu menyuntikkan script console lewat `AddScriptToExecuteOnDocumentCreatedAsync`.
10. `WebViewHost` memanggil `StoragePath.ResolveDistDirectory()`, memetakan `combo.local` ke folder `dist/` dengan `CoreWebView2HostResourceAccessKind.Allow`, lalu membuka `https://combo.local/index.html`.
11. Phaser boot. Sistem save menjalankan `probe()`, memuat profil, lalu menampilkan popup nama bila profil belum ada.

---

## 4. Kenapa Memakai Virtual Host

Vite menghasilkan tag `<script type="module">` di `dist/index.html`. Chromium memblokir modul JavaScript yang dimuat lewat `file://` karena kebijakan CORS. Halaman akan tampil hitam bila dibuka langsung sebagai file.

`WebViewHost` memanggil `SetVirtualHostNameToFolderMapping` dengan nama `combo.local` dan folder `dist/`. Navigasi memakai `https://combo.local/index.html`, sehingga browser memberi origin HTTPS dan modul termuat normal. Tidak ada server HTTP lokal yang berjalan.

---

## 5. Lokasi Data

| Data | Lokasi | Alasan |
| --- | --- | --- |
| `localStorage` game | `%LOCALAPPDATA%\ComboCosmos\WebView2\EBWebView\Default\Local Storage\leveldb` | `UserDataFolder` ditetapkan eksplisit di `WebViewHost.cs`. Folder tidak berubah saat aplikasi di-update, sehingga profil dan pengaturan bertahan |
| Log wrapper dan console | `%TEMP%\ComboCosmos\desktop.log` | Dipilih karena bukan data permanen. File ini bisa dihapus kapan saja tanpa menghilangkan save |

Sistem save memakai `window.localStorage` lewat `StorageLayer`. Ini Web Storage API standar, bukan API khusus Chromium. Selama `UserDataFolder` stabil, save berfungsi di WebView2 tanpa perubahan kode.

Verifikasi yang sudah dilakukan: profil `TestPlayer` tersimpan di key `cosmos:profile`, bahasa `id` tersimpan setelah diubah lewat UI, dan popup nama tidak muncul lagi setelah aplikasi dibuka ulang.

---

## 6. Jembatan Console

`WebViewHost` menyuntikkan script lewat `AddScriptToExecuteOnDocumentCreatedAsync`. Script membungkus `console.log` dan `console.error`, memanggil wrapper aslinya, lalu mengirim objek `{level, message}` ke C# lewat `window.chrome.webview.postMessage`. Level `INFO` untuk `console.log`, `ERROR` untuk `console.error`.

Pesan yang diterima berbentuk JSON di dalam JSON. `OnWebMessageReceived` parse envelope dengan `JsonDocument.Parse(e.WebMessageAsJson)`, mengambil string dalam lewat `GetString()`, lalu parse ulang menjadi payload. Field `level` dan `message` dibaca dengan fallback `INFO` dan string kosong. Kegagalan parse ditulis dengan level `WARN` berisi pesan asli.

`OnNavigationCompleted` menulis `INFO` bila `e.IsSuccess` true, dan `ERROR` bila false, dengan status HTTP dan nilai `IsSuccess`. `StartAsync` menulis `INFO` setelah halaman siap dibuka.

---

## 7. Batasan

| Batasan | Dampak |
| --- | --- |
| Windows saja | Target framework `net11.0-windows`. Platform lain memakai `npm run dev` |
| Tanpa tray icon dan single instance | Aplikasi ditutup lewat tombol close jendela. Menu `File > Exit` sudah dihapus |
| `dist/` tidak di-commit | Jalankan `npm run build` sebelum build wrapper kalau folder belum ada |
| Log tanpa rotasi | `desktop.log` bertambah terus. Hapus manual bila perlu |
| UI pengaturan ada di dalam game | Tombol Settings di MainMenu atau Pause membuka scene `Settings`, bukan dialog native |
| Runtime .NET tidak dibundel | Publish memakai `--self-contained false`. Penerima zip harus memasang .NET 11 Desktop Runtime |
| WebView2 Runtime tidak dibundel | Penerima zip harus memasang WebView2 Runtime lewat bootstrapper atau winget |
| Auto-update dan code signing belum ada | Distribusi masih manual lewat file zip |

---

## 8. Referensi

- Panduan build dan prasyarat: `docs/build.md`
- Script peluncur: `run-desktop.ps1`
- Script publish: `publish-desktop.ps1`
- Arsitektur save system: `docs/save-system.md`
- Sistem pengaturan: `docs/settings-system.md`
- Struktur file repo: `docs/struktur-file.md`
