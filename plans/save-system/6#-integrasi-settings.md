# Tahap 5 — Integrasi Settings

**Status:** SELESAI (2026-11-28) — persistensi settings sudah lewat profile service
**Dependensi:** [2#-validator-dan-profile-service.md](./2#-validator-dan-profile-service.md), PR menu setting (sudah masuk)
**Plan induk:** [save-system-plan.md](./save-system-plan.md)
**Tahap berikutnya:** [7#-backup-profil.md](./7#-backup-profil.md)

## Ringkasan

UI Settings, `SettingsManager`, dan event `InputManager` sudah ada dari PR menu setting teman (2026-11-28). Yang tersisa bukan membangun ulang UI, melainkan memindahkan kepemilikan settings ke `profile.settings` lewat profile service, tanpa akses `localStorage` di luar storage layer. Sampai Tahap 2 selesai, `SettingsManager` masih menyimpan dua key `combo-cosmos.settings.*` untuk sementara.

## Kontrak rinci

- Menu wajib membaca dan menulis setting hanya lewat `updateSettings` (dan `getProfile` untuk membaca).
- Setting berlaku langsung di memori; penulisan ke storage adalah efek samping.
- Slider volume: tulis sekali saat dilepas, bukan tiap digeser (`applyVolume` saat drag, `SettingsManager.setVolume` saat `pointerup`).
- Keybind: tulis setelah binding selesai, bukan saat masuk mode "tekan tombol". Disimpan sebagai nama tombol Phaser (`UP`, `ONE`, `SPACE`, ...) hasil `normalizeKeyName`; `event.code` dicatat sebagai peningkatan jangka panjang, bukan kontrak aktif. Validasi memakai daftar action di default: action baru otomatis dapat default, action usang dibuang. Aturan "satu tombol tidak boleh dua action" ditegakkan di `ProfileValidator`, bukan UI (bentrok ditukar, termasuk `DiscardModifier`).
- Resolusi: preset, bukan angka mentah — **deferred / rencana jangka panjang**. Menu teman tidak menyediakan; scale saat ini memakai `Scale.RESIZE`.
- Tombol reset settings: memanggil versi reset-ke-default dari `updateSettings`; hanya field `settings` yang berubah.
- Default dan aturan validasi setting final: `language`, `keybinds` (nama Phaser), `volumes`. Resolusi tidak termasuk (deferred).

## Perkiraan file yang dibuat/disentuh

- `src/game/services/profile/SettingsDefaults.ts` — default + aturan validasi per setting final (sekarang placeholder).
- `src/game/ui/settings/*` — panel/menu setting dari teman, dipasangi pemanggilan `updateSettings` (file milik pekerjaan paralel).
- `src/game/config/InputBindings.ts` — daftar action sebagai dasar validasi keybind (sudah ada).
- `docs/struktur-file.md` — perbarui bila file baru muncul.

## Checklist verifikasi

- [x] Slider menulis sekali saat dilepas; keybind menulis sekali setelah binding (diperbaiki di Tahap Penyelarasan).
- [x] `LanguageManager` tidak mengakses `localStorage` — SELESAI di Tahap Penyelarasan.
- [x] Reset settings tidak mengubah nama/highscore — `profileService.resetSettings()`.
- [x] Field settings rusak diperbaiki per field dengan fallback default — `ProfileValidator`.
- [x] Tidak ada akses `localStorage` di luar storage layer — `SettingsManager` sudah jadi adapter tanpa state.

## Keputusan final — Bahasa (Opsi B, ACC 2026-11-27; diselaraskan 2026-11-28)

Bahasa pindah sepenuhnya ke `profile.settings.language`. `LanguageManager` menjadi eksekutor tanpa akses storage sendiri: ia hanya mengubah memori, meng-emit `LANGUAGE_CHANGED`, lalu menitipkan persistensi lewat `updateSettings`. Tidak ada pengecualian terhadap aturan "tidak ada akses `localStorage` di luar storage layer".

**Prinsip "pindah kepemilikan":** sebelum profile ada, bahasa milik aplikasi (selalu default); setelah profile ada, bahasa milik profile. Key lama `combo-cosmos.language` **tidak dibaca, tidak ditulis, dan tidak dihapus** — dibiarkan mati di browser. Tidak ada kompatibilitas mundur.

**Kontrak per momen:**

| Momen | Perilaku bahasa |
|---|---|
| Boot pra-profile (belum ada `cosmos:profile`, termasuk popup nama) | Selalu `'en'` (`LanguageConfig.defaultLanguage`); key lama **tidak dibaca sama sekali** |
| Profile berhasil dibuat (`createProfile`) | Tulis `profile.settings.language` = bahasa aktif (`'en'`); key lama dibiarkan apa adanya |
| Ganti bahasa (menu setting) | Ubah memori + emit `LANGUAGE_CHANGED` + persist lewat `updateSettings({ language })` |
| Reset settings | Kembali ke `'en'` |
| Hapus profil (`deleteProfile`) | Kembali ke `'en'`; key lama tidak disentuh |
| Import backup | Ikut nilai `language` dari file backup |

**Konsekuensi yang diterima:** preferensi `'id'` lama yang tersimpan di key `combo-cosmos.language` akan hilang; pemain lama kembali ke `'en'`. Ini konsekuensi sadar dari pemindahan kepemilikan.

### Aturan teknis wajib

- **Satu penulis:** `setLanguage()` hanya mengubah memori + emit event, lalu (di Tahap 2) memanggil `updateSettings({ language })`. `updateSettings` tidak boleh memanggil `setLanguage` lagi (cegah loop tulis).
- **Validasi ganda:** `updateSettings` menolak kode tak didukung → fallback `'en'`; `LanguageManager.init()` juga memvalidasi nilai yang diberikan.
- **Boot order mengikat:** `probe → load profile → LanguageManager.init(settings.language)`. Teks yang tampil sebelum init memakai `'en'`.
- **Tanpa field storage di config:** `LanguageConfig` tidak punya `storageKey` maupun `legacyStorageKey`; tidak ada pembersihan key lama lewat `removeItem` langsung.

### Tambahan checklist verifikasi

- [x] `LanguageManager` tidak lagi mengakses `localStorage` (SELESAI di Tahap Penyelarasan).
- [x] Sebelum profile ada, semua teks berbahasa `'en'` walau key lama berisi `'id'`.
- [x] `createProfile` menulis `settings.language` dan membiarkan key lama apa adanya.
- [x] Reset settings dan hapus profil mengembalikan bahasa ke `'en'` (pemanggil yang memanggil `setLanguage`).

## Catatan

- PR menu setting sudah masuk (2026-11-28); jangan membangun ulang UI-nya di sini.
- Scope Tahap 5 mencakup refactor `LanguageManager`: hapus `readStoredLanguage`/`persistLanguage`, tambah `init(language)`, dan pindahkan jalur persistensi ke profile service (`updateSettings`). Semua sudah selesai: `SettingsManager` kini adapter tanpa state, persistensi lewat `profileService`. UI popup nama/profile tetap belum ada (belum di-wire).
