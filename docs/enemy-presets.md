# Preset Enemy (SpawnManager / WaveManager)

Dokumen ini mendefinisikan preset paket spawn musuh untuk dipakai oleh `SpawnManager` (1 channel = 1 sesi). Tujuannya: kombinasi enemy konsisten, mudah di-tuning, dan siap dipakai WaveManager.

Referensi implementasi saat ini:
- `src/game/systems/enemy/SpawnManager.ts` (pemilihan paket berbobot)
- `src/game/systems/enemy/EnemyManager.ts` (param spawn Grunt/Tier 2)
- `src/game/scenes/Game.ts` (`startWave1Test()` sebagai contoh pemakaian)

## Model

- 1 paket = 1 definisi enemy (1 spawn / 1 formasi), bukan grup banyak jenis.
- Tiap channel punya daftar paket + bobot (`weight`, default 1). Tiap tick spawn memilih 1 paket secara acak berbobot.
- Disarankan 2 channel paralel dengan `durationSec` sama: channel Grunt dan channel Tier 2 (interval/paket berbeda).

## Tetap vs Adaptif

| Parameter | Sifat | Catatan |
|---|---|---|
| Aim Grunt (`down`/`targeted`) | Tetap | 50/50 |
| Speed Grunt (90/140/220) | Tetap | Rata |
| Formasi Grunt (`single`/`wall`/`stream`) | Tetap | 75/12.5/12.5 |
| Count formasi `wall`/`stream` (3/5) | Tetap | Count 3 lebih besar dari count 5 |
| Jenis Tier 2 | Tetap | `machineGun`/`sharpshooter`/`missileCruiser` rata |
| Lama fase | Adaptif | Naik per wave, cap 90 detik |
| Interval spawn Grunt | Adaptif | Makin sulit = interval makin kecil, cap range maks ~1 detik |
| Interval spawn Tier 2 | Adaptif | Makin sulit = interval makin kecil, cap range maks ~3 detik |
| Spread tembakan Tier 2 (1/3/5) | Adaptif | Awal dominan 1, wave lanjut 3/5 naik |

## Batas Atas (Cap Kesulitan)

- Lama fase maksimal: `90` detik.
- Grunt interval: nilai maksimum rentang interval = `~1.0` detik (contoh fase tersulit: `0.1 - 1.0`).
- Tier 2 interval: nilai maksimum rentang interval = `~3.0` detik (contoh fase tersulit: `1.0 - 3.0`).
- Floor probabilitas spread saat tersulit:
  - MG/missile: spread 1 = `10%`, spread 3 = `40%`, spread 5 = `50%`.
  - Sharpshooter (tanpa spread 5): spread 1 = `10%`, spread 3 = `90%`.

> Catatan: "interval maksimal" di sini berarti batas atas nilai interval (spawn lebih sering), bukan spawn lebih jarang.

## Preset Grunt

### Dimensi

- `aimMode`: `down` | `targeted`
- `moveSpeed`: `90` | `140` | `220`
- `formasi`: `single` | `wall` | `stream`
- `count`: `3` | `5` (hanya untuk `wall`/`stream`)

### Distribusi bobot

- `single` = 75%
- `wall` = 12.5% (count 3 lebih besar dari count 5)
- `stream` = 12.5% (count 3 lebih besar dari count 5)

Rasio count dalam `wall`/`stream`: `count 3 : count 5 = 2 : 1` (66.7% / 33.3%).

Total 30 kombinasi (5 varian formasi-count × 2 aim × 3 speed). Bobot paket:
- `single`: bobot `18` per kombinasi (6 kombinasi = 108)
- `wall-3`: bobot `2` per kombinasi (6 kombinasi = 12)
- `wall-5`: bobot `1` per kombinasi (6 kombinasi = 6)
- `stream-3`: bobot `2` per kombinasi (6 kombinasi = 12)
- `stream-5`: bobot `1` per kombinasi (6 kombinasi = 6)

Total bobot = 144. Hasil: single 75%, wall 12.5% (3: 8.33%, 5: 4.17%), stream 12.5% (3: 8.33%, 5: 4.17%).

