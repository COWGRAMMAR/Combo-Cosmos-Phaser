# Plan — Sharpshooter statis (Enemy Tipe 2)

## Tujuan

Menambah **Sharpshooter / Sniper** sesuai `plans/enemy/Ide Enemy.md` §1.3 dan
`plans/enemy/Placeholder Enemy.md` (badan lingkaran biru, ukuran Tipe 2).
Tahap ini sengaja **statis seperti MachineGun**: tidak memakai *anchoring node*,
entry/overflow movement, homing missile, atau boss. Yang dibuat:

- badan + turret yang mengarah ke player,
- siklus **Charge → satu voli spread berkecepatan tinggi → Charge**,
- garis bidik putus-putus sebagai telegraph selama charge,
- integrasi ke harness tes enemy supaya bisa di-toggle dan di-reset.

## Keputusan (sudah disetujui)

| Hal | Nilai |
|---|---|
| Cara muncul | `EnemyTestConfig.enemies.sharpshooter.enabled = true`, **aktif bareng MachineGun**, ikut tombol `R` |
| Arah bidik | **Terus mengikuti player** sampai peluru dilepas (sama seperti MachineGun), tidak dikunci di awal charge |
| Indikator charge | **Ya**: garis bidik putus-putus dari muzzle ke player, alpha naik selama charge. Garis aim F1 tetap solid dan **tidak diubah** |
| Pergerakan | Statis, `moveSpeed: 0`, posisi dari config; bukan pool (satu instance seperti MachineGun) |
| Tier | `'elite'` (HP > `ramDamage` shield, memakai rasio nuke elite) |

## Lokasi tuning — `src/game/config/SharpshooterConfig.ts` (baru)

Data murni `as const`, JSDoc Indonesia. Nilai awal usulan (boleh diubah di sini
saja, jangan ditulis di entity):

```ts
tier: 'elite',
maxHp: 100,
bodyRadius: 28,                 // sama dengan Tipe 2 lain
position: {
    x: ScreenConfig.playArea.centerX + 220, // di samping MachineGun
    y: ScreenConfig.playArea.height * 0.3
},
turret: { width: 34, height: 22 },
weapon: {
    chargeDurationMs: 1400,     // jeda persiapan = cooldown voli berikutnya
    bulletsPerVolley: 3,
    spreadAngleDeg: 20,
    bulletSpeed: 520,           // jauh lebih cepat dari MachineGun (220)
    muzzleOffset: 26
},
telegraph: {
    color: 0xffb347,            // hangat, beda dari garis aim debug F1
    alphaFrom: 0.2,
    alphaTo: 0.85,
    lineWidth: 1,
    dashLength: 12,
    gapLength: 10
}
```

## Langkah Implementasi

### 1. Aset placeholder

- `src/game/config/AssetKeys.ts`: tambah `SharpshooterBody: 'sharpshooter-body'`
  dan `SharpshooterTurret: 'sharpshooter-turret'` (JSDoc Indonesia).
- `src/game/config/AssetManifest.ts`: dua entri baru di `placeholders`
  (`source: 'generated'`, `frameCount: 1`).
- `src/game/systems/AssetManager.ts`: konstanta warna + ukuran
  (`SHARPSHOOTER_TEXTURE_SIZE = (SharpshooterConfig.bodyRadius + 4) * 2`,
  warna biru badan, warna turret lebih terang dari `MachineGunTurret`), lalu dua
  resep di `PLACEHOLDER_RECIPES`: lingkaran untuk badan, `fillRect` untuk turret.

Tidak ada file gambar baru; pola mengikuti `MachineGunBody` / `MachineGunTurret`.

### 2. `src/game/entities/enemy/Sharpshooter.ts` (baru)

Meniru struktur `MachineGun.ts`, bukan menyalin logika Grunt:

- `extends Enemy`, `super(..., { team: Team.Enemy, maxHp, moveSpeed: 0,
  bodyRadius }, SharpshooterConfig.tier)`.
- Field: `bulletSpawner: IEnemyBulletSpawner`, `target: ITargetPosition`,
  `turret: Sprite`, `telegraph: Graphics`, `chargeRemainingMs`,
  `aimDirX/aimDirY` (default `0, 1`).
- Konstruktor membuat turret child via `scene.add.sprite`, depth
  `DepthConfig.enemy + 1`, langsung `setActive(false)` + `setVisible(false)`;
  serta `scene.add.graphics()` untuk telegraph pada depth yang sama, awalnya
  `setVisible(false)`.
- `spawn()`: reset timer ke `chargeDurationMs`, arah default, `entityState =
  EnemyState.Active`, `resetForPool(config.position.x, config.position.y)`,
  `syncTurret()`, rotasi 0, sembunyikan telegraph, lalu aktifkan turret.
- `die()`: `super.die()`, nonaktifkan turret, dan sembunyikan telegraph.
- `destroy(fromScene)`: `telegraph.destroy()`, `turret.destroy()`, lalu
  `super.destroy()`.
- `updateEntity(_time, delta)`: guard `active` + `EnemyState.Active`; tiap frame
  `updateAimDirection()` (salin pola MachineGun: arah normalisasi ke target,
  rotasi `Math.atan2(-dirX, dirY)`, pakai arah lama bila target tidak aktif),
  `syncTurret()`, lalu hitung mundur `chargeRemainingMs`;
  saat `<= 0` → `fireVolley()`, reset timer ke `chargeDurationMs`, sembunyikan
  telegraph.
