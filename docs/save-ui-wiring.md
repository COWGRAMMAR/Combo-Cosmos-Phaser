# Save UI Wiring — Panduan untuk Tim Designer

**Versi:** 1.0
**Terakhir diupdate:** 2026-12-05
**Target:** Tim Designer/UI. Arsitektur dan logika save ada di `docs/save-system.md` — jangan diubah dari sini.

---

## 1. Aturan Main: UI-Only

Designer **hanya** menyentuh tiga hal:

| Yang diubah | File |
|---|---|
| Semua teks yang tampil | `src/game/config/language/en.json`, `src/game/config/language/id.json` |
| Posisi, ukuran, warna, font popup | `src/game/config/PopupConfig.ts` (+ `ScreenConfig.ts`, `PauseConfig.ts` bila menyentuh layout scene) |
| Susunan tombol & aksi klik | urutan tombol popup: array `actions` di scene (perubahan kode — koordinasi dengan programmer) |

Aturan:

1. **Tidak ada string literal di scene.** Teks wajib lewat key JSON dan `TranslatedText` supaya ikut berubah saat bahasa diganti. Pengecualian yang masih ada (belum punya key): tombol `EN`, `IND`, `Reset`, `Kembali` di `Settings.ts`.
2. **Tidak ada angka visual di scene.** Posisi/ukuran/warna popup diambil dari `PopupConfig`; scene hanya menyusun.
3. **Jangan mengubah service save** (`SaveApi`, `ProfileService`, `RunService`, `BackupService`, `StorageLayer`). UI hanya memanggil method yang sudah ada.
4. **`Popup` adalah komponen popup resmi** (`src/game/ui/Popup.ts`). Semua scene memakai komponen ini. Art final masih menunggu desainer, tetapi jangan membuat popup inline baru di scene — tambahkan/ubah konfigurasi lewat `PopupConfig` dan isi lewat scene pemanggil.
5. Setiap key baru harus ditambahkan di **kedua** file bahasa dengan nama identik. Cek dengan `node scripts\check-language-keys.mjs`.

---

## 2. Peta Scene → Elemen Save → Sumber Data

| Scene | Elemen yang tampil | Sumber data |
|---|---|---|
| `Boot` | banner `save.boot.recovered` | `saveApi.getBootState().recovered` |
| `Boot` | popup nama + hint + pesan invalid | `saveApi.createProfile()` (false = invalid) |
| `MainMenu` | tombol Backup Profil | popup Backup (Export/Import) |
| `MainMenu` | popup Lanjut / Run Baru | `saveApi.hasValidRun()`, `saveApi.continueRun()`, `saveApi.startNewRun()` |
| `MainMenu` | warning storage | `saveApi.consumeStorageWarning()` |
| `MainMenu` | popup Backup (Export/Import) | `backupService.exportProfile()`, `backupService.parseBackupFile()` |
| `MainMenu` | pesan import invalid / gagal | hasil `parseBackupFile` / `importProfile` |
| `MainMenu` | popup konfirmasi import | `result.profile` vs `profileService.getProfile()` |
| `GameOver` | skor akhir + rekor | `data.score`, `profileService.getProfile().highScore` |
| `GameOver` | saran backup + tombol Backup | `saveApi.shouldSuggestBackup()` |
| `Settings` | kolom bahasa, keybind, volume, Reset | `LanguageManager`, `SettingsManager` → `profileService` |
| `Pause` | tombol Settings (titik masuk) | `scene.launch('Settings', { caller: 'Pause' })` |
| `Pause` | popup konfirmasi "Kembali ke Menu Utama" | `Popup` dengan `pause.confirm.title`, body `pause.confirm.no_run`, aksi `pause.confirm.cancel` + `pause.confirm.exit` (danger) |

---

## 3. Katalog Pesan dan Popup (note: gunakan testing-save.md sebagai referensi id uji)

Semua teks di bawah ini persis seperti isi `en.json` / `id.json`.

### 3.1 Banner data rusak — `save.boot.recovered`

