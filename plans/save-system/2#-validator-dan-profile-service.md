# Tahap 2 — Validator dan Profile Service

**Status:** SELESAI (2026-11-28)
**Dependensi:** [1#-storage-layer.md](./1#-storage-layer.md)
**Plan induk:** [save-system-plan.md](./save-system-plan.md)
**Tahap berikutnya:** [3#-run-service.md](./3#-run-service.md) · [5#-api-flow-menu.md](./5#-api-flow-menu.md)

## Ringkasan

Validator profile (fungsi murni) dan profile service yang memegang satu salinan profile valid di memori, dengan storage hanya sebagai efek samping.

## Kontrak rinci

**Bentuk data profile:** `version` (angka), `name` (string), `highScore` (angka), `settings` (object).
Isi `settings` = `language`, `keybinds`, `volumes`: default didefinisikan di satu tempat (`SettingsDefaults.ts`), tipe diturunkan dari default, tiap setting punya satu aturan validasi dengan fallback default. Sejak tahap ini default settings **sudah memuat** `language: 'en'`. Aturan validasi `language`: harus salah satu nilai `LanguageConfig.supportedLanguages`, jika tidak → fallback `'en'` (tanpa membaca key lama). Resolusi tidak termasuk (deferred).

**Validator profile (murni, tanpa efek samping ke storage):**
- Repair per field: field valid dipertahankan, rusak diganti default. `NaN`/`Infinity` ditolak. `highScore` tidak boleh negatif. `name` divalidasi dengan aturan nama.
- Tiap perbaikan memicu `console.warn` yang menyebut field apa yang diperbaiki.
- Mengembalikan profile bersih + penanda "ada perbaikan".
- Input bukan object (`null`, array, primitif) → tidak valid total (jalur corrupt).
- Field asing diabaikan (dibuang dari hasil).
- `version` tidak dikenal → jalur corrupt (tanpa migrasi).

**Aturan nama (fungsi terpisah, diekspor):** trim spasi ujung, tolak kalau kosong setelah trim, maksimal 16 karakter, karakter lain bebas.

**Profile service:**
- Satu salinan profile valid di memori; semua pembacaan dari memori. Memori diperbarui dulu, kegagalan write hanya menyalakan `storageProblem` tanpa membatalkan perubahan memori.
- `load()` saat boot (setelah probe):
  - `ok` + lolos validator → pakai; hasil repair ditulis balik kalau ada perbaikan.
  - `empty` → tidak ada profile; buang `cosmos:run` kalau ada.
  - `corrupt` atau `ok` tapi tidak valid total → salin teks mentah ke `cosmos:profile:corrupt`, buang `cosmos:run`, tandai "profile dipulihkan" sekali (penanda dikonsumsi UI lalu hilang).
- Status hasil load yang bisa dibaca UI: ada profile / belum ada profile / belum ada karena rusak.
- `createProfile(name)`, `getProfile()`, `updateSettings(...)` (satu-satunya jalan ubah settings; ada versi parsial dan versi reset-ke-default), `commitHighScore(score)` (hanya tulis kalau lebih besar, mengembalikan status rekor baru), `deleteProfile()` (hapus kedua key + kosongkan memori).
  - `createProfile(name)` dan `deleteProfile()`: **tidak ada pembersihan key lama**. Key `combo-cosmos.language` tidak dibaca, tidak ditulis, dan tidak dihapus; tidak ada backward compatibility (lihat [6#-integrasi-settings.md](./6#-integrasi-settings.md)). `deleteProfile()` tetap menghapus `cosmos:profile` dan `cosmos:run`. Pengembalian bahasa ke default ditangani pemanggil, bukan service.

## Batasan

- Tidak ada logika run di sini (kecuali penghapusan key run saat dibutuhkan).
- Tidak ada UI, tidak ada multi-profile.
- Profile service **tidak** memanggil `LanguageManager` (hindari dependensi `services → systems`). Service hanya menyimpan dan mengembalikan nilai `settings.language`; penerapan bahasa dilakukan pemanggil (boot / menu setting).

## Perkiraan file yang dibuat/disentuh

- `src/game/services/profile/ProfileTypes.ts` — bentuk profile + status load.
- `src/game/services/profile/SettingsDefaults.ts` — satu tempat default + tipe turunan + aturan validasi: `language` (sumber `LanguageConfig`), `keybinds` (nama tombol Phaser, sumber `InputBindings`, aturan di-extract dari `SettingsManager.applyStoredBindings`), `volumes` (sumber `SettingsConfig`, aturan di-extract dari `SettingsManager.applyStoredVolumes`). Resolusi **deferred**, tidak masuk `settings`.
- `src/game/services/profile/ProfileValidator.ts` — repair per field + aturan nama.
- `src/game/services/profile/ProfileService.ts` — memori, `load`, `createProfile`, `getProfile`, `updateSettings`, `commitHighScore`, `deleteProfile`.
- `docs/struktur-file.md` — tambah entri folder `services/profile/`.

## Checklist verifikasi

- [x] Profile normal ter-load.
- [x] Field rusak satu per satu diperbaiki, `warn` muncul per field.
- [x] Teks bukan JSON → tersalin ke `:corrupt` dan jadi player baru.
- [x] Profile kosong/corrupt membuang run.
- [x] `updateSettings` tidak mengubah nama/highscore.
- [x] `commitHighScore` tidak menulis kalau tidak lebih besar.
- [x] `deleteProfile` menghapus kedua key.
- [x] Field `settings.language` rusak/tak didukung → fallback `'en'` + `warn`.

## Catatan

- Versi profile dengan `version` tak dikenal diperlakukan corrupt (asumsi belum final, lihat plan induk bagian 5).
- Isi final settings sudah tetap: `language`, `keybinds` (nama Phaser), `volumes`; resolusi deferred. Menu setting teman sudah masuk (2026-11-28), jangan dibangun ulang di sini.

## Catatan status (2026-11-29)

- `createProfile` dan `deleteProfile` punya **0 pemanggil** di kode saat ini — profil tidak pernah dibuat.
- Akibatnya `commitHighScore` selalu mengembalikan `false`: alur high score (skor → `GameOver` → `commitHighScore`) belum aktif.
- `createProfile` menulis `highScore: 0`, jadi memakainya untuk ganti nama akan **menghapus rekor**. Rename butuh fungsi terpisah yang mengubah `name` saja (belum ada).
- Ini masalah wiring UI/menu (Tahap 4), bukan validator.
