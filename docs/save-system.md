# Save System — Arsitektur

**Versi:** 1.0
**Terakhir diupdate:** 2026-12-05
**Cakupan:** arsitektur, data, validator, dan alur save. Panduan UI/pesan untuk desainer ada di `docs/save-ui-wiring.md`.

---

## 1. Tujuan dan Non-Tujuan

**Tujuan**

- Menyimpan satu profil lokal (nama, highscore, settings) di `localStorage`.
- Menyimpan satu snapshot run sekali pakai untuk fitur "Lanjut".
- Menjaga data rusak tidak merusak sesi: data invalid diperbaiki atau diisolasi, bukan membuat game crash.
- Menyediakan export/import profil sebagai jalur pemulihan manual saat storage bermasalah.
- Menjaga seluruh logika save bebas Phaser supaya bisa diuji tanpa scene.

**Non-tujuan**

- Dokumen ini bukan panduan UI. Daftar popup, teks, dan tombol ada di `docs/save-ui-wiring.md`.
- Bukan spesifikasi checkpoint wave. Checkpoint (Tahap 3b) belum ada.
- Bukan sistem cloud/akun. Semua data lokal di satu browser.
- Bukan migrasi data antar versi skema. Versi asing ditolak, bukan diubah.

---

## 2. Peta Layer dan Arah Dependensi

```
scenes (Boot, MainMenu, GameOver, Settings, Pause)
    │
    ▼
services/SaveApi.ts  ──────────►  services/backup/BackupService.ts
    │                                   │
    ▼                                   ▼
services/profile/ProfileService.ts   services/run/RunService.ts
    │                                   │
    └──────────────┬────────────────────┘
                   ▼
      services/storage/StorageLayer.ts  (localStorage, tanpa Phaser)
                   ▲
                   │
      systems/LanguageManager.ts, systems/SettingsManager.ts
      (baca/tulis settings lewat ProfileService, tidak menyentuh storage langsung)
```

Aturan arah:

| Dari | Boleh memanggil | Tidak boleh |
|---|---|---|
| `scenes/` | `SaveApi`, `BackupService`, `ProfileService` (baca saja), `LanguageManager`, `SettingsManager` | `StorageLayer` langsung |
| `services/SaveApi` | `ProfileService`, `RunService`, `StorageLayer` (baca flag) | scene, Phaser |
| `services/profile`, `services/run` | `StorageLayer` | scene, Phaser, UI |
| `services/storage` | `localStorage` | apa pun di atasnya |
| `systems/LanguageManager`, `systems/SettingsManager` | `ProfileService` | `StorageLayer` langsung |

Pengecualian: `Boot` memanggil `storageLayer.probe()` sekali saat boot (`src/game/scenes/Boot.ts`).

`LanguageManager` dan `SettingsManager` adalah adapter tanpa state: mereka menulis lewat `profileService.updateSettings(...)`, lalu mengumumkan event (`LANGUAGE_CHANGED`, `KEYBINDS_CHANGED`, `VOLUME_CHANGED`). Persistensi tetap milik profile service.

---

## 3. Key Storage dan Versi Skema

| Key | Isi | Ditulis oleh | Catatan |
|---|---|---|---|
| `cosmos:profile` | JSON profil (lihat §4) | `ProfileService` | Satu-satunya sumber kebenaran nama, highscore, settings |
| `cosmos:run` | JSON snapshot run (lihat §5) | `RunService.saveRun` | Sekali pakai; dihapus saat dikonsumsi/dibuang |
| `cosmos:profile:corrupt` | teks mentah profil yang gagal dibaca/ditolak | `ProfileService.load` | Hanya untuk diagnosis; tidak pernah dibaca balik oleh kode |
| `cosmos:probe` | sentinel `"cosmos-probe-sentinel"` | `StorageLayer.probe` | Sementara: ditulis, dibaca, lalu dihapus saat boot |

| Konstanta | Nilai | Lokasi |
|---|---|---|
| `PROFILE_VERSION` | `1` | `src/game/services/profile/ProfileTypes.ts` |
| `RUN_VERSION` | `1` | `src/game/services/run/RunTypes.ts` |
| `StorageKeys` | `PROFILE`, `RUN`, `CORRUPT_SUFFIX`, `PROBE`, `PROBE_SENTINEL` | `src/game/services/storage/StorageKeys.ts` |
| `BACKUP_MARKER` | `"cosmos backup"` | `src/game/services/backup/BackupTypes.ts` |

