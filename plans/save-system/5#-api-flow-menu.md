# Tahap 4 — API Flow Menu

**Status:** LOGIC SIAP, UI NUNGGU (2026-11-29)
**Dependensi:** [2#-validator-dan-profile-service.md](./2#-validator-dan-profile-service.md), [3#-run-service.md](./3#-run-service.md), menu UI teman
**Plan induk:** [save-system-plan.md](./save-system-plan.md)
**Tahap berikutnya:** [6#-integrasi-settings.md](./6#-integrasi-settings.md) · [7#-backup-profil.md](./7#-backup-profil.md)

## Ringkasan

Fungsi tipis yang dipanggil UI supaya UI tidak pernah menyentuh `localStorage` atau storage layer langsung. Sisi logika saja; komponen UI dikerjakan orang lain.

## Kontrak rinci

- `bootState` — hasil load profile (ada / belum ada / belum ada karena rusak), flag "profile dipulihkan" yang bisa dikonsumsi sekali, dan flag `storageProblem`.
- `hasValidRun()` — menentukan popup Lanjut / Mulai baru.
- `startNewRun()` (`discardRun`) dan `continueRun()` (`consumeRun`).
- Pemicu warning storage: UI cukup membaca flag `storageProblem` di awal untuk menampilkan "progres tidak akan tersimpan" sekali.
- Saran backup: fungsi `shouldSuggestBackup()` bernilai `true` hanya kalau (a) `commitHighScore` terakhir mengembalikan rekor baru, (b) `storageProblem` menyala, (c) saran belum ditampilkan sesi ini. Flag "sudah disaranin" hanya di memori, dan fungsi menandai dirinya sendiri setelah menjawab `true`.

## Perkiraan file yang dibuat/disentuh

- `src/game/services/SaveApi.ts` (atau `services/menu/MenuSaveApi.ts`) — facade tipis di atas profile service + run service.
- `src/game/scenes/Boot.ts` — panggil probe + `load()` lalu ekspos `bootState` (scene sudah ada).
- `src/game/scenes/MainMenu.ts` — konsumsi `bootState` / `hasValidRun` (scene sudah ada).
- `src/game/scenes/GameOver.ts` — konsumsi saran backup (scene sudah ada).
- `docs/struktur-file.md` — tambah entri file facade.

## Checklist verifikasi

- [ ] UI bisa menentukan popup nama vs menu Start hanya dari `bootState`.
- [ ] Penanda "profile dipulihkan" hanya benar sekali, lalu hilang.
- [ ] "Lanjut" memanggil `consumeRun`, run hilang sebelum gameplay dimulai.
- [ ] "Mulai baru" memanggil `discardRun`.
- [ ] `shouldSuggestBackup()` hanya `true` saat rekor baru + `storageProblem` + belum pernah sesi ini.

## Catatan

- Tidak ada pembuatan komponen UI di tahap ini.
- `Boot.ts`, `MainMenu.ts`, `GameOver.ts`, dan `ScoreSystem` sudah ada; yang ditambah hanya pemanggilan API.
- Setelah `load()` selesai, boot memanggil `LanguageManager.init(profile.settings.language)`; pada pra-profile (belum ada profile) bahasa selalu `'en'`. Detail di [6#-integrasi-settings.md](./6#-integrasi-settings.md).
- Status (2026-11-29): logika bisa, UI belum — `ProfileService.loadStatus` masih private, `MainMenu` baru punya Start + Settings (belum ada popup nama / Lanjut / Mulai baru), dan `SaveApi` belum ada.