- `fireVolley()`: satu voli saja (tanpa `burstDurationMs`). Hitung `baseAngle =
  atan2(aimDirX, aimDirY)`, `stepRad = spread / (count - 1)`, loop `for` biasa
  dari `0..count` memanggil `bulletSpawner.spawn(x, y, vx, vy)` dengan muzzle
  offset dan `bulletSpeed` dari config. Tidak boleh alokasi array/objek/closure.
- `drawTelegraph(progress)`: `Graphics.clear()` lalu gambar segmen putus-putus
  dari titik muzzle (`aimDir * muzzleOffset`) searah bidik sampai ke player,
  `lineStyle` dengan alpha `lerp(alphaFrom, alphaTo, progress)`; loop `for`
  biasa tanpa alokasi. `clearTelegraph()` mengosongkan + menyembunyikan graphics
  saat voli dilepas, `die()`, dan `destroy()`. Garis F1 tidak disentuh.

Catatan: tidak ada event baru. Kematian tetap lewat `Enemy.onDeath()` →
`GameEvents.ENEMY_KILLED` → `Game` (skor + ledakan), dan `Game.resetRun()` tidak
perlu tahu tentang instance ini karena `EnemyTestRunner.start()` mengurusnya.

### 3. `src/game/config/EnemyTestConfig.ts`

Tambah `sharpshooter: { enabled: true }` di dalam `enemies` (di bawah
`machineGun`). Tidak ada perubahan `resetKey`/`resetKeyEnabled`.

### 4. `src/game/systems/enemy/EnemyTestRunner.ts`

- Field + parameter konstruktor ketiga `sharpshooter: Sharpshooter` (import
  **type-only**).
- Di `start()`: cabang `enabled → sharpshooter.spawn()`, else
  `sharpshooter.die()`, mengikuti pola `machineGun`. Pastikan kedua-duanya bisa
  aktif bersamaan; saat `EnemyTestConfig.enabled === false`, keduanya `die()`.
- `update()` tidak diubah: turret dan timer berjalan lewat `preUpdate()` entity.

### 5. `src/game/scenes/Game.ts` (assembler saja)

- Import `Sharpshooter` + `SharpshooterConfig` + `AssetKeys.Sharpshooter*`;
  field `private sharpshooter?: Sharpshooter;`.
- Buat instance tepat setelah `machineGun` dibuat (sekitar baris 295) dengan
  `AssetManager.resolve(...)`, `this.enemyBullets`, `this.player`; daftarkan ke
  `this.enemies` seperti machine gun.
- Teruskan instance ke `new EnemyTestRunner(grunts, machineGun, sharpshooter)`.
- `shutdown()`: `this.sharpshooter?.destroy()` + set `undefined`, bersebelahan
  dengan `machineGun` (baris ~838). `resetRun()` tidak perlu ditambah.
- Opsional (disarankan): perluas `DebugTools.renderEnemyAim()` dengan parameter
  opsional `sharpshooter` agar garis bidik sniper ikut F1; pakai array/argumen
  tetap, **jangan** membuat array tiap frame. Jika diambil, Update
  `DebugConfig.graphics` untuk style garis keduanya dan panggil dari
  `Game.renderDebug()`.

### 6. Dokumentasi

- `docs/struktur-file.md`: daftarkan `entities/enemy/Sharpshooter.ts` dan
  `config/SharpshooterConfig.ts`.
- `plans/enemy/Ide Enemy.md` dan `Placeholder Enemy.md` sudah menyebut
  Sharpshooter — tidak perlu diubah.
- Tidak ada string yang dilihat pemain, jadi **tidak ada key bahasa baru** dan
  `lang:check` tidak relevan.

## Verifikasi

1. `bun x tsc --noEmit` lalu `bun run build` (lang:check tidak perlu).
2. Browser (`bun run dev`), tekan `R` untuk memulai ulang:
   - MachineGun **dan** Sharpshooter muncul berdampingan; turret keduanya
     mengikuti player saat player bergerak.
   - Garis putus-putus hangat muncul dari muzzle ke player selama ~1,4 detik,
     alpha naik, lalu hilang tepat saat voli dilepas.
   - Voli terdiri dari 3 peluru menyebar ~20° dan jauh lebih cepat dari peluru
     MachineGun; arah mengincar posisi player pada saat tembakan.
   - Sharpshooter ditembak mati → satu ledakan, skor/combo naik sekali; panel
     HUD tetap memakai `HudDataProvider` seperti biasa.
   - Nuke menyisakan 25% HP (elite), tabrakan shield tidak membunuhnya.
   - `R` mengembalikan posisi, timer charge, dan menyembunyikan telegraph; pause
     → resume tidak membuat voli ganda.
   - F1 tetap menampilkan garis solid hijau/biru dari tengah turret ke player,
     berdampingan dengan garis telegraph putus-putus; toggle F1 tidak
     menghilangkan telegraph.
3. Regresi: matikan `machineGun`/`sharpshooter` di `EnemyTestConfig` satu per
   satu → enemy lain tetap normal; formasi Grunt, laser, F2/F3 tidak berubah.

## Batasan tahap ini

Node anchoring (6 titik), booking/overflow, *hold time*, misil penjejak, dan
turret boss **tidak** dibuat sekarang. Semua itu akan memakai config dan runner
terpisah di fase berikutnya; jangan menyisipkan logika tersebut ke
`Sharpshooter.ts` sekarang.
