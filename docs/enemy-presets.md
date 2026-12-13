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

## Progresi Per Wave (contoh linear, cap wave 30)

Aturan:
- Wave 1-2: Tier 2 belum muncul.
- Wave 3: Tier 2 mulai muncul.
- Wave 30: mencapai cap (nilai tersulit). Wave 31+ memakai nilai cap yang sama.
- Interpolasi linear dari wave 3 ke wave 30 untuk spread Tier 2, dan dari wave 1 ke wave 30 untuk durasi/interval Grunt.

### Durasi fase dan interval spawn

| Wave | Durasi (s) | Grunt interval (min-max s) | Tier 2 interval (min-max s) |
|---:|---:|---:|---:|
| 1 | 30 | 0.50 - 4.00 | - |
| 2 | 32 | 0.49 - 3.90 | - |
| 3 | 34 | 0.47 - 3.79 | 5.0 - 10.0 |
| 4 | 36 | 0.46 - 3.69 | 4.9 - 9.7 |
| 5 | 38 | 0.44 - 3.59 | 4.7 - 9.5 |
| 6 | 40 | 0.43 - 3.48 | 4.6 - 9.2 |
| 7 | 42 | 0.42 - 3.38 | 4.4 - 9.0 |
| 8 | 44 | 0.40 - 3.28 | 4.3 - 8.7 |
| 9 | 47 | 0.39 - 3.17 | 4.1 - 8.4 |
| 10 | 49 | 0.38 - 3.07 | 4.0 - 8.2 |
| 11 | 51 | 0.36 - 2.97 | 3.8 - 7.9 |
| 12 | 53 | 0.35 - 2.86 | 3.7 - 7.7 |
| 13 | 55 | 0.33 - 2.76 | 3.5 - 7.4 |
| 14 | 57 | 0.32 - 2.66 | 3.4 - 7.1 |
| 15 | 59 | 0.31 - 2.55 | 3.2 - 6.9 |
| 16 | 61 | 0.29 - 2.45 | 3.1 - 6.6 |
| 17 | 63 | 0.28 - 2.34 | 2.9 - 6.4 |
| 18 | 65 | 0.27 - 2.24 | 2.8 - 6.1 |
| 19 | 67 | 0.25 - 2.14 | 2.6 - 5.9 |
| 20 | 69 | 0.24 - 2.03 | 2.5 - 5.6 |
| 21 | 71 | 0.22 - 1.93 | 2.3 - 5.3 |
| 22 | 73 | 0.21 - 1.83 | 2.2 - 5.1 |
| 23 | 76 | 0.20 - 1.72 | 2.0 - 4.8 |
| 24 | 78 | 0.18 - 1.62 | 1.9 - 4.6 |
| 25 | 80 | 0.17 - 1.52 | 1.7 - 4.3 |
| 26 | 82 | 0.16 - 1.41 | 1.6 - 4.0 |
| 27 | 84 | 0.14 - 1.31 | 1.4 - 3.8 |
| 28 | 86 | 0.13 - 1.21 | 1.3 - 3.5 |
| 29 | 88 | 0.11 - 1.10 | 1.1 - 3.3 |
| 30 | 90 | 0.10 - 1.00 | 1.0 - 3.0 |
| 31+ | 90 | 0.10 - 1.00 | 1.0 - 3.0 |

### Probabilitas spread Tier 2

| Wave | MG/Missile spread 1 | MG/Missile spread 3 | MG/Missile spread 5 | SS spread 1 | SS spread 3 |
|---:|---:|---:|---:|---:|---:|
| 1 | - | - | - | - | - |
| 2 | - | - | - | - | - |
| 3 | 80% | 15% | 5% | 85% | 15% |
| 4 | 77% | 16% | 7% | 82% | 18% |
| 5 | 75% | 17% | 8% | 79% | 21% |
| 6 | 72% | 18% | 10% | 77% | 23% |
| 7 | 70% | 18% | 12% | 74% | 26% |
| 8 | 67% | 20% | 13% | 71% | 29% |
| 9 | 64% | 21% | 15% | 68% | 32% |
| 10 | 62% | 21% | 17% | 66% | 34% |
| 11 | 59% | 23% | 18% | 63% | 37% |
| 12 | 57% | 23% | 20% | 60% | 40% |
| 13 | 54% | 24% | 22% | 57% | 43% |
| 14 | 51% | 26% | 23% | 54% | 46% |
| 15 | 49% | 26% | 25% | 52% | 48% |
| 16 | 46% | 27% | 27% | 49% | 51% |
| 17 | 44% | 28% | 28% | 46% | 54% |
| 18 | 41% | 29% | 30% | 43% | 57% |
| 19 | 39% | 29% | 32% | 41% | 59% |
| 20 | 36% | 31% | 33% | 38% | 62% |
| 21 | 33% | 32% | 35% | 35% | 65% |
| 22 | 31% | 32% | 37% | 32% | 68% |
| 23 | 28% | 34% | 38% | 29% | 71% |
| 24 | 26% | 34% | 40% | 27% | 73% |
| 25 | 23% | 35% | 42% | 24% | 76% |
| 26 | 20% | 37% | 43% | 21% | 79% |
| 27 | 18% | 37% | 45% | 18% | 82% |
| 28 | 15% | 38% | 47% | 16% | 84% |
| 29 | 13% | 39% | 48% | 13% | 87% |
| 30 | 10% | 40% | 50% | 10% | 90% |
| 31+ | 10% | 40% | 50% | 10% | 90% |

## Catatan Implementasi

- WaveManager nanti mengontrol fase dan memanggil `SpawnManager.startSession()` per channel dengan preset/bobot fase terkait.
- Preset Grunt bisa dipakai langsung (fixed). Preset Tier 2 sebaiknya dipilih/di-weight oleh fase (adaptif).
- Jika preset dipindah ke kode, taruh sebagai data murni di `src/game/config/` (tanpa logic/runtime state/UI text) dan tetap sinkron dengan dokumen ini.