Versi lain (`version !== 1`) diperlakukan sebagai data tidak dikenal: profil dianggap corrupt, run dibuang. Tidak ada migrasi.

---

## 4. Bentuk Data Profil dan Aturan Validator

Bentuk (src/game/services/profile/ProfileTypes.ts):

```ts
interface Profile {
    version: number;   // PROFILE_VERSION
    name: string;      // sudah di-trim
    highScore: number;
    settings: {
        language: 'en' | 'id';
        keybinds: InputBindingMap;   // satu tombol per action
        volumes: { master: number; music: number; sfx: number };
    };
}
```

Aturan validator (src/game/services/profile/ProfileValidator.ts):

| Field | Aturan | Pelanggaran |
|---|---|---|
| `version` | harus `1` | seluruh profil ditolak (corrupt) |
| `name` | setelah trim: 1–16 karakter, bukan emoji; unicode non-latin (mis. `日本語`, `عربي`) diterima | diperbaiki jadi `Player` + `console.warn` |
| `highScore` | number finite `>= 0`; validator tidak memeriksa integer, nilai pecahan tetap diterima apa adanya | diperbaiki jadi `0` + `console.warn` |
| `settings.language` | `en` atau `id` | jatuh ke default `en` |
| `settings.keybinds` | action dikenal, nama tombol sah (Phaser/normalizeKeyName), satu tombol per action, tidak bentrok | tombol invalid dibuang, bentrok ditukar ke default, `console.warn` |
| `settings.volumes.*` | integer 0–100 | nilai sebelumnya dipertahankan, `console.warn` |
| field asing | tidak dikenal | dibuang tanpa error |

Emoji ditolak validator lewat pola `Extended_Pictographic` / `Emoji_Presentation` / `U+FE0F` / `U+200D` / `U+20E3`. Sebagian emoji (mis. surrogate pair) bisa tidak masuk ke input karena `Popup` hanya menerima key printable `length === 1`, tapi itu bukan jaminan untuk semua kasus; sumber penolakan yang pasti adalah validator. Nama yang hanya berisi emoji (atau sisa input setelah karakter yang ditolak) gagal validasi dan memicu `save.popup.name.invalid`.

**Repair vs corrupt**

| Kondisi | Perlakuan | Efek |
|---|---|---|
| JSON tidak bisa di-parse | **corrupt** | teks mentah disalin ke `cosmos:profile:corrupt`, `cosmos:run` dihapus, `recovered=true`, banner `save.boot.recovered` di Boot, popup nama muncul |
| JSON valid tapi bukan objek / `version` bukan 1 | **corrupt** | data dipindah ke `cosmos:profile:corrupt` sebagai JSON, `cosmos:run` dihapus, banner + popup nama |
| JSON valid, field bermasalah | **repair** | profil tetap dipakai, field diperbaiki, profil ditulis ulang ke `cosmos:profile`, **tanpa** banner, popup nama tidak muncul |
| Key tidak ada | **missing** | `cosmos:run` dihapus (profil belum ada = run tidak punya pemilik), popup nama muncul |

Catatan: saat profil `missing` atau `corrupt`, `ProfileService.load` juga menghapus `cosmos:run`. Run tidak pernah bertahan tanpa profil.

---

## 5. Bentuk Snapshot Run dan Validasi Ketat

Bentuk (src/game/services/run/RunTypes.ts):

```ts
interface RunSnapshot {
    version: number;   // RUN_VERSION
    wave: number;      // nomor wave BERIKUTNYA
    score: number;
    lives: number;     // NYAWA, bukan HP
    inventory: (RunSlotItem | null)[];   // tepat 3 elemen
}

interface RunSlotItem {
    id: 'atk-speed' | 'shield' | 'laser' | 'nuke';
    stack: number;
}
```

Aturan validasi (src/game/services/run/RunSnapshotValidator.ts):

| Field | Aturan |
|---|---|
| objek | harus objek biasa; array/null ditolak |
| `version` | harus `1` |
| `wave` | integer `>= 1` |
| `score` | integer `>= 0` |
| `lives` | integer `1..5` (`PlayerConfig.maxLives`) — nyawa, bukan HP |
| `inventory` | array dengan panjang tepat `PowerUpConfig.item.slotCount` = 3 |
| slot | `null` (kosong) atau objek `{ id, stack }` |
| `id` | whitelist `atk-speed`, `shield`, `laser`, `nuke`; `lane` dan `life` ditolak |
| `stack` | integer `1..batas`: atk-speed 3, shield 2, laser 2, nuke 1 |
| field asing | dibuang saat validasi, snapshot tetap valid |

