# Tahap 3a — Run Service

**Status:** SELESAI (2026-11-29) — diimplementasi
**Dependensi:** [1#-storage-layer.md](./1#-storage-layer.md), `PowerUpBuffType` + `PowerUpConfig.item`
**Plan induk:** [save-system-plan.md](./save-system-plan.md)
**Tahap berikutnya:** [4#-trigger-run.md](./4#-trigger-run.md) (masih NUNGGU sistem wave)

## Ringkasan

Service yang menyimpan dan membaca snapshot run di key `cosmos:run`, memakai storage layer yang ada. Hanya menerima dan mengembalikan data snapshot; pengambilan data dari gameplay dan pemicu checkpoint dikerjakan di tahap 3b. File `RunTypes.ts`, `RunSnapshotValidator.ts`, dan `RunService.ts` sudah ada.

## Kontrak rinci

**Bentuk snapshot:** `version` (angka), `wave` (nomor wave BERIKUTNYA), `score`, `lives` (nyawa), `inventory`.

**Inventory:** tepat `PowerUpConfig.item.slotCount` slot (sekarang 3) berurutan. Tiap slot kosong ATAU berisi `{ id: string stabil, stack: number }`. Slot kosong tetap disimpan sebagai kosong (tidak boleh dipadatkan; urutan identik setelah restore).

**ID power-up:** string stabil dari `PowerUpBuffType` (`'atk-speed' | 'shield' | 'laser' | 'nuke' | 'lane' | 'life'`), bukan index array. Enum duplikat `types/PowerUpType.ts` sudah diselaraskan (`Nuke = 'nuke'`).

**Whitelist slot:** hanya tipe Slotted sah di slot — `atk-speed`, `shield`, `laser`, `nuke`. `lane` dan `life` adalah AutoPickup; validator run WAJIB menolaknya walau nilainya ada di enum.

**Batas stack:** dari `PowerUpConfig.item.maxStackPerSlot` → `atk-speed` 3, `shield` 2, `laser` 2, `nuke` 1. Stack valid 1..batas item itu.

**Operasi:**
- `saveRun(snapshot)` — validasi dulu lalu tulis; mengembalikan sukses/gagal.
- `loadRun()` — hasil salah satu dari "tidak ada" / "valid + snapshot" / "invalid". Invalid (parse gagal, version beda, field salah, jumlah slot bukan `slotCount`, ID tidak dikenal/whitelist gagal, stack di luar batas, `NaN`/`Infinity`, `wave` < 1, `lives` di luar 1..`PlayerConfig.maxLives`) = DIBUANG SELURUHNYA: key dihapus, `console.warn` menyebut alasan. Tanpa repair, tanpa migrasi.
- `hasValidRun()` — untuk UI, memakai jalur validasi yang sama.
- `consumeRun()` — ambil snapshot valid lalu hapus key saat itu juga.
- `discardRun()` — hapus key.

**Tidak disimpan:** peluru, enemy, timer, combo, efek power-up bertimer, posisi pemain.

## Perkiraan file yang dibuat/disentuh

- `src/game/services/run/RunTypes.ts` — bentuk snapshot + hasil load.
- `src/game/services/run/RunSnapshotValidator.ts` — validasi ketat (whitelist, stack, lives, wave).
- `src/game/services/run/RunService.ts` — `saveRun`, `loadRun`, `hasValidRun`, `consumeRun`, `discardRun`.
- `docs/struktur-file.md` — tambah entri folder `services/run/`.

## Checklist verifikasi

- [x] Snapshot valid round-trip persis, termasuk slot kosong di tengah.
- [x] Tiap jenis invalid (version beda, ID tak dikenal, `lane`/`life` di slot, stack di luar batas, `lives` 0 atau > `maxLives`, slot count salah) membuat run dibuang + warn.
- [x] `consumeRun` menghapus key.
- [x] `hasValidRun` konsisten dengan `loadRun`.

## Catatan

- Jangan mengarang ID: bila sumber ID string stabil belum ada, berhenti dan laporkan. Saat ini sumbernya sudah ada (`PowerUpBuffType`).
- Angka di session log `AGENTS.md` tidak dipakai; config file otoritatif.
- Dependensi sudah beres (2026-11-29): `PowerUpBuffType` (ID `'nuke'` final), `PowerUpConfig.item.slotCount` = 3 dan `maxStackPerSlot` 3/2/2/1, `PlayerConfig.lives` = 3 / `maxLives` = 5, `storageLayer` + `StorageKeys.RUN`. Service 3a sudah diimplementasi; yang belum adalah wiring/trigger tahap 3b (wave).