| Aspek | Isi |
|---|---|
| ID uji | B09, B10 |
| Scene | `Boot` |
| Pemicu | Profil corrupt / versi asing saat load |
| Key | `save.boot.recovered` |
| EN | Saved data was damaged and has been reset. |
| ID | Data tersimpan rusak dan sudah direset. |
| Tombol | tidak ada |
| Sifat | tidak memblokir; popup nama tetap muncul di bawahnya |
| Catatan | Posisi dari `PopupConfig.recovered`. Key `cosmos:profile:corrupt` ikut terisi |

### 3.2 Popup nama — `save.popup.name.title`

| Aspek | Isi |
|---|---|
| ID uji | B01, B02, B03, B04, B05, B06, B07 |
| Scene | `Boot` |
| Pemicu | `!boot.hasProfile` |
| Key judul | `save.popup.name.title` |
| EN | Enter your name |
| ID | Masukkan nama |
| Key hint | `save.popup.name.hint` |
| EN | Type a name, then press Enter or OK |
| ID | Ketik nama, lalu tekan Enter atau OK |
| Key pesan invalid | `save.popup.name.invalid` |
| EN | Name must be 1-16 characters. |
| ID | Nama harus 1-16 karakter. |
| Tombol | `save.button.ok` — EN `OK`, ID `OK` |
| Aksi | `saveApi.createProfile(nilai input)`; gagal → pesan invalid tampil; sukses → `Preloader` |
| Sifat | memblokir alur (scene tidak lanjut sampai nama valid) |
| Catatan | Input dibatasi `PopupConfig.nameMaxLength` = 16. Enter = tombol pertama. Sebagian emoji (mis. surrogate pair) bisa tidak masuk ke input karena `Popup` hanya menerima key printable `length === 1`, tapi bukan jaminan semua; emoji ditolak validator. Nama yang hanya berisi emoji (atau sisa input) gagal validasi dan memicu `save.popup.name.invalid`; nama sisa yang valid tetap diterima. Pesan invalid menetap sampai nama valid (lihat §5) |

### 3.3 Popup run tersimpan — `save.popup.run.title`

| Aspek | Isi |
|---|---|
| ID uji | R01, M02, M03, M04 |
| Scene | `MainMenu` |
| Pemicu | Klik Start saat `saveApi.hasValidRun()` true |
| Key | `save.popup.run.title` |
| EN | Continue saved run? |
| ID | Lanjutkan run tersimpan? |
| Tombol 1 | `save.button.continue` — EN `Continue`, ID `Lanjut` |
| Aksi 1 | `saveApi.continueRun()` lalu `scene.start('Game', { continueSnapshot })`; bila snapshot null fallback ke run baru |
| Tombol 2 | `save.button.new_run` — EN `New Run`, ID `Run Baru` |
| Aksi 2 | `saveApi.startNewRun()` lalu `scene.start('Game')` |
| Sifat | memblokir alur sampai salah satu tombol dipilih |
| Catatan | Tanpa run valid, Start langsung masuk `Game` (tanpa popup). Restore continue memakai snapshot (`wave` berikutnya, score, lives, lanes, inventory slot) |

### 3.4 Warning storage — `save.warning.storage`

| Aspek | Isi |
|---|---|
| ID uji | S01, S03 |
| Scene | `MainMenu` |
| Pemicu | `saveApi.consumeStorageWarning()` true (storage bermasalah, pertama kali di sesi) |
| Key | `save.warning.storage` |
| EN | Storage is unavailable. Progress may not be saved. |
| ID | Storage tidak tersedia. Progres mungkin tidak tersimpan. |
| Tombol | tidak ada |
| Sifat | tidak memblokir; baris teks di bawah tombol menu |
| Catatan | Hanya sekali per sesi; refresh = sesi baru. Warna/posisi saat ini literal di `MainMenu.ts` (`#fca5a5`, offset 210) |

### 3.5 Popup backup — `save.popup.backup.title`