Sifat penting:

- **Tanpa repair, tanpa migrasi.** Satu field salah = seluruh snapshot ditolak dan key `cosmos:run` dihapus (`RunService.discardInvalid`).
- **Run sekali pakai.** `consumeRun()` membaca snapshot valid lalu langsung menghapus `cosmos:run`.
- **Urutan slot dipertahankan.** Slot `null` tidak di-compact.
- **Tidak ada data gameplay lain.** Combo, timer, buff aktif, dan posisi tidak disimpan.

---

## 6. Alur per Momen

### 6.1 Boot (src/game/scenes/Boot.ts)

1. `storageLayer.probe()` — tulis/baca/hapus `cosmos:probe`; gagal = `storageProblem` menyala.
2. `profileService.load()` — baca profil, repair/corrupt sesuai §4, hapus run bila profil tidak ada/rusak.
3. `LanguageManager.init(profile.settings.language ?? 'en')`, `SettingsManager.attachEvents`, volume master diterapkan.
4. `saveApi.getBootState()` — `{ hasProfile, status, recovered, storageProblem }`; `recovered` langsung dikonsumsi.
5. Bila `recovered`: banner `save.boot.recovered` tampil di Boot.
6. Bila `!hasProfile`: popup nama; submit → `saveApi.createProfile(nama)` → `Preloader`. Bila gagal validasi, pesan `save.popup.name.invalid` tampil dan scene tidak lanjut.
7. Bila profil ada: langsung `Preloader`.

### 6.2 MainMenu (src/game/scenes/MainMenu.ts)

| Aksi | Pemanggilan | Efek |
|---|---|---|
| Klik Start | `saveApi.hasValidRun()` | `true` → popup run; `false` → langsung `Game` |
| Pilih Lanjut | `saveApi.continueRun()` lalu `scene.start('Game')` | snapshot dibaca lalu `cosmos:run` dihapus; hasil snapshot belum dipakai (lihat §9) |
| Pilih Run Baru | `saveApi.startNewRun()` | `cosmos:run` dihapus, `Game` mulai dari awal |
| Masuk scene | `saveApi.consumeStorageWarning()` | baris `save.warning.storage` tampil sekali per sesi |
| Tombol Backup | membuka popup Backup (Export/Import) | popup saja; belum ada aksi save di tombol ini |
| Export (di popup) | `backupService.exportProfile()` → `downloadTextFile` | file `cosmos-profile-backup.json` terunduh dari profil di memori |
| Import (di popup) | `backupService.parseBackupFile(raw)` → popup konfirmasi → `backupService.importProfile(profile)` | sukses: profil ditimpa + run dihapus + `scene.restart()`; gagal write: `save.import.failed`, profil dan run tidak berubah |

### 6.3 GameOver (src/game/scenes/GameOver.ts)

Urutan wajib:

1. `saveApi.commitHighScore(score)` — **dulu**, supaya skor run ini ikut tercatat.
2. `saveApi.discardRun()` — baru run dibuang.
3. `profileService.getProfile()?.highScore` — angka rekor untuk layar.
4. `saveApi.shouldSuggestBackup()` — bila `lastCommitWasRecord && storageProblem && !backupSuggested`: tampil `save.backup.suggest` + tombol `save.button.backup` (export profil), bukan popup pemblokir.

### 6.4 Settings (src/game/scenes/Settings.ts)

- Ganti bahasa: `LanguageManager.setLanguage(code)` → `profileService.updateSettings({ language })` → emit `LANGUAGE_CHANGED`.
- Rebind: `SettingsManager.setBinding(action, [key])` → `profileService.updateSettings({ keybinds })` → emit `KEYBINDS_CHANGED`.
- Volume: `SettingsManager.setVolume(type, pct)` → `profileService.updateSettings({ volumes })` → emit `VOLUME_CHANGED` (ditulis sekali saat slider dilepas).
- Reset: `SettingsManager.resetAll()` + `LanguageManager.setLanguage('en')` → `profileService.resetSettings()`; nama dan highscore tidak berubah.
- Settings dibuka dari MainMenu atau dari Pause (`caller` menentukan tujuan tombol kembali).

