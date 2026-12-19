# Panduan Uji Enemy Statis (Debug)

Dokumen ini untuk uji manual musuh secara statis/terkontrol, tanpa mengandalkan progres wave normal.

## Prasyarat

- Debug default mati (`DebugConfig.enabled = false`).
- Nyalakan debug saat runtime dengan **F1** (master toggle).
- Tombol debug dibaca lewat Phaser `JustDown`, jadi **tidak aktif saat game di-pause**.

## File yang relevan

- `src/game/debug/DebugConfig.ts` — tombol debug, mode, label slot.
- `src/game/debug/EnemyTestConfig.ts` — skenario Grunt (`single|wall|stream|rain`) dan tombol mulai/ulang.
- `src/game/debug/DebugTools.ts` — routing input debug.
- `src/game/systems/enemy/GruntTestRunner.ts` — menjalankan skenario Grunt statis.
- `src/game/scenes/Game.ts` — `startEnemyTest()` (stop wave lalu jalankan runner) dan `spawnTier2()`.
- `src/game/config/GruntConfig.ts` / `src/game/config/enemy/EnemySpawnPresets.ts` / config Tier 2 — tuning parameter.

## Uji Grunt statis

1. Jalankan game (`npm run dev`) dan masuk ke scene Game.
2. Tekan **F1** untuk menyalakan debug.
3. Tekan **`[`** untuk masuk mode **STRESS**.
4. Tekan **`R`** (slot pertama mode stress, `START ENEMY`) untuk mulai/ulang skenario Grunt.
   - Aksi ini memanggil `Game.startEnemyTest()`: wave dihentikan, state dibersihkan, lalu `GruntTestRunner` dijalankan.
5. Untuk ganti skenario, ubah `EnemyTestConfig.scenario` di `src/game/debug/EnemyTestConfig.ts`:
   - `single` — 1 Grunt.
   - `wall` — formasi wall.
   - `stream` — formasi stream (delay bertahap).
   - `rain` — pola berulang sesuai `GruntConfig.rain`.

Catatan: `EnemyTestConfig.enabled` / `resetKeyEnabled` bisa mematikan aksi start enemy.

## Uji Tier 2 statis

Saat debug aktif (F1), tombol spawn Tier 2 langsung tersedia (tidak tergantung mode slot):

- **`I`** — spawn Machine Gun
- **`O`** — spawn Sharpshooter
- **`M`** — spawn Missile Cruiser

Spawn ini memanggil `Game.spawnTier2()` dan menempatkan unit lewat `EnemyManager`/`Tier2SpawnManager`.

## Slot debug lain (berguna saat test)

Mode dipilih dengan tombol mode (hanya satu mode aktif):
- `[` Stress, `]` PowerUp, `\` Score, `;` Panel.

Contoh slot stress (`DebugConfig.unitTestLabels.stress`):
- `R` start/restart enemy test
- `T` stress 1000 peluru
- `Y` stress 3000 peluru
- `U` cycle lanes
- `F` kill player

Mode/slot lain lihat `src/game/debug/DebugConfig.ts`.

## Checklist verifikasi

- [ ] F1 menyalakan/mematikan debug.
- [ ] Mode `[` aktif lalu `R` memulai skenario Grunt yang dipilih.
- [ ] `R` mengulang skenario dari awal (wave runtime berhenti saat test statis).
- [ ] `I/O/M` memunculkan Tier 2 yang sesuai.
- [ ] Tidak ada error saat spawn berulang / setelah musuh mati.
- [ ] Tombol debug tidak memicu aksi saat pause.

## Kapan pakai dokumen ini

- Pakai ini untuk isolasi perilaku musuh/formasi/pool.
- Pakai `docs/panduan-uji-wave.md` untuk uji progresi wave, interval, dan checkpoint runtime.