### Daftar paket (bentuk SpawnManager)

```ts
export const GRUNT_SPAWN_PRESETS = [
  // single (75%)
  { kind: 'grunt', weight: 18, params: { aimMode: 'down',     moveSpeed: 90,  formasi: 'single' } },
  { kind: 'grunt', weight: 18, params: { aimMode: 'down',     moveSpeed: 140, formasi: 'single' } },
  { kind: 'grunt', weight: 18, params: { aimMode: 'down',     moveSpeed: 220, formasi: 'single' } },
  { kind: 'grunt', weight: 18, params: { aimMode: 'targeted', moveSpeed: 90,  formasi: 'single' } },
  { kind: 'grunt', weight: 18, params: { aimMode: 'targeted', moveSpeed: 140, formasi: 'single' } },
  { kind: 'grunt', weight: 18, params: { aimMode: 'targeted', moveSpeed: 220, formasi: 'single' } },

  // wall count 3 (8.33%)
  { kind: 'grunt', weight: 2, params: { aimMode: 'down',     moveSpeed: 90,  formasi: 'wall', count: 3 } },
  { kind: 'grunt', weight: 2, params: { aimMode: 'down',     moveSpeed: 140, formasi: 'wall', count: 3 } },
  { kind: 'grunt', weight: 2, params: { aimMode: 'down',     moveSpeed: 220, formasi: 'wall', count: 3 } },
  { kind: 'grunt', weight: 2, params: { aimMode: 'targeted', moveSpeed: 90,  formasi: 'wall', count: 3 } },
  { kind: 'grunt', weight: 2, params: { aimMode: 'targeted', moveSpeed: 140, formasi: 'wall', count: 3 } },
  { kind: 'grunt', weight: 2, params: { aimMode: 'targeted', moveSpeed: 220, formasi: 'wall', count: 3 } },

  // wall count 5 (4.17%)
  { kind: 'grunt', weight: 1, params: { aimMode: 'down',     moveSpeed: 90,  formasi: 'wall', count: 5 } },
  { kind: 'grunt', weight: 1, params: { aimMode: 'down',     moveSpeed: 140, formasi: 'wall', count: 5 } },
  { kind: 'grunt', weight: 1, params: { aimMode: 'down',     moveSpeed: 220, formasi: 'wall', count: 5 } },
  { kind: 'grunt', weight: 1, params: { aimMode: 'targeted', moveSpeed: 90,  formasi: 'wall', count: 5 } },
  { kind: 'grunt', weight: 1, params: { aimMode: 'targeted', moveSpeed: 140, formasi: 'wall', count: 5 } },
  { kind: 'grunt', weight: 1, params: { aimMode: 'targeted', moveSpeed: 220, formasi: 'wall', count: 5 } },

  // stream count 3 (8.33%)
  { kind: 'grunt', weight: 2, params: { aimMode: 'down',     moveSpeed: 90,  formasi: 'stream', count: 3 } },
  { kind: 'grunt', weight: 2, params: { aimMode: 'down',     moveSpeed: 140, formasi: 'stream', count: 3 } },
  { kind: 'grunt', weight: 2, params: { aimMode: 'down',     moveSpeed: 220, formasi: 'stream', count: 3 } },
  { kind: 'grunt', weight: 2, params: { aimMode: 'targeted', moveSpeed: 90,  formasi: 'stream', count: 3 } },
  { kind: 'grunt', weight: 2, params: { aimMode: 'targeted', moveSpeed: 140, formasi: 'stream', count: 3 } },
  { kind: 'grunt', weight: 2, params: { aimMode: 'targeted', moveSpeed: 220, formasi: 'stream', count: 3 } },

  // stream count 5 (4.17%)
  { kind: 'grunt', weight: 1, params: { aimMode: 'down',     moveSpeed: 90,  formasi: 'stream', count: 5 } },
  { kind: 'grunt', weight: 1, params: { aimMode: 'down',     moveSpeed: 140, formasi: 'stream', count: 5 } },
  { kind: 'grunt', weight: 1, params: { aimMode: 'down',     moveSpeed: 220, formasi: 'stream', count: 5 } },
  { kind: 'grunt', weight: 1, params: { aimMode: 'targeted', moveSpeed: 90,  formasi: 'stream', count: 5 } },
  { kind: 'grunt', weight: 1, params: { aimMode: 'targeted', moveSpeed: 140, formasi: 'stream', count: 5 } },
  { kind: 'grunt', weight: 1, params: { aimMode: 'targeted', moveSpeed: 220, formasi: 'stream', count: 5 } },
] as const;
```