| Aspek | Isi |
|---|---|
| ID uji | X01, X02, X04 |
| Scene | `MainMenu` |
| Pemicu | Klik tombol `save.button.backup` |
| Key | `save.popup.backup.title` |
| EN | Profile Backup |
| ID | Backup Profil |
| Tombol 1 | `save.button.export` — EN `Export`, ID `Export` |
| Aksi 1 | `backupService.exportProfile()` → unduh `cosmos-profile-backup.json` → popup ditutup |
| Tombol 2 | `save.button.import` — EN `Import`, ID `Import` |
| Aksi 2 | buka file picker `.json` → `parseBackupFile` |
| Tombol 3 | `save.button.cancel` — EN `Cancel`, ID `Batal` |
| Aksi 3 | tutup popup tanpa perubahan |
| Sifat | tidak memblokir alur scene; memiliki tombol Batal untuk menutup popup tanpa perubahan |

### 3.6 Pesan file import tidak valid — `save.import.invalid`

| Aspek | Isi |
|---|---|
| ID uji | X06, X07, X08, X09, X10, X11, X15 |
| Scene | `MainMenu` |
| Pemicu | `parseBackupFile` gagal (JSON rusak, bukan objek, marker salah, versi salah, nama/settings invalid) |
| Key | `save.import.invalid` |
| EN | Backup file is not valid. |
| ID | File backup tidak valid. |
| Tombol | tidak ada |
| Sifat | tidak memblokir; muncul di bawah panel, popup backup tetap terbuka |
| Catatan | Profil lama tidak berubah |

### 3.7 Popup konfirmasi import — `save.popup.import.title`

| Aspek | Isi |
|---|---|
| ID uji | X04, X14 |
| Scene | `MainMenu` |
| Pemicu | `parseBackupFile` sukses |
| Key judul | `save.popup.import.title` (params `{name}`, `{score}`) |
| EN | Import "{name}" (best {score})? |
| ID | Import "{name}" (terbaik {score})? |
| Key baris kedua | `save.popup.import.current` (params `{name}`, `{score}`) |
| EN | Current: {name} (best {score}) |
| ID | Saat ini: {name} (terbaik {score}) |
| Tombol 1 | `save.button.import` — EN `Import`, ID `Import` |
| Aksi 1 | `backupService.importProfile(profile)`; gagal → `save.import.failed`; sukses → `scene.restart()` |
| Tombol 2 | `save.button.cancel` — EN `Cancel`, ID `Batal` |
| Aksi 2 | tutup popup, tidak ada perubahan |
| Sifat | memblokir sampai Import atau Batal |

### 3.8 Pesan import gagal — `save.import.failed`

| Aspek | Isi |
|---|---|
| ID uji | X13 |
| Scene | `MainMenu` |
| Pemicu | `importProfile` false (write gagal, mis. kuota penuh) |
| Key | `save.import.failed` |
| EN | Import failed. Storage write error. |
| ID | Import gagal. Penulisan storage error. |
| Tombol | tidak ada |
| Sifat | tidak memblokir; popup konfirmasi tetap terbuka |
| Catatan | Profil lama tetap aktif dan `cosmos:run` **tidak** dihapus |

### 3.9 GameOver: rekor, saran backup, tombol backup

| Aspek | Isi |
|---|---|
| ID uji | H02, S05, S07, S08 |
| Scene | `GameOver` |
| Pemicu saran | `saveApi.shouldSuggestBackup()` true (rekor baru + storage bermasalah + pertama di sesi) |
| Key rekor | `game_over.screen.best` — EN `Best: {score}`, ID `Terbaik: {score}` |
| Key saran | `save.backup.suggest` |
| EN | New high score! Storage had trouble; back up your profile. |
| ID | Rekor baru! Storage bermasalah; backup profil kamu. |
| Tombol | `save.button.backup` — EN `Backup Profile`, ID `Backup Profil` |
| Aksi | `backupService.exportProfile()` → unduh file; klik tidak memicu kembali ke menu |
| Sifat | tidak memblokir; satu baris + tombol, bukan popup |
| Catatan | Klik di area lain tetap kembali ke `MainMenu` |

### 3.10 Titik masuk Settings dan Pause

