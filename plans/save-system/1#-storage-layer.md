# Tahap 1 — Storage Layer

**Status:** SELESAI (2026-11-27)
**Dependensi:** Tidak ada
**Plan induk:** [save-system-plan.md](./save-system-plan.md)
**Tahap berikutnya:** [2#-validator-dan-profile-service.md](./2#-validator-dan-profile-service.md)

## Ringkasan

Satu layer generik pembungkus `localStorage`. Layer ini tidak tahu apa pun soal profile, run, versi, atau isi data, dan tidak bergantung pada Phaser maupun modul gameplay.

## Kontrak rinci

- Tiga operasi: `read(key)`, `write(key, value)`, `remove(key)`.
- Semua akses `localStorage` dibungkus `try/catch` (penuh, diblokir, atau throw).
- `write`: serialisasi value ke JSON. Mengembalikan sukses/gagal (boolean). Gagal serialisasi = gagal.
- `remove`: mengembalikan sukses/gagal.
- `read`: hasil dengan 3 status:
  - `ok` — data `JSON.parse` bertipe `unknown`, belum divalidasi (layer ini tidak memvalidasi isi).
  - `empty` — key belum ada, atau akses storage melempar error saat baca.
  - `corrupt` — key ada tapi `JSON.parse` gagal; sertakan teks mentahnya.
- Helper menyalin teks mentah ke key backup bersufiks `:corrupt` (hasil sukses/gagal).
- Flag `storageProblem`: boolean di memori, dibaca lewat getter. Menyala permanen selama sesi kalau ada `write`/`remove` gagal atau probe gagal.
- Fungsi probe dipanggil sekali saat boot: tulis key tes, baca balik, cocokkan, hapus. Gagal di langkah mana pun → flag menyala.
- Semua nama key dan sufiks (`cosmos:profile`, `cosmos:run`, `:corrupt`, key probe) didefinisikan di satu tempat sebagai konstanta.

## Batasan

- Tidak ada caching, event, atau versioning di layer ini.
- Helper simulasi gagal/penuh/corrupt untuk testing ditaruh di file debug terisolasi; layer ini tidak boleh bergantung ke file debug.

## Perkiraan file yang dibuat/disentuh

- `src/game/services/storage/StorageKeys.ts` — konstanta key dan sufiks.
- `src/game/services/storage/StorageLayer.ts` — `read`/`write`/`remove`/backup/copy-raw + flag `storageProblem` + `probe()`.
- `src/game/services/storage/types.ts` — union hasil `read` (`ok` / `empty` / `corrupt`).
- `docs/struktur-file.md` — tambah entri folder `services/storage/`.
- Opsional: file debug simulasi storage (terisolasi, tidak diimpor oleh layer).

## Checklist verifikasi

- [x] `write` lalu `read` → status `ok`, data sama.
- [x] Key belum ada → `empty`.
- [x] Isi key diubah jadi teks bukan JSON lewat devtools → `corrupt` beserta teks mentah.
- [x] Storage diblokir/dilempar error → `read` = `empty`, `write` = gagal, flag menyala.
- [x] Probe sukses di kondisi normal dan tidak meninggalkan key sisa.

## Catatan

- Folder `src/game/services/` belum ada; tahap ini yang membuatnya.
- `storageProblem` sticky: tidak turun lagi walau write berikutnya berhasil.