## Preset Tier 2

### Dimensi

- Jenis: `machineGun` | `sharpshooter` | `missileCruiser` (rata)
- Spread:
  - `machineGun.bulletsPerWave`: 1, 3, 5
  - `sharpshooter.bulletsPerVolley`: 1, 3 (tanpa 5)
  - `missileCruiser.missilesPerSalvo`: 1, 3, 5

### Distribusi spread (adaptif)

Spread tidak fixed; WaveManager menggeser bobot per wave.

Contoh distribusi (persen per jenis):

| Fase | MG/missile spread 1 | MG/missile spread 3 | MG/missile spread 5 | SS spread 1 | SS spread 3 |
|---|---:|---:|---:|---:|---:|
| Awal (mudah) | 80 | 15 | 5 | 85 | 15 |
| Menengah | 45 | 35 | 20 | 50 | 50 |
| Sulit | 20 | 40 | 40 | 20 | 80 |
| Cap (tersulit) | 10 | 40 | 50 | 10 | 90 |

Catatan:
- Angka awal/menengah/sulit adalah contoh tuning; yang jadi batas keras adalah cap tersulit.
- Sharpshooter tidak punya spread 5.

### Daftar paket dasar (spread 1/3/5)

Bobot di bawah ini *setara* (untuk referensi); saat runtime WaveManager sebaiknya memilih set/bobot sesuai fase.

```ts
export const TIER2_SPAWN_PRESETS = [
  { kind: 'machineGun',     weight: 1, params: { bulletsPerWave: 1,   burstDurationMs: 900 } },
  { kind: 'machineGun',     weight: 1, params: { bulletsPerWave: 3,   burstDurationMs: 900 } },
  { kind: 'machineGun',     weight: 1, params: { bulletsPerWave: 5,   burstDurationMs: 900 } },

  { kind: 'sharpshooter',   weight: 1, params: { bulletsPerVolley: 1 } },
  { kind: 'sharpshooter',   weight: 1, params: { bulletsPerVolley: 3 } },

  { kind: 'missileCruiser', weight: 1, params: { missilesPerSalvo: 1, burstDurationMs: 250 } },
  { kind: 'missileCruiser', weight: 1, params: { missilesPerSalvo: 3, burstDurationMs: 250 } },
  { kind: 'missileCruiser', weight: 1, params: { missilesPerSalvo: 5, burstDurationMs: 250 } },
] as const;
```

Untuk fase adaptif, gunakan varian bobot (contoh cap tersulit):

```ts
export const TIER2_SPAWN_PRESETS_HARDEST = [
  // MG total 100 (1:10, 3:40, 5:50)
  { kind: 'machineGun',     weight: 10, params: { bulletsPerWave: 1,   burstDurationMs: 900 } },
  { kind: 'machineGun',     weight: 40, params: { bulletsPerWave: 3,   burstDurationMs: 900 } },
  { kind: 'machineGun',     weight: 50, params: { bulletsPerWave: 5,   burstDurationMs: 900 } },

  // Sharpshooter total 100 (1:10, 3:90)
  { kind: 'sharpshooter',   weight: 10, params: { bulletsPerVolley: 1 } },
  { kind: 'sharpshooter',   weight: 90, params: { bulletsPerVolley: 3 } },

  // Missile total 100 (1:10, 3:40, 5:50)
  { kind: 'missileCruiser', weight: 10, params: { missilesPerSalvo: 1, burstDurationMs: 250 } },
  { kind: 'missileCruiser', weight: 40, params: { missilesPerSalvo: 3, burstDurationMs: 250 } },
  { kind: 'missileCruiser', weight: 50, params: { missilesPerSalvo: 5, burstDurationMs: 250 } },
] as const;
```