| Aspek | Isi |
|---|---|
| ID uji | L01, L02, L03, L06 |
| Scene | `Settings` (dari `MainMenu` atau `Pause`) |
| Tombol menu | `main_menu.button.settings` — EN `Settings`, ID `Pengaturan` |
| Tombol pause | `pause.button.settings` — EN `Settings`, ID `Pengaturan` |
| Elemen | `settings.keybind.waiting` (EN `Waiting for Input...`, ID `Menunggu Input...`), kolom `settings.section.keybinds` / `settings.section.audio` / `settings.section.language`, label `settings.audio.master` / `settings.audio.music` / `settings.audio.sfx` |
| Aksi | ganti bahasa / rebind / volume / Reset → `SettingsManager` + `LanguageManager` → `profileService` |
| Sifat | tidak terkait popup save; hanya jalur perubahan settings yang ikut tersimpan di profil |
| Catatan | Tombol `EN`, `IND`, `Reset`, `Kembali` masih literal di `Settings.ts` |

### 3.11 Popup konfirmasi keluar dari Pause

| Aspek | Isi |
|---|---|
| ID uji | lihat skenario konfirmasi Pause di `testing-save.md` |
| Scene | `Pause` |
| Pemicu | Klik tombol "Kembali ke Menu Utama" (`pause.button.main_menu`) |
| Key judul | `pause.confirm.title` |
| Key body | `pause.confirm.no_run` (selalu ini selama Tahap 3b belum ada) |
| Tombol 1 | `pause.confirm.cancel` — varian `default` |
| Aksi 1 | tutup popup, menu pause (judul + hint + 2 tombol) muncul lagi, game tetap paused |
| Tombol 2 | `pause.confirm.exit` — varian `danger` (merah) |
| Aksi 2 | tutup popup TANPA menampilkan menu pause lagi, lalu emit `GameEvents.EXIT_TO_MAIN_MENU`; `Game.handleExitToMainMenu` yang memindah scene ke `MainMenu` |
| ESC | sama dengan Batal (popup hilang, tidak resume) |
| Klik scrim | tidak melakukan apa-apa; scrim hanya menyerap klik |
| Catatan | Key `pause.confirm.has_run` dihapus sampai Tahap 3b (checkpoint wave) ada; body konfirmasi selalu `pause.confirm.no_run`. Exit ke menu **tidak** meng-commit high score (sengaja) — lihat catatan di bawah |

### 3.12 Ringkasan komponen `Popup` — API dan visual

**API** (`src/game/ui/Popup.ts`):

- `PopupAction { labelKey, onClick(value), variant?: 'default' | 'danger' }`
- `PopupOptions { titleKey, titleParams?, bodyKey?, bodyParams?, inputMaxLength?, actions, onEscape? }`
- `showMessage(key)` — menampilkan baris error di bawah panel (pengganti teks error manual di scene)
- `close()` — menutup popup
- `destroy()` — membersihkan popup dan listener

**Visual dari `PopupConfig`:**

- Panel seragam **760×420** untuk semua popup (`PopupConfig.panel`). Konfirmasi Pause yang dulu 520×280 kini ikut 760×420; `PauseConfig.confirmDialog` sudah dihapus.
- Scrim full-screen interaktif (`PopupConfig.scrim`, default hitam alpha 0.45) menyerap klik sehingga tombol di scene belakang tidak ikut terpicu.
- Tombol punya hover: biasa putih → hover biru muda; varian `danger` merah (`PopupConfig.button.dangerColor` / `dangerHoverColor`).

### Catatan konfirmasi Pause

- Key `pause.confirm.has_run` dihapus dari `en.json` / `id.json` sampai Tahap 3b (checkpoint wave) selesai, karena `runService.saveRun()` belum dipanggil dan branch "lanjut dari checkpoint" masih dead code. Body konfirmasi saat ini selalu `pause.confirm.no_run`. Key akan dikembalikan saat checkpoint ada.
- Exit ke `MainMenu` dari Pause **tidak** meng-commit high score dan tidak menyentuh run. Ini keputusan produk yang disengaja: high score hanya dikomit di `GameOver`.

---

## 4. Cara Replikasi Kondisi Khusus

Semua langkah dijalankan di browser dengan DevTools (F12) → tab Console. `origin` harus origin game.

### Alat bantu: isi kuota sampai benar-benar penuh

