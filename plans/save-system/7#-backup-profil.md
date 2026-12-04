# Tahap 6 — Backup Profil (Export / Import)

**Status:** LOGIC SELESAI + UI PLACEHOLDER (2026-12-01)
**Dependensi:** [2#-validator-dan-profile-service.md](./2#-validator-dan-profile-service.md)
**Plan induk:** [save-system-plan.md](./save-system-plan.md)
**Tahap sebelumnya:** [6#-integrasi-settings.md](./6#-integrasi-settings.md) (tahap 5)

## Ringkasan

Export dan import profil di atas profile service. Satu tombol permanen di menu profil → popup pilih Export / Import. Di UI pakai kata "backup profil", bukan "progress".

## Kontrak rinci

**Export**
- Sumber data = profile valid di MEMORI (bukan string mentah `localStorage`). Harus tetap berfungsi walau `storageProblem` menyala.
- Isi file: penanda format `"cosmos backup"`, `version`, `name`, `highScore`, `settings`. Run tidak ikut.
- Output berupa file yang diunduh lewat browser (tidak butuh `localStorage`).
- Popup konfirmasi export menjelaskan isi yang di-backup.

**Import**
- Jalankan file lewat validator profile yang sama dengan load. Tolak TOTAL kalau: JSON tidak bisa di-parse, penanda format tidak ada, `version` tidak sama, atau validator melakukan perbaikan apa pun (satu field salah = tolak). Field asing diabaikan, bukan alasan menolak.
- Satu pesan error untuk semua penolakan: "File backup tidak valid". Jangan bedakan alasannya.
- Sebelum menimpa, sediakan data untuk konfirmasi: nama dan highscore dari file vs profile aktif.
- Setelah dikonfirmasi: ganti SELURUH profile di memori dan storage, dan hapus run (satu profil = satu pemilik run).
- Kalau write gagal (storage bermasalah), kembalikan kegagalan supaya UI memberi tahu player; jangan dianggap sukses.

**Saran backup**
- Hanya kalau `storageProblem` menyala, di layar game over saat highscore baru, sekali per sesi (flag di memori).
- Berupa satu baris + tombol, bukan popup pemblokir.
- Fungsi penentu disediakan tahap [5#-api-flow-menu.md](./5#-api-flow-menu.md).

## Perkiraan file yang dibuat/disentuh

- `src/game/services/backup/BackupTypes.ts` — bentuk file backup + hasil.
- `src/game/services/backup/BackupService.ts` — `exportProfile()`, `parseBackupFile()`, `importProfile()`.
- `src/game/scenes/MainMenu.ts` — tombol menu profil + popup pilihan Export/Import (wiring UI bisa menyusul).
- `docs/struktur-file.md` — tambah entri folder `services/backup/`.

## Checklist verifikasi

- [x] Export lalu import menghasilkan profile identik.
- [x] File corrupt/acak/versi beda/ada field salah ditolak dengan satu pesan.
- [x] Import menghapus run.
- [x] Export tetap bisa saat storage diblokir.
- [x] Write gagal saat import mengembalikan kegagalan, bukan sukses palsu.

## Catatan

- Jangan memakai string mentah `localStorage` sebagai sumber export; sumbernya profile di memori.

## Catatan status (2026-12-01)

- Logika selesai: `src/game/services/backup/{BackupTypes,BackupService}.ts`. `exportProfile` membaca profil di memori, `parseBackupFile` menolak total bila marker/versi salah atau validator melakukan repair, `importProfile` memakai `profileService.replaceProfile` lalu `runService.discardRun`.
- UI placeholder selesai di `MainMenu`: tombol `save.button.backup` → popup Export/Import, import lewat file picker + `FileReader`, konfirmasi menampilkan data file vs profil aktif. Tombol backup juga muncul di saran `GameOver`.
- UI final (menu profil permanen) menunggu menu teman.