### 6.5 Pause dan keluar ke Main Menu (src/game/scenes/Pause.ts)

- Tombol "Kembali ke Menu Utama" membuka popup konfirmasi `Popup` (`pause.confirm.title` / `pause.confirm.no_run`) dengan aksi `pause.confirm.cancel` dan `pause.confirm.exit` (danger).
- Batal atau ESC menutup popup dan menampilkan kembali menu pause; game tetap paused.
- Keluar menutup popup lalu emit `GameEvents.EXIT_TO_MAIN_MENU`; `Game.handleExitToMainMenu` yang menjalankan `scene.start('MainMenu')`; shutdown `Game` menghentikan `Hud` dan `Pause`.
- Exit dari Pause **tidak** meng-commit high score dan tidak menyentuh `cosmos:run`. High score hanya dikomit di `GameOver` (§6.3). Ini keputusan produk yang disengaja, bukan kekurangan.
- Key `pause.confirm.has_run` dihapus sampai Tahap 3b (checkpoint wave) ada karena `RunService.saveRun()` belum dipanggil di mana pun; body konfirmasi selalu `pause.confirm.no_run`. Key dikembalikan saat checkpoint tersedia.

### 6.6 Import Sukses vs Gagal (src/game/services/backup/BackupService.ts)

```
importProfile(profile)
  ├─ profileService.replaceProfile(profile)
  │     ├─ sukses tulis  → currentProfile = baru
  │     └─ gagal tulis   → rollback ke profil lama, return false
  ├─ false → return false (cosmos:run TIDAK dihapus)
  └─ true  → runService.discardRun() → return true
```

Gagal write tidak pernah menghapus run, sehingga pemain tidak kehilangan checkpoint karena import yang ditolak.

---

## 7. Flag Sesi di Memori

| Flag | Lokasi | Sifat | Konsumen |
|---|---|---|---|
| `storageProblem` | `StorageLayer` | sticky sampai refresh; menyala saat write/remove/probe gagal | `SaveApi.getBootState`, `consumeStorageWarning`, `shouldSuggestBackup`, `saveApi.storageProblem` |
| `recovered` | `ProfileService.recoveredFlag` | sekali konsumsi | `SaveApi.getBootState` → banner Boot |
| `storageWarningConsumed` | `SaveApi` | sekali per sesi | `MainMenu` |
| `backupSuggested` | `SaveApi` | sekali per sesi | `GameOver` |
| `lastCommitWasRecord` | `SaveApi` | hasil `commitHighScore` terakhir | `shouldSuggestBackup` |

Karena flag disimpan di memori, refresh halaman mereset semuanya kecuali isi storage.

---

## 8. Referensi API

### `src/game/services/storage/StorageLayer.ts`

| Method | Nilai balik | Efek samping |
|---|---|---|
| `read(key)` | `{status:'ok',data}` / `{status:'empty'}` / `{status:'corrupt',raw}` | tidak ada |
| `write(key, value)` | `boolean` | set `storageProblem` bila serialisasi/setItem gagal |
| `remove(key)` | `boolean` | set `storageProblem` bila gagal |
| `copyRawToBackup(key, raw)` | `boolean` | menulis `key + ':corrupt'`; set `storageProblem` bila gagal |
| `probe()` | `boolean` | tulis/baca/hapus `cosmos:probe`; set `storageProblem` bila gagal |
| `get storageProblem` | `boolean` | tidak ada |

### `src/game/services/profile/ProfileService.ts`

| Method | Nilai balik | Efek samping |
|---|---|---|
| `load()` | `'existing' \| 'missing' \| 'recovered'` | baca sekali lalu cache; copy corrupt, hapus run, tulis ulang profil hasil repair, set `recoveredFlag` |
| `consumeRecoveredFlag()` | `boolean` | menghapus flag setelah dibaca |
| `getLoadStatus()` | `ProfileLoadStatus` | tidak ada |
| `replaceProfile(profile)` | `boolean` | tulis profil; rollback ke profil lama bila tulis gagal |
| `getProfile()` | `Profile \| null` | salinan (clone settings) |
| `getSettings()` | `ProfileSettings` | salinan; sebelum profil ada memakai pending settings |
| `updateSettings(patch)` | `boolean` | update memori; tulis profil bila profil sudah ada |
| `resetSettings()` | `void` | `updateSettings(DEFAULT_SETTINGS)` |
| `createProfile(name)` | `boolean` | validasi nama; tulis profil; **return true walau write gagal** |
| `commitHighScore(score)` | `boolean` | true bila skor > rekor; tulis profil; **return true walau write gagal** |
| `deleteProfile()` | `void` | hapus `cosmos:profile` + `cosmos:run`, reset memori |

