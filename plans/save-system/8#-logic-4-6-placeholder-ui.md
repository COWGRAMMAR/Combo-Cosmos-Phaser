# Tahap 4 + 6 — Logic Selesai + UI Placeholder

> **Catatan (2026-12-05):** `ui/PlaceholderPopup.ts` sudah di-rename menjadi `ui/Popup.ts` di Plan 14. Nama file lama di dokumen ini dibiarkan sebagai catatan historis.

**Tanggal:** 2026-12-01
**Plan induk:** [save-system-plan.md](./save-system-plan.md)
**Terkait:** [5#-api-flow-menu.md](./5#-api-flow-menu.md), [7#-backup-profil.md](./7#-backup-profil.md)

## Ringkasan

Menyelesaikan logic Tahap 4 (API flow menu) dan Tahap 6 (backup profil), lalu memasang UI placeholder minimal supaya alur bisa dicoba di browser. Tahap 3b (checkpoint wave) tetap NUNGGU karena belum ada `WaveManager`/nomor wave. `src/game/scenes/Game.ts` tidak disentuh.

## Bagian A — Logic

- `ProfileService.getLoadStatus()` dan `ProfileService.replaceProfile(profile)` ditambahkan; `replaceProfile` meng-clone settings pemanggil dan tidak menyentuh `pendingSettings`.
- `src/game/services/SaveApi.ts` — facade tipis: `getBootState`, `createProfile`, `hasValidRun`, `startNewRun`, `continueRun`, `discardRun`, `commitHighScore`, `shouldSuggestBackup`, `consumeStorageWarning`, `storageProblem`. State sesi di sini hanya flag saran backup dan warning storage.
- Folder `src/game/services/backup/`:
  - `BackupTypes.ts` — `BACKUP_MARKER`, `BackupFile`, `BackupParseResult`.
  - `BackupService.ts` — `exportProfile` (dari profil di memori), `parseBackupFile` (JSON + marker + versi + validator; repair = tolak total), `importProfile` (replace profile lalu discard run; write gagal tidak menghapus run).

## Bagian B — UI Placeholder

- `config/PopupConfig.ts` — seluruh angka visual popup (panel, warna, offset, font, `nameMaxLength` 16, depth).
- `ui/PlaceholderPopup.ts` — container panel generik: judul, baris body opsional, input opsional (printable/Backspace/Enter), tombol aksi via callback. Listener keyboard dilepas saat `destroy()` dan `shutdown`. Tidak mengimpor SaveApi/run/profile service.
- `ui/downloadTextFile.ts` — unduh teks lewat Blob + anchor + revokeObjectURL.
- `Boot.ts` — probe + load profile, init bahasa/volume, background + kamera desain, `boot.recovered` info, popup nama bila belum ada profil (`createProfile`), lalu `Preloader`.
- `MainMenu.ts` — Start cek `hasValidRun()` → popup Lanjut/Mulai baru; warning storage sekali; tombol backup → popup Export/Import dengan file picker + konfirmasi data file vs profil aktif.
- `GameOver.ts` — `saveApi.commitHighScore(score)` lalu `saveApi.discardRun()`; saran backup satu baris + tombol export (klik tombol tidak memicu kembali ke menu).

## Bagian C — Dokumentasi

- `docs/struktur-file.md` diperbarui (file baru + catatan status save/highscore).
- `plans/save-system/save-system-plan.md` status tahap diperbarui.
- Catatan status di `5#-api-flow-menu.md` dan `7#-backup-profil.md` diperbarui.
- `AGENTS.md` session log diganti ke 2026-12-01.

## Daftar file

Dibuat: `services/SaveApi.ts`, `services/backup/BackupTypes.ts`, `services/backup/BackupService.ts`, `config/PopupConfig.ts`, `ui/PlaceholderPopup.ts`, `ui/downloadTextFile.ts`, file plan ini.

Diubah: `services/profile/ProfileService.ts`, `scenes/Boot.ts`, `scenes/MainMenu.ts`, `scenes/GameOver.ts`, `config/language/en.json`, `config/language/id.json`, `docs/struktur-file.md`, `plans/save-system/save-system-plan.md`, `plans/save-system/5#-api-flow-menu.md`, `plans/save-system/7#-backup-profil.md`, `AGENTS.md`.

## Checklist verifikasi

- [x] `node "node_modules\typescript\bin\tsc" --noEmit` sukses.
- [x] `node scripts\check-language-keys.mjs` sukses (61 key per file).
- [x] Browser test manual (scope save/profile/backup yang ada) sudah diuji/lolos sesuai `issues/1#-daftar-revisi.md` (termasuk auto-check + tes lapangan yang tercatat). Sisa manual yang belum dicakup tetap lihat issue; B06 dibiarkan sesuai catatan issue.
- [ ] Restore wave dari snapshot (tahap 3b) — belum (NUNGGU WaveManager/nomor wave/WAVE_CLEARED/`Game.init(data)`).

## Catatan

- `save.popup.import.current` adalah key tambahan (di luar daftar awal) supaya konfirmasi bisa menampilkan profil aktif di baris terpisah dari data file.
- Import tetap memakai file picker HTML; tidak ada drag-and-drop atau penyimpanan path.
