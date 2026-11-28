# Tahap 2 — Validator dan Profile Service

**Status:** Bisa sekarang (settings masih placeholder)
**Dependensi:** [1#-storage-layer.md](./1#-storage-layer.md)
**Plan induk:** [save-system-plan.md](./save-system-plan.md)
**Tahap berikutnya:** [3#-run-service.md](./3#-run-service.md) · [5#-api-flow-menu.md](./5#-api-flow-menu.md)

## Ringkasan

Validator profile (fungsi murni) dan profile service yang memegang satu salinan profile valid di memori, dengan storage hanya sebagai efek samping.

## Kontrak rinci

**Bentuk data profile:** `version` (angka), `name` (string), `highScore` (angka), `settings` (object).
Isi `settings` masih placeholder: default didefinisikan di satu tempat, tipe diturunkan dari default, tiap setting punya satu aturan validasi dengan fallback default. Sejak tahap ini default settings **sudah memuat** `language: 'en'` (field lain menyusul dari menu teman). Aturan validasi `language`: harus salah satu nilai `LanguageConfig.supportedLanguages`, jika tidak → fallback `'en'`.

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
  - `createProfile(name)`: setelah write profile sukses, hapus key lama `combo-cosmos.language` (lihat [6#-integrasi-settings.md](./6#-integrasi-settings.md)); urutan write-dulu-baru-hapus wajib.
  - `deleteProfile()`: hapus `cosmos:profile`, `cosmos:run`, dan key lama `combo-cosmos.language` bila masih ada. Pengembalian bahasa ke default ditangani pemanggil, bukan service.

## Batasan

- Tidak ada logika run di sini (kecuali penghapusan key run saat dibutuhkan).
- Tidak ada UI, tidak ada multi-profile.
- Profile service **tidak** memanggil `LanguageManager` (hindari dependensi `services → systems`). Service hanya menyimpan dan mengembalikan nilai `settings.language`; penerapan bahasa dilakukan pemanggil (boot / menu setting).

## Perkiraan file yang dibuat/disentuh

- `src/game/services/profile/ProfileTypes.ts` — bentuk profile + status load.
- `src/game/services/profile/SettingsDefaults.ts` — default settings + tipe turunan + aturan validasi per field.
- `src/game/services/profile/ProfileValidator.ts` — repair per field + aturan nama.
- `src/game/services/profile/ProfileService.ts` — memori, `load`, `createProfile`, `getProfile`, `updateSettings`, `commitHighScore`, `deleteProfile`.
- `docs/struktur-file.md` — tambah entri folder `services/profile/`.

## Checklist verifikasi

- [ ] Profile normal ter-load.
- [ ] Field rusak satu per satu diperbaiki, `warn` muncul per field.
- [ ] Teks bukan JSON → tersalin ke `:corrupt` dan jadi player baru.
- [ ] Profile kosong/corrupt membuang run.
- [ ] `updateSettings` tidak mengubah nama/highscore.
- [ ] `commitHighScore` tidak menulis kalau tidak lebih besar.
- [ ] `deleteProfile` menghapus kedua key.
- [ ] Field `settings.language` rusak/tak didukung → fallback `'en'` + `warn`.

## Catatan

- Versi profile dengan `version` tak dikenal diperlakukan corrupt (asumsi belum final, lihat plan induk bagian 5).
- Isi final settings menunggu menu dari teman; di tahap ini cukup placeholder konsisten.