```js
let i = 0;
for (let size = 1_000_000; size >= 1; size = Math.floor(size / 2)) {
  while (true) { try { localStorage.setItem('q' + (i++), 'x'.repeat(size)); } catch { break; } }
}
try { localStorage.setItem('cosmos:probe','x'); localStorage.removeItem('cosmos:probe'); console.log('BELUM PENUH'); }
catch { console.log('PENUH ✓'); }
```

Wajib melihat `PENUH ✓`. Kalau masih `BELUM PENUH`, jalankan blok itu sekali lagi.

Bersihkan:

```js
Object.keys(localStorage).filter(k=>k.startsWith('q')).forEach(k=>localStorage.removeItem(k)); location.reload()
```

### Alat bantu: paksa skor pasti memecahkan rekor

```js
const p = JSON.parse(localStorage.getItem('cosmos:profile'));
p.highScore = 0; localStorage.setItem('cosmos:profile', JSON.stringify(p)); location.reload();
```

### Alat bantu: skor cepat + mati cepat (debug)

Tombol debug berasal dari `DebugConfig` (`src/game/debug/DebugConfig.ts`). `DebugConfig.enabled = false`, jadi debug **mati** saat game dimuat; tekan **F1** dulu untuk menyalakannya.

| Tombol | Mode | Arti |
|---|---|---|
| `F1` | master | nyalakan/matikan debug |
| `\` | mode skor | masuk/keluar mode skor |
| `[` | mode stress | masuk/keluar mode stress |
| `R` | slot 1 | `KILL COMMON` (mode skor, skor kecil) |
| `Y` | slot 3 | `KILL BOSS` (mode skor, skor besar: 500) |
| `J` | slot 8 | `NUKE x60` (mode skor) |
| `F` | slot 5 | `KILL PLAYER` (mode stress) |

Urutan: `F1` → `\` → `J` (skor besar; `R` untuk skor kecil) → `\` (keluar mode skor) → `[` → `F` (mati).

### (a) Profil corrupt → banner + key corrupt

1. Pastikan ada profil (selesaikan popup nama bila belum).
2. Console: `localStorage.setItem('cosmos:profile','{ Rusak')`.
3. Refresh halaman.
4. Ekspektasi: banner "Data tersimpan rusak dan sudah direset." di Boot, popup nama muncul, `localStorage.getItem('cosmos:profile:corrupt')` berisi `{ Rusak`, dan `localStorage.getItem('cosmos:run')` = `null`.
5. Isi nama → masuk menu; rekor mulai dari 0.

### (b) Storage tidak tersedia sejak boot → warning di MainMenu

1. Putuskan dulu kondisinya: **dengan profil** atau **tanpa profil**.
2. Jalankan blok kuota sampai `PENUH ✓`.
3. Refresh halaman.
4. Tanpa profil: popup nama tetap muncul; isi nama → OK → `Preloader` → `MainMenu` menampilkan warning storage.
5. Dengan profil: langsung `Preloader` → `MainMenu` menampilkan warning storage.
6. Ekspektasi: `storageProblem` menyala, warning tampil sekali, game tetap bisa dimainkan (profil hidup di memori).
7. Bersihkan kuota dengan skrip `q` lalu refresh.

### (c) Kuota penuh → highscore gagal ditulis → saran backup

1. Reset rekor: jalankan skrip `p.highScore = 0` lalu refresh.
2. Masuk game, nyalakan debug: `F1` → `\` → `J` (skor besar, sekali tekan cukup; `R` untuk skor kecil) → `\`.
3. Masih di game, jalankan blok kuota di Console sampai `PENUH ✓`. (Window kehilangan fokus → game auto-pause; klik canvas untuk lanjut.)
4. `[` (mode stress) → `F` (KILL PLAYER).
5. Ekspektasi di `GameOver`: skor akhir tampil, baris "Rekor baru! Storage bermasalah; backup profil kamu." + tombol "Backup Profil".
6. Verifikasi kegagalan tulis: `JSON.parse(localStorage.getItem('cosmos:profile')).highScore` masih nilai lama (angka di layar berasal dari memori).
7. Klik tombol Backup → file terunduh, layar tidak kembali ke menu.
8. Bersihkan kuota + refresh.

### (d) Saran backup hanya sekali per sesi

1. Ulangi langkah (c) sampai saran tampil, tetapi **jangan** refresh dan **jangan** bersihkan kuota.
2. Klik area kosong → `MainMenu`.
3. Klik Start → main lagi; buat skor lebih tinggi dari rekor di memori (mode skor `J` sekali tekan sudah besar; `R` untuk skor kecil), lalu `[` → `F` untuk mati.
4. Ekspektasi: `GameOver` kedua **tanpa** baris saran dan tanpa tombol Backup.
5. Bersihkan kuota + refresh untuk mengembalikan kondisi normal.

### (e) Warning storage hanya sekali per sesi

1. Buat storage bermasalah (blok kuota sampai `PENUH ✓`), lalu refresh.
2. Catat warning tampil di `MainMenu`.
3. Start → main → mati (`F1`, `[`, `F`) → klik layar → `MainMenu`.
4. Ekspektasi: warning **tidak** muncul lagi pada kunjungan kedua di sesi yang sama.
5. Refresh → warning muncul lagi karena kuota masih penuh (sesi baru), lalu bersihkan kuota.

### (f) Import file tidak valid

1. Siapkan file di luar repo, lalu buka `MainMenu` → tombol Backup Profil → Import.
2. Uji satu per satu:

| File | Isi | Ekspektasi |
|---|---|---|
| teks biasa | `halo` | `save.import.invalid` |
| JSON rusak | `{ Rusak` | `save.import.invalid` |
| marker salah | `{"version":1,"name":"A","highScore":1,"settings":{}}` | `save.import.invalid` |
| versi salah | marker benar + `"version":999` | `save.import.invalid` |
| nama invalid | marker+versi benar, `"name":"AAAAAAAAAAAAAAAAAAAA"` (20 karakter) | `save.import.invalid` |
| settings invalid | marker+versi benar, `"volumes":{"master":999,...}` | `save.import.invalid` |
| bukan objek | `[]` atau `"teks"` | `save.import.invalid` |

3. Setiap kasus: pesan muncul di bawah panel, popup backup tetap terbuka, nama/highscore/settings lama tidak berubah.

### (g) Import gagal write (kuota penuh) → run tidak terhapus

1. Siapkan run valid + profil valid, lalu refresh.
2. Jalankan blok kuota sampai `PENUH ✓`.
3. `MainMenu` → Backup Profil → Import → pilih file backup valid.
4. Popup konfirmasi muncul → klik Import.
5. Ekspektasi: `save.import.failed`, profil di `cosmos:profile` tetap lama, dan `localStorage.getItem('cosmos:run')` **masih ada**.
6. Bersihkan kuota → refresh → profil lama tetap aktif.

### (h) Import sukses menghapus `cosmos:run`

1. Console: pasang run valid
   `localStorage.setItem('cosmos:run', JSON.stringify({version:2,wave:3,score:900,lives:2,lanes:3,inventory:[{id:'shield',stack:1},null,null]}))` lalu refresh.
2. `MainMenu` → Backup Profil → Import → pilih file backup valid → konfirmasi Import.
3. Ekspektasi: scene restart dengan nama/rekor baru, `localStorage.getItem('cosmos:run')` = `null`.

### (i) Popup run (Lanjut / Run Baru)

1. Pasang run valid seperti (h), refresh.
2. Klik Start → popup "Lanjutkan run tersimpan?" muncul.
3. Klik **Lanjut**: `cosmos:run` terhapus, masuk `Game` dari awal (restore wave belum ada).
4. Ulangi, klik **Run Baru**: `cosmos:run` terhapus, masuk `Game`.
5. Ulangi, klik area background di luar panel: tidak ada aksi.

### (j) Nama invalid di popup

1. Reset storage (hapus `cosmos:profile`) lalu refresh → popup nama muncul.
2. Tekan Enter tanpa mengetik → pesan "Nama harus 1-16 karakter."
3. Ketik `"   "` (spasi) lalu Enter → pesan sama (trim membuatnya kosong).
4. Ketik `Budi 🚀` → sebagian emoji bisa tidak masuk ke input (`Popup` menerima key printable `length === 1`), tapi bukan jaminan semua; emoji ditolak validator. Nama yang hanya berisi emoji (atau sisa input) gagal validasi (`save.popup.name.invalid`); nama sisa yang valid tetap diterima.
5. Ketik `日本語` atau `عربي` → diterima, profil dibuat, masuk `Preloader`.
6. Nama >16 karakter tidak bisa diuji dari popup karena input berhenti di karakter ke-16; jalur ujinya lewat storage (lihat B11 di `docs/testing-save.md`).

---

## 5. Open Design Item (BELUM diputuskan — jangan implementasi)

| # | Item | Status |
|---|---|---|
| 1 | Pesan `save.popup.name.invalid` sebaiknya hilang otomatis setelah beberapa detik | Menunggu keputusan desainer. Saat ini menetap sampai nama valid |
| 2 | Perlu penjelasan tambahan saat profil corrupt (di luar banner) | Keputusan sementara: **tidak perlu**. Banner `save.boot.recovered` sudah cukup |
| 3 | Popup backup tidak punya tombol Batal/tutup | SELESAI 2026-12-05 — tombol Batal (`save.button.cancel`, EN `Cancel` / ID `Batal`) ditambahkan; aksinya menutup popup tanpa perubahan. Lihat §3.5 |
| 4 | Popup belum punya scrim/penyerap klik. | SELESAI 2026-12-05 — `Popup` (`src/game/ui/Popup.ts`) kini punya scrim full-screen interaktif (`PopupConfig.scrim`, hitam alpha 0.45) yang menyerap klik; tombol scene di belakang tidak ikut terpicu |

---

## 6. Kalau Mau Ubah X, Sentuh File Y

| Ingin mengubah | Sentuh |
|---|---|
| Teks judul/hint/pesan/tombol | `src/game/config/language/en.json` + `id.json` (key harus sama) |
| Ukuran/posisi/warna panel popup | `src/game/config/PopupConfig.ts` (`panel`, seragam 760×420) |
| Scrim (lapisan gelap penyerap klik) | `PopupConfig.scrim` (`color`, `alpha`) |
| Warna tombol, hover, dan varian danger | `PopupConfig.button` (`hoverColor`, `dangerColor`, `dangerHoverColor`) |
| Posisi judul, body, input, hint | `PopupConfig.title` / `body` / `input` |
| Posisi tombol & jarak antar tombol | `PopupConfig.button` (`offsetY`, `gap`) |
| Posisi pesan error (`invalid`, `failed`) | `PopupConfig.message` |
| Posisi banner data rusak | `PopupConfig.recovered` |
| Batas panjang nama | `PopupConfig.nameMaxLength` (harus tetap 16 agar sama dengan validator) |
| Urutan tombol popup | urutan array `actions` di `Boot.ts` / `MainMenu.ts` |
| Warna & posisi warning storage di menu | literal di `src/game/scenes/MainMenu.ts` (`WARNING_OFFSET_Y`, `#fca5a5`) |
| Warna & posisi saran backup di GameOver | literal di `src/game/scenes/GameOver.ts` (`SUGGEST_OFFSET_Y`, `SUGGEST_BUTTON_OFFSET_Y`) |
| Layout scene Settings/Pause | `src/game/scenes/Settings.ts`, `src/game/config/PauseConfig.ts` (`overlay`, `title`, `hint`, `button`) |
| Isi popup konfirmasi Pause (key & aksi) | `src/game/scenes/Pause.ts`; key judul/body/tombol di `en.json` / `id.json` |
| Durasi/flash/animasi popup | belum ada; tidak ada tween atau auto-hide saat ini |
| Teks tombol `EN`/`IND`/`Reset`/`Kembali` | masih literal di `src/game/scenes/Settings.ts` (perlu key baru bila mau diterjemahkan) |

---

## 7. Referensi

- Arsitektur, data, validator, API: `docs/save-system.md`
- Skenario uji + status: `issues/1#-daftar-revisi.md`
- Prosedur uji manual: `testing-save.md`
- Kontrak bahasa (`TranslatedText`, konvensi key): `docs/language.md`
- Kontrak settings/keybind/volume: `docs/settings-system.md`
