# Tahap 5 — Integrasi Settings

**Status:** NUNGGU — menunggu PR menu setting dari teman
**Dependensi:** [2#-validator-dan-profile-service.md](./2#-validator-dan-profile-service.md), PR menu setting
**Plan induk:** [save-system-plan.md](./save-system-plan.md)
**Tahap berikutnya:** [7#-backup-profil.md](./7#-backup-profil.md)

## Ringkasan

Menyambungkan menu setting buatan teman ke profile service, tanpa akses `localStorage` di luar storage layer.

## Kontrak rinci

- Menu wajib membaca dan menulis setting hanya lewat `updateSettings` (dan `getProfile` untuk membaca).
- Setting berlaku langsung di memori; penulisan ke storage adalah efek samping.
- Slider volume: tulis saat dilepas, bukan tiap digeser.
- Keybind: tulis setelah binding selesai, bukan saat masuk mode "tekan tombol". Disimpan sebagai `event.code` (string). Validasi memakai daftar action di default: action baru otomatis dapat default, action usang dibuang. Aturan "satu tombol tidak boleh dua action" urusan UI.
- Resolusi: preset, bukan angka mentah (sesuaikan dengan scale mode).
- Tombol reset settings: memanggil versi reset-ke-default dari `updateSettings`; hanya field `settings` yang berubah.
- Lengkapi default dan aturan validasi untuk setiap setting final (volume, keybind, bahasa, resolusi, dan lainnya kalau ada).

## Perkiraan file yang dibuat/disentuh

- `src/game/services/profile/SettingsDefaults.ts` — default + aturan validasi per setting final (sekarang placeholder).
- `src/game/ui/settings/*` — panel/menu setting dari teman, dipasangi pemanggilan `updateSettings` (file milik pekerjaan paralel).
- `src/game/config/InputBindings.ts` — daftar action sebagai dasar validasi keybind (sudah ada).
- `docs/struktur-file.md` — perbarui bila file baru muncul.

## Checklist verifikasi

- [ ] Reset settings tidak mengubah nama/highscore.
- [ ] Field settings rusak diperbaiki per field dengan fallback default.
- [ ] Tidak ada akses `localStorage` di luar storage layer (tanpa pengecualian).
- [ ] Slider menulis sekali saat dilepas; keybind menulis sekali setelah binding.

## Keputusan final — Bahasa (Opsi B, ACC 2026-11-27)

Bahasa pindah sepenuhnya ke `profile.settings.language`. `LanguageManager` menjadi eksekutor tanpa akses storage sendiri: ia hanya mengubah memori, meng-emit `LANGUAGE_CHANGED`, lalu menitipkan persistensi lewat `updateSettings`. Tidak ada pengecualian terhadap aturan "tidak ada akses `localStorage` di luar storage layer".

**Prinsip "pindah kepemilikan":** sebelum profile ada, bahasa milik aplikasi (selalu default); setelah profile ada, bahasa milik profile. Key lama `combo-cosmos.language` bukan sumber data lagi, melainkan sampah yang dibersihkan saat profile dibuat.

**Kontrak per momen:**

| Momen | Perilaku bahasa |
|---|---|
| Boot pra-profile (belum ada `cosmos:profile`, termasuk popup nama) | Selalu `'en'` (`LanguageConfig.defaultLanguage`); key lama **tidak dibaca sama sekali** |
| Profile berhasil dibuat (`createProfile`) | Tulis `profile.settings.language` = bahasa aktif (`'en'`), **lalu hapus** key lama `combo-cosmos.language` |
| Ganti bahasa (menu setting) | Ubah memori + emit `LANGUAGE_CHANGED` + persist lewat `updateSettings({ language })` |
| Reset settings | Kembali ke `'en'` |
| Hapus profil (`deleteProfile`) | Kembali ke `'en'`, key lama ikut dihapus bila masih ada |
| Import backup | Ikut nilai `language` dari file backup |

**Konsekuensi yang diterima:** preferensi `'id'` lama yang tersimpan di key `combo-cosmos.language` akan hilang; pemain lama kembali ke `'en'`. Ini konsekuensi sadar dari pemindahan kepemilikan.

### Aturan teknis wajib

- **Urutan saat `createProfile`:** tulis `cosmos:profile` sukses dulu, baru hapus key lama. Jangan dibalik — kalau write profile gagal, key lama jangan sampai terhapus lebih dulu.
- **Satu penulis:** `setLanguage()` hanya mengubah memori + emit event, lalu memanggil `updateSettings({ language })`. `updateSettings` tidak boleh memanggil `setLanguage` lagi (cegah loop tulis).
- **Validasi ganda:** `updateSettings` menolak kode tak didukung → fallback `'en'`; `LanguageManager.init()` juga memvalidasi nilai yang diberikan.
- **Boot order mengikat:** `probe → load profile → LanguageManager.init(settings.language)`. Teks yang tampil sebelum init memakai `'en'`.
- **`LanguageConfig.storageKey`** (`combo-cosmos.language`) hanya dipakai sebagai key lama untuk dibersihkan; rename menjadi `legacyStorageKey` dan hapus setelah versi lama tidak ada di lapangan.
- **Nilai key lama adalah raw string, bukan JSON** → pembersihan pakai `removeItem` langsung, jangan lewat `read()` storage layer (yang memakai `JSON.parse` dan akan menganggapnya corrupt).

### Tambahan checklist verifikasi

- [ ] Sebelum profile ada, semua teks berbahasa `'en'` walau key lama berisi `'id'`.
- [ ] `createProfile` menulis `settings.language` dan menghapus key lama setelah write profile sukses.
- [ ] Reset settings dan hapus profil mengembalikan bahasa ke `'en'`.
- [ ] `LanguageManager` tidak lagi mengakses `localStorage`.

## Catatan

- Tahap ini menunggu menu setting final dari teman; jangan membangun ulang UI-nya di sini.
- Scope Tahap 5 mencakup refactor `LanguageManager`: hapus `readStoredLanguage`/`persistLanguage`, tambah `init(language)`, dan pindahkan jalur persistensi ke profile service (`updateSettings`).