### `src/game/services/run/RunService.ts`

| Method | Nilai balik | Efek samping |
|---|---|---|
| `saveRun(snapshot)` | `boolean` | validasi dulu; invalid ditolak tanpa menyentuh run lama |
| `loadRun()` | `{status:'empty'} \| {status:'valid',snapshot} \| {status:'invalid',reason}` | invalid → key dihapus + `console.warn` |
| `hasValidRun()` | `boolean` | memakai jalur validasi `loadRun` |
| `consumeRun()` | `RunSnapshot \| null` | hapus `cosmos:run` setelah snapshot valid terbaca |
| `discardRun()` | `void` | hapus `cosmos:run` tanpa membaca |

### `src/game/services/backup/BackupService.ts`

| Method | Nilai balik | Efek samping |
|---|---|---|
| `exportProfile()` | `string \| null` | tidak ada; `null` bila belum ada profil |
| `parseBackupFile(raw)` | `{ok:true,profile} \| {ok:false,reason}` | tidak ada; menolak JSON rusak, bukan objek, marker/versi salah, atau field yang butuh repair |
| `importProfile(profile)` | `boolean` | `replaceProfile` lalu `discardRun`; gagal write = run tetap ada |

### `src/game/services/SaveApi.ts`

| Method | Nilai balik | Efek samping |
|---|---|---|
| `getBootState()` | `BootState` | menghabiskan flag `recovered` |
| `createProfile(name)` | `boolean` | meneruskan ke `profileService` |
| `hasValidRun()` | `boolean` | validasi run (invalid dibuang) |
| `startNewRun()` | `void` | hapus run |
| `continueRun()` | `RunSnapshot \| null` | konsumsi run (hapus key) |
| `discardRun()` | `void` | hapus run |
| `commitHighScore(score)` | `boolean` | catat `lastCommitWasRecord` |
| `shouldSuggestBackup()` | `boolean` | set `backupSuggested` saat true |
| `consumeStorageWarning()` | `boolean` | set `storageWarningConsumed` saat true |
| `get storageProblem` | `boolean` | tidak ada |

---

## 9. Batasan / Known Gaps

| Gap | Dampak |
|---|---|
| **Tahap 3b belum ada** | Tidak ada checkpoint saat wave clear, tidak ada restore wave. `Game.init(data)` belum dipakai; `Game` selalu mulai dari awal. |
| `continueRun()` hasilnya diabaikan MainMenu | Snapshot dibaca dan dihapus, tetapi skor/nyawa/inventory tidak dipulihkan (menunggu 3b). |
| `commitHighScore` return `true` walau write gagal | Rekor tercapai = true. Kegagalan persistensi harus dibaca dari `storageProblem` (dipakai untuk saran backup). |
| `createProfile` return `true` walau write gagal | Profil tetap hidup di memori (S02), tetapi hilang saat refresh. |
| Profil hanya dibuat lewat popup nama di Boot | Tidak ada pembuatan/ganti profil dari MainMenu. |
| UI popup: art final belum | Komponen popup resmi `Popup` (`src/game/ui/Popup.ts`) sudah dipakai semua scene; yang tersisa menunggu adalah art final dan Tahap 3b (checkpoint wave). |
| `cosmos:profile:corrupt` tidak pernah dibersihkan | Key yang sama ditimpa tiap kejadian corrupt; hanya untuk diagnosis, tidak pernah dibaca balik |
| Key bahasa lama `combo-cosmos.language` tidak dibaca | Sengaja: settings hanya dari profil. |

---

## 10. Referensi

- Plan save system (keputusan per tahap): `plans/save-system/save-system-plan.md` dan `plans/save-system/1#-storage-layer.md` … `8#-logic-4-6-placeholder-ui.md`
- Daftar skenario uji + status eksekusi: `issues/1#-daftar-revisi.md`
- Prosedur uji manual: `docs/testing-save.md`
- Panduan UI/pesan untuk desainer: `docs/save-ui-wiring.md`
- Kontrak bahasa: `docs/language.md`
- Kontrak settings/keybind/volume: `docs/settings-system.md`
