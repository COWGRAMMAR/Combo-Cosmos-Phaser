# Tahap 3b — Trigger Run

**Status:** SELESAI (2026-12) — diimplementasi
**Dependensi:** `WaveManager`/nomor wave (sudah ada), [3#-run-service.md](./3#-run-service.md)
**Plan induk:** [save-system-plan.md](./save-system-plan.md)
**Tahap berikutnya:** [5#-api-flow-menu.md](./5#-api-flow-menu.md)

## Ringkasan

Menghubungkan run service ke alur game: kapan checkpoint ditulis, bagaimana "Lanjut" masuk ulang ke wave tersimpan, dan urutan saat kalah.

## Kontrak / implementasi

- Checkpoint ditulis saat `WAVE_CLEARED` (spawn selesai + arena bersih), lewat `Game.handleWaveCleared()`.
- Isi snapshot: `version`, `wave` (wave berikutnya), `score` (sudah termasuk bonus clear), `lives`, `lanes` (jalur senjata), `inventory` slot.
- Guard anti-trigger ganda ada di `WaveManager` (emit `WAVE_CLEARED` sekali per transisi clear).
- Tidak ada penulisan di tengah wave/pause/visibilitychange (hanya event wave clear).
- Pilih "Lanjut": `SaveApi.continueRun()` (consume/hapus snapshot) lalu `scene.start('Game', { continueSnapshot })`; `Game.applyContinueSnapshot()` restore score/lives/lanes/inventory dan mulai dari wave tersimpan via `WaveManager.startAt()`.
- Pilih "Mulai baru": `SaveApi.startNewRun()` (discard run) lalu start Game biasa.
- Game Over: `commitHighScore(score)` dulu, baru `discardRun()` (urutan wajib).
- ESC exit ke main menu: tidak commit high score, tidak simpan checkpoint baru, tidak hapus run.
- Belum ada checkpoint sebelum wave pertama di-clear.

## File terkait

- `src/game/scenes/Game.ts` — hook `WAVE_CLEARED`, build/save snapshot, restore continue, guard `gameOverPending`.
- `src/game/systems/enemy/WaveManager.ts` — nomor wave, state clear, `startAt()`, emit `WAVE_CLEARED`.
- `src/game/services/SaveApi.ts` — facade `saveRun/continueRun/discardRun/commitHighScore`.
- `src/game/services/run/RunService.ts` — dipakai, kontrak tidak diubah.

## Checklist verifikasi

- [x] Urutan kalah: high score di-commit sebelum run dihapus.
- [x] Wave clear menulis checkpoint sekali (guard WaveManager).
- [x] Lanjut memakai snapshot lalu snapshot dikonsumsi (sekali pakai).
- [x] ESC exit tidak menyentuh run.
- [ ] Verifikasi manual end-to-end di browser tetap disarankan setelah perubahan besar.

## Catatan

- `lanes` ditambahkan ke snapshot run (v2) agar jumlah jalur senjata ikut bertahan saat continue; buff aktif berdurasi tetap tidak disimpan.
