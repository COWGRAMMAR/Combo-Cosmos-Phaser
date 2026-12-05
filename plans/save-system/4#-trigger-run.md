# Tahap 3b — Trigger Run

**Status:** NUNGGU — belum ada `WaveManager`/nomor wave
**Dependensi:** definisi final "wave clear" (sistem musuh teman), [3#-run-service.md](./3#-run-service.md)
**Plan induk:** [save-system-plan.md](./save-system-plan.md)
**Tahap berikutnya:** [5#-api-flow-menu.md](./5#-api-flow-menu.md)

## Ringkasan

Menghubungkan run service ke alur game: kapan checkpoint ditulis, bagaimana "Lanjut" masuk ulang ke wave tersimpan, dan urutan saat kalah.

## Kontrak rinci

- Checkpoint hanya ditulis saat wave clear, SETELAH bonus clear dihitung dan nomor wave dinaikkan. Isi snapshot: wave berikutnya, score, `lives` (dari `Player.lives`), inventory saat itu.
- Guard anti-trigger ganda: satu wave clear tidak boleh menulis berkali-kali.
- Tidak ada penulisan di tengah wave, saat pause, atau saat `visibilitychange`.
- Pilih "Lanjut": `consumeRun()` lalu mulai dari AWAL wave tersimpan lewat jalur spawn yang sama dengan wave biasa. Combo mulai dari awal, efek bertimer tidak ada, posisi pemain pakai posisi spawn standar awal wave. Tidak ada logika posisi di sistem save.
- Pilih "Mulai baru": `discardRun()` lalu run baru dari wave 1.
- Kalah: kalau score > highScore, `commitHighScore` dulu, BARU `discardRun` (urutan wajib, dua write terpisah).
- Belum ada checkpoint sebelum wave pertama di-clear.

## Perkiraan file yang dibuat/disentuh

- `src/game/scenes/Game.ts` — hook wave clear → checkpoint, dan alur kalah (commitHighScore lalu discardRun).
- `src/game/systems/wave/WaveManager.ts` (atau padanan dari pemilik sistem musuh) — sumber nomor wave dan event wave clear. Belum ada di repo.
- `src/game/services/run/RunService.ts` — dipakai, tidak diubah kontraknya.
- `docs/struktur-file.md` — perbarui bila file wave baru dibuat.

## Checklist verifikasi

- [ ] Urutan kalah terbukti: highscore tertulis sebelum run dihapus.
- [ ] Keluar di tengah wave, lalu Start memunculkan opsi Lanjut dari checkpoint terakhir.
- [ ] Lanjut lalu refresh sebelum clear wave berikutnya → tidak ada run lagi (sekali pakai).
- [ ] Wave clear beruntun tidak menulis checkpoint ganda untuk wave yang sama.

## Catatan

- Tahap ini benar-benar terblokir sampai sistem musuh punya nomor wave dan definisi wave clear. Jangan membuat `WaveManager` di luar lingkup di sini.
- Asumsi nilai yang dipakai tetap dari config, bukan dari session log.
