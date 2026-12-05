# Sistem Save/Persistence — Combo-Cosmos

## Keputusan final (2026-11-27)

Keputusan berikut mengikat semua tahap dan menggantikan angka/asumsi dari session log lama di `AGENTS.md` (log dianggap basi).

1. **Nyawa, bukan HP.** Snapshot run menyimpan `lives` (nyawa). Sumber: getter `Player.lives`, `PlayerConfig.lives` (3), `PlayerConfig.maxLives` (5). Validasi: integer 1..`PlayerConfig.maxLives` (checkpoint hanya terjadi saat wave clear, pemain masih hidup).
2. **ID power-up kanonik = `PowerUpBuffType`** (`src/game/systems/power-ups/PowerUpBuffType.ts`), string stabil: `'atk-speed' | 'shield' | 'laser' | 'nuke' | 'lane' | 'life'`. Enum duplikat `types/PowerUpType.ts` sudah diselaraskan menjadi `Nuke = 'nuke'` (final). ID = string, bukan index array.
3. **Whitelist inventory:** hanya tipe Slotted yang sah di slot: `atk-speed`, `shield`, `laser`, `nuke`. `lane` dan `life` adalah AutoPickup dan TIDAK pernah masuk slot; validator run harus menolaknya walau nilainya ada di enum.
4. **slotCount dari config**, bukan hardcode: `PowerUpConfig.item.slotCount` = 3.
5. **Batas stack dari config:** `PowerUpConfig.item.maxStackPerSlot` → `atk-speed` 3, `shield` 2, `laser` 2, `nuke` 1.
6. **Config file otoritatif.** Jangan menyalin angka dari session log `AGENTS.md` (mis. nilai spawn/movement sudah berubah).
7. **Bahasa: final Opsi B.** Bahasa pindah ke `profile.settings.language`; `LanguageManager` jadi eksekutor tanpa akses `localStorage`. Pra-profile selalu `'en'`; key lama `combo-cosmos.language` tidak dibaca, tidak ditulis, dan tidak dihapus — dibiarkan mati. Detail kontrak di [6#-integrasi-settings.md](./6#-integrasi-settings.md), subbagian "Keputusan final — Bahasa".
8. **Kondisi kode saat ini (2026-12-05):** belum ada `WaveManager`/nomor wave (tahap trigger-run tetap NUNGGU). `Boot.ts`, `MainMenu.ts`, `GameOver.ts`, dan `ScoreSystem` sudah ada. Folder `src/game/services/` sudah ada (storage/profile/run/backup). `docs/struktur-file.md` wajib diperbarui setiap file baru dibuat.

### File per tahap

| Tahap | File | Status |
|---|---|---|
| 1 | [1#-storage-layer.md](./1#-storage-layer.md) | SELESAI |
| 2 | [2#-validator-dan-profile-service.md](./2#-validator-dan-profile-service.md) | SELESAI (2026-11-28) |
| 3a | [3#-run-service.md](./3#-run-service.md) | SELESAI (2026-11-29) |
| 3b | [4#-trigger-run.md](./4#-trigger-run.md) | NUNGGU (2026-11-29) |
| 4 | [5#-api-flow-menu.md](./5#-api-flow-menu.md) | LOGIC SELESAI + UI PLACEHOLDER (2026-12-01) |
| 5 | [6#-integrasi-settings.md](./6#-integrasi-settings.md) | SELESAI (2026-11-28) |
| 6 | [7#-backup-profil.md](./7#-backup-profil.md) | LOGIC SELESAI + UI PLACEHOLDER (2026-12-01) |

## 1. Ringkasan keputusan

**Akun**
- 1 profile lokal. Belum ada profile → popup nama. Nama: trim spasi, tidak boleh kosong, maks 16 karakter, karakter bebas.
- Multi-profile dan leaderboard tidak ada. "Hapus profil" menghapus nama, highscore, settings, dan run (satu fungsi, dua key), lalu popup nama muncul lagi.
- Persisten tidak 100% (clear data browser, incognito, Safari bersihin data lama). Diterima.

**Storage**
- localStorage, 2 key: `cosmos:profile` (version, name, highScore, settings) dan `cosmos:run` (version + snapshot).
- Satu layer generik: baca / tulis / hapus per key, semua try/catch. Tulis dan hapus mengembalikan sukses/gagal. Baca punya 3 status: ok, empty, corrupt.
- Hasil JSON.parse tidak dipercaya, selalu divalidasi.
- Profile: repair per field (field valid dipertahankan, rusak diganti default, NaN/Infinity ditolak, console.warn tiap perbaikan). Parse gagal atau bukan object → salin teks mentah ke `cosmos:profile:corrupt`, perlakukan seperti player baru.
- Run: tidak di-repair. Invalid atau beda versi = dibuang seluruhnya. Tidak ada migrasi.
- Tambah field baru tidak perlu bump version (default mengisi).
- Flag `storageProblem` menyala kalau probe saat boot gagal atau ada write/remove yang gagal.

**Settings** (menu teman sudah masuk 2026-11-28; integrasi menyusul)
- Default di satu tempat, tipe diturunkan dari default, tiap setting punya satu aturan validasi dengan fallback default.
- Keybind pakai nama tombol Phaser (`UP`, `ONE`, `SPACE`, ...) hasil `normalizeKeyName`; `event.code` rencana jangka panjang. Resolusi deferred (scale saat ini `Scale.RESIZE`).
- Semua perubahan lewat satu fungsi `updateSettings`; menu tidak menyentuh localStorage. Setting otomatis tersimpan tanpa konfirmasi (slider: tulis sekali saat dilepas; keybind: tulis setelah binding selesai). `SettingsManager` sudah jadi adapter tanpa state; persistensi lewat `profileService`.
- `language` disimpan di `settings`; pra-profile selalu `'en'`, key lama `combo-cosmos.language` tidak dibaca/ditulis/dihapus, dibiarkan mati (lihat [6#-integrasi-settings.md](./6#-integrasi-settings.md)).
- Reset settings = mengganti field `settings` saja dengan default lewat fungsi yang sama, tidak menyentuh nama/highscore.

**Run state**
- Yang disimpan: nomor wave BERIKUTNYA, score, lives (nyawa), inventory (3 slot berurutan; tiap slot kosong atau berisi ID power-up string + jumlah stack). Slot kosong tetap disimpan sebagai kosong.
- Tidak disimpan: peluru, enemy, timer, combo, efek bertimer, posisi pemain.
- Satu checkpoint, ditulis saat wave clear (setelah bonus clear dihitung dan wave dinaikkan, ada guard anti-trigger ganda). Tidak ada save saat pause, di tengah wave, atau visibilitychange.
- Run sekali pakai: pilih "Lanjut" → run dihapus saat itu juga.
- Validasi run: jumlah slot sesuai config, ID dikenal dan termasuk whitelist Slotted, stack 1 sampai batas stack item itu.

**Highscore**
- Hanya ditulis dari run yang tamat (kalah). Kalah: kalau score > highScore, tulis highScore dulu, baru hapus run. "Baru" menghapus run tanpa menyentuh highscore.
- Status (2026-12-01): skor sudah dikirim ke `GameOver` dan `saveApi.commitHighScore` dipanggil; profil kini dibuat lewat popup nama di `Boot`, jadi `commitHighScore` aktif dan rekor tersimpan. Setelah commit, `saveApi.discardRun()` dipanggil (urutan highscore dulu, baru run dihapus).

**Flow menu**
- Boot: baca `cosmos:profile`. ok → lanjut. empty → popup nama. corrupt → backup mentah ke `:corrupt`, info "data lama rusak, mulai baru", lalu popup nama. Kalau profile empty/corrupt, `cosmos:run` ikut dibuang.
- Menu utama cuma tombol Start. Ada run valid → popup **Lanjut** / **Mulai baru (run lama dihapus)**. Tidak ada run → langsung run baru.
- localStorage bermasalah: game tetap jalan, warning sekali di awal.

**Backup (export/import)**
- Satu tombol permanen di menu profil → popup pilih Export / Import.
- Sumber export = profile valid di memori (bukan string mentah localStorage), jadi tetap jalan saat storage diblokir. Isi: nama, highscore, settings. Run tidak ikut. Di UI pakai kata "backup profil", bukan "progress".
- Popup konfirmasi export menjelaskan isi yang di-backup.
- Saran backup: hanya kalau `storageProblem` menyala, di layar game over saat highscore baru, sekali per sesi (flag di memori). Berupa satu baris + tombol, bukan popup pemblokir.
- Import: validator yang sama dengan load, tapi ditolak total kalau ada satu field salah. Field asing diabaikan. Satu pesan error: "File backup tidak valid". Konfirmasi menampilkan nama dan highscore file vs profile aktif. Import menimpa seluruh profile dan menghapus run.

## 2. Diagram

### 2a. Layer

```mermaid
flowchart TD
  UI["UI / scene game: menu, game over, HUD"]
  SET["Menu Setting (teman)"]
  subgraph SAVE["Save System"]
    PS["Profile service: memori, updateSettings, commitHighScore, deleteProfile"]
    RS["Run service: checkpoint, load, consume, discard"]
    BK["Backup service: export dan import"]
    VAL["Validator: repair profile, strict run, strict import"]
    ST["Storage layer: read, write, remove, status, flag storageProblem"]
  end
  LS[("localStorage: cosmos:profile, cosmos:run, cosmos:profile:corrupt")]
  UI --> PS
  UI --> RS
  UI --> BK
  SET --> PS
  PS --> VAL
  RS --> VAL
  BK --> VAL
  BK --> PS
  PS --> ST
  RS --> ST
  ST --> LS
```

### 2b. Boot

```mermaid
flowchart TD
  A["Boot"] --> B["Probe storage: tulis, baca, hapus key tes"]
  B -->|gagal| C["flag storageProblem on"]
  B -->|ok| D["Baca cosmos:profile"]
  C --> D
  D --> E{"status"}
  E -->|ok| F{"JSON object valid?"}
  F -->|ya| F2["Repair per field, simpan di memori"]
  F -->|tidak| H
  E -->|corrupt| H["Salin teks mentah ke cosmos:profile:corrupt"]
  H --> H2["Buang cosmos:run"]
  H2 --> I["Info: data lama rusak, mulai baru"]
  I --> J["Popup nama: trim, tidak kosong, maks 16"]
  E -->|empty| G["Buang cosmos:run kalau ada"]
  G --> J
  J --> K["Buat profile baru, tulis ke storage"]
  F2 --> LANG["Init bahasa: profile.settings.language (pra-profile: en)"]
  K --> LANG
  LANG --> L["Menu utama: tombol Start"]
  C -.-> W["Warning sekali: progres tidak akan tersimpan"]
```

### 2c. Siklus run

```mermaid
flowchart TD
  S["Klik Start"] --> Q{"Ada run valid?"}
  Q -->|tidak| N["Run baru dari wave 1"]
  Q -->|ya| P["Popup: Lanjut atau Mulai baru"]
  P -->|Lanjut| C1["Hapus run, mulai dari awal wave tersimpan"]
  P -->|Mulai baru| D1["Hapus run"]
  D1 --> N
  N --> G["Gameplay"]
  C1 --> G
  G -->|"wave clear, setelah bonus dan wave naik"| W["Tulis checkpoint cosmos:run"]
  W --> G
  G -->|kalah| H{"score lebih besar dari highScore?"}
  H -->|ya| H1["Tulis highScore ke profile"]
  H1 --> H2["Hapus run"]
  H -->|tidak| H2
  H2 --> GO["Layar game over"]
  GO -->|"highScore baru, storage bermasalah, belum disaranin sesi ini"| B["Saran Backup profil"]
  G -->|"keluar atau crash"| X["Pakai checkpoint terakhir, progres wave berjalan hilang"]
```

## 3. Tahap implementasi

| Tahap | Isi | Status | Dependensi |
|---|---|---|---|
| 1 | Storage layer generik + flag storageProblem + probe | SELESAI (2026-11-27) | Tidak ada |
| 2 | Validator profile + profile service (memori, nama, highscore, deleteProfile) | SELESAI (2026-11-28) | Tahap 1 |
| 3a | Run service: simpan, baca, validasi, hapus | SELESAI (2026-11-29) | Tahap 1, `PowerUpBuffType` + `PowerUpConfig.item` + `PlayerConfig` + `StorageKeys.RUN` |
| 3b | Trigger: checkpoint saat wave clear, kalah, Lanjut/Baru | NUNGGU (2026-11-29) | `WaveManager`/nomor wave, `WAVE_CLEARED`, `ScoreSystem.onWaveStart()`, `Game.init(data)`, tahap 3a |
| 4 | API flow menu untuk UI (boot state, hasValidRun, warning, saran backup) | LOGIC SELESAI + UI PLACEHOLDER (2026-12-01) | Tahap 2, 3a, menu UI teman |
| 5 | Integrasi settings | SELESAI (2026-11-28) | Tahap 2, PR menu setting |
| 6 | Export / import | LOGIC SELESAI + UI PLACEHOLDER (2026-12-01) | Tahap 2 |

> Catatan (2026-11-29): dependensi 3a sudah final — ID `PowerUpBuffType` (termasuk `nuke`), `slotCount` = 3, `maxStackPerSlot` 3/2/2/1, `lives` = 3 / `maxLives` = 5, `storageLayer` + `StorageKeys.RUN`. 3b menunggu sistem wave: `WAVE_CLEARED` belum pernah di-emit, `ScoreSystem.onWaveStart()` belum dipanggil, dan `Game` belum punya `init(data)`.

## 4. Prompt per tahap

Rincian tiap tahap sudah dipindah ke file terpisah:

- [1#-storage-layer.md](./1#-storage-layer.md) — Tahap 1, storage layer generik.
- [2#-validator-dan-profile-service.md](./2#-validator-dan-profile-service.md) — Tahap 2, validator + profile service.
- [3#-run-service.md](./3#-run-service.md) — Tahap 3a, run service.
- [4#-trigger-run.md](./4#-trigger-run.md) — Tahap 3b, trigger checkpoint/kalah/lanjut.
- [5#-api-flow-menu.md](./5#-api-flow-menu.md) — Tahap 4, API flow menu.
- [6#-integrasi-settings.md](./6#-integrasi-settings.md) — Tahap 5, integrasi settings.
- [7#-backup-profil.md](./7#-backup-profil.md) — Tahap 6, export/import profil.

## 5. Asumsi yang belum final
- Profile di localStorage dengan version tidak dikenal diperlakukan seperti corrupt (backup mentah lalu mulai baru). Ini turunan dari keputusan "tanpa migrasi, project tidak dikembangkan lagi", belum diputuskan eksplisit.
- Flag `storageProblem` bersifat sticky selama sesi (tidak turun lagi walau write berikutnya berhasil).
- Definisi "wave clear" (musuh kroco keluar map dihitung atau tidak) nunggu diskusi dengan teman pemegang sistem musuh.
- Menu sudah masuk; isi final = `language`, `keybinds` (nama Phaser), `volumes`; resolusi deferred.

> Catatan: keputusan bahasa sudah final (Opsi B) — lihat [6#-integrasi-settings.md](./6#-integrasi-settings.md). Bukan lagi asumsi terbuka.