## Progresi Per Wave (contoh linear, cap wave 15)

Aturan:
- Wave 1-2: Tier 2 belum muncul.
- Wave 3: Tier 2 mulai muncul.
- Wave 15: mencapai cap (nilai tersulit). Wave 16+ memakai nilai cap yang sama.
- Interpolasi linear dari wave 3 ke wave 15 untuk spread Tier 2, dan dari wave 1 ke wave 15 untuk durasi/interval Grunt.

### Durasi fase dan interval spawn

| Wave | Durasi (s) | Grunt interval (min-max s) | Tier 2 interval (min-max s) |
|---:|---:|---:|---:|
| 1 | 30 | 2.00 - 4.00 | - |
| 2 | 34 | 1.86 - 3.79 | - |
| 3 | 39 | 1.73 - 3.57 | 8.0 - 10.0 |
| 4 | 43 | 1.59 - 3.36 | 7.4 - 9.4 |
| 5 | 47 | 1.46 - 3.14 | 6.8 - 8.8 |
| 6 | 51 | 1.32 - 2.93 | 6.2 - 8.2 |
| 7 | 56 | 1.19 - 2.71 | 5.7 - 7.7 |
| 8 | 60 | 1.05 - 2.50 | 5.1 - 7.1 |
| 9 | 64 | 0.91 - 2.29 | 4.5 - 6.5 |
| 10 | 69 | 0.78 - 2.07 | 3.9 - 5.9 |
| 11 | 73 | 0.64 - 1.86 | 3.3 - 5.3 |
| 12 | 77 | 0.51 - 1.64 | 2.8 - 4.8 |
| 13 | 81 | 0.37 - 1.43 | 2.2 - 4.2 |
| 14 | 86 | 0.24 - 1.21 | 1.6 - 3.6 |
| 15 | 90 | 0.10 - 1.00 | 1.0 - 3.0 |
| 16+ | 90 | 0.10 - 1.00 | 1.0 - 3.0 |

### Probabilitas spread Tier 2

| Wave | MG/Missile spread 1 | MG/Missile spread 3 | MG/Missile spread 5 | SS spread 1 | SS spread 3 |
|---:|---:|---:|---:|---:|---:|
| 1 | - | - | - | - | - |
| 2 | - | - | - | - | - |
| 3 | 80% | 15% | 5% | 85% | 15% |
| 4 | 74% | 17% | 9% | 79% | 21% |
| 5 | 68% | 20% | 12% | 72% | 28% |
| 6 | 62% | 22% | 16% | 66% | 34% |
| 7 | 57% | 23% | 20% | 60% | 40% |
| 8 | 51% | 25% | 24% | 54% | 46% |
| 9 | 45% | 27% | 28% | 48% | 52% |
| 10 | 39% | 30% | 31% | 41% | 59% |
| 11 | 33% | 32% | 35% | 35% | 65% |
| 12 | 28% | 33% | 39% | 29% | 71% |
| 13 | 22% | 36% | 42% | 22% | 78% |
| 14 | 16% | 38% | 46% | 16% | 84% |
| 15 | 10% | 40% | 50% | 10% | 90% |
| 16+ | 10% | 40% | 50% | 10% | 90% |

## Catatan Implementasi

- WaveManager nanti mengontrol fase dan memanggil `SpawnManager.startSession()` per channel dengan preset/bobot fase terkait.
- Preset Grunt bisa dipakai langsung (fixed). Preset Tier 2 sebaiknya dipilih/di-weight oleh fase (adaptif).
- Jika preset dipindah ke kode, taruh sebagai data murni di `src/game/config/` (tanpa logic/runtime state/UI text) dan tetap sinkron dengan dokumen ini.
