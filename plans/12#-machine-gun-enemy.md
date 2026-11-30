# Plan #12 — Enemy Tipe 2: Machine Gun (Statis + Aim/Burst)

- **Tanggal:** 2026-11-30
- **Status:** DRAFT — scope disetujui user lewat Q&A, belum diimplementasi
- **Sumber desain:** `plans/enemy/Ide Enemy.md` bagian *Machine Gun / Interceptor (Tipe 2)*
- **Scope:** satu enemy statis, posisi & seluruh angka dari config, siklus Aim → Burst, tampil sebagai badan lingkaran + turret kotak, bisa menerima damage dan memberi skor.

## Keputusan desain (ACC 2026-11-30)

| Hal | Keputusan |
| --- | --- |
| Gerak | **Statis**. Tidak ada entry dari atas, anchoring node, booking, overflow, sway, atau despawn otomatis. |
| Posisi | Tengah play area, **agak ke atas**: `x = ScreenConfig.playArea.centerX`, `y = playArea.height * 0.3`. Bisa diubah lewat config. |
| Arah turret | Default menghadap ke bawah; saat `Aim` turret mengikuti posisi player. |
| Serangan | Siklus **Aim** (kunci arah, belum tembak) → **Burst** (rentetan peluru spread) → Aim lagi. |
| Kemunculan | Auto-spawn dari `Game.create()`, di-spawn ulang di `resetRun()`. Tanpa tombol debug baru. |
| Visual | **Satu entity** `MachineGun extends Enemy`: sprite badan lingkaran + sprite turret kotak sebagai child. |
| Aset | Dua entri `generated` baru di `AssetKeys`/`AssetManifest`, dirender sebagai placeholder di `AssetManager`. |
| Tier & jumlah | `tier: 'elite'`, **satu instance** (belum dibuat pool). |

## Arsitektur

```
MachineGunConfig.ts (data)  ->  AssetManager (placeholder badan + turret)
        |                                   |
        v                                   v
MachineGun.ts (Enemy + state machine) -> this.enemies (group GruntPool)
                                            -> overlap peluru player, tabrakan player, laser, nuke
                                            -> ENEMY_KILLED -> ScoreSystem
```

- `MachineGun` memakai `IEnemyBulletSpawner` dan `ITargetPosition` (kontrak di `types/`), tidak mengimpor `systems/` atau `Player` secara runtime.
- `BaseEntity.preUpdate()` sudah menjalankan `updateEntity(time, delta)` dengan **delta milidetik fixed-step**; tidak perlu menyentuh `Game.update()`.
- `Game` tetap sebagai assembler: membuat instance, menambah ke group, mereset, dan membersihkan.

## Fase 1 — Config & aset placeholder

**File**

| File | Aksi | Isi |
| --- | --- | --- |
| `src/game/config/MachineGunConfig.ts` | baru | data murni `as const` untuk posisi, visual, HP, dan senjata |
| `src/game/config/AssetKeys.ts` | edit | key `MachineGunBody`, `MachineGunTurret` |
| `src/game/config/AssetManifest.ts` | edit | dua entry `source: 'generated'` di `AssetManifest.placeholders` |
| `src/game/systems/AssetManager.ts` | edit | dua `PlaceholderRecipe`: `fillCircle` untuk badan, `fillRect` untuk turret |

**Nilai awal `MachineGunConfig` (boleh disetel saat playtest)**

```ts
tier: 'elite',
maxHp: 120,               // > shield.ramDamage (40) supaya elite tidak mati karena ram
bodyRadius: 28,
position: { x: ScreenConfig.playArea.centerX, y: ScreenConfig.playArea.height * 0.3 },
turret: { width: 34, height: 22, offsetY: 12 },
weapon: {
    aimDurationMs: 900,
    burstDurationMs: 1200,
    fireIntervalMs: 120,
    bulletsPerWave: 5,
    spreadAngleDeg: 40,
    bulletSpeed: 220,
    muzzleOffset: 26
}
```

- Warna placeholder mengikuti pola konstanta yang sudah ada di `AssetManager` (bukan literal di entity).
- Tidak ada teks yang dilihat pemain → tidak ada perubahan `en.json`/`id.json`.

**Acceptance:** tsc bersih; tekstur `MachineGunBody` dan `MachineGunTurret` tercipta via `AssetManager.ensurePlaceholders()` tanpa mengubah aset Grunt.

## Fase 2 — Entity `MachineGun`

**File baru:** `src/game/entities/enemy/MachineGun.ts`

- `extends Enemy`, constructor menerima `(scene, x, y, bodyAsset, turretAsset, bulletSpawner, target)` dan meneruskan `EntityConfig` (`Team.Enemy`, `maxHp`, `moveSpeed: 0`, `bodyRadius`) serta `MachineGunConfig.tier` ke `super`.
- Child sprite turret dibuat sekali di constructor: `scene.add.sprite(x, y + turret.offsetY, turretAsset.texture, turretAsset.frame)`, depth `DepthConfig.enemy + 1`. Child mengikuti posisi badan tiap `updateEntity()`.
- State machine (semua durasi dalam ms, variabel numerik — tanpa objek/closure baru di loop):
  1. `Aim`: hitung arah ke `target` bila `target.active`; rotasi turret `Math.atan2(-dx, dy)` (tekstur diasumsikan menghadap bawah saat rotasi 0). Kurangi `aimRemainingMs`. Belum menembak.
  2. Transisi Aim → Burst: salin arah terakhir ke `lockedDirX/lockedDirY` (arah **dikunci** saat burst mulai), `burstRemainingMs = burstDurationMs`, `fireRemainingMs = 0` (gelombang pertama langsung).
  3. `Burst`: tiap `fireIntervalMs` lepas satu gelombang `bulletsPerWave` peluru menyebar; arah dasar `atan2(lockedDirX, lockedDirY)`, tiap peluru `angle = base + (i - (n-1)/2) * stepRad`, `vx = sin(angle) * speed`, `vy = cos(angle) * speed` (konvensi 0° = ke bawah, sama seperti `Grunt.fire()`). Lewati gelombang bila `target.active === false`.
  4. Habis `burstDurationMs` → kembali ke `Aim` dengan `aimRemainingMs = aimDurationMs`.
- `spawn()`: `resetForPool(config.position.x, config.position.y)` (mengembalikan HP/visibility/body), state `Aim`, timer di-reset, turret ditampilkan. `entityState = EnemyState.Active`.
- `die()` override: memanggil `super.die()` lalu menyembunyikan turret (`setActive(false).setVisible(false)`). Turret **tidak** di-destroy saat mati karena instance dipakai ulang.
- `destroy()` override (atau method `cleanup()`): hancurkan child turret lalu `super.destroy()`. Dipakai hanya saat shutdown scene.
- `onDeath(source)` tidak di-override: memancarkan `GameEvents.ENEMY_KILLED` lewat `scene.events` tepat sekali dengan payload `{x, y, tier, source}`.

**Acceptance:** tsc bersih; tidak ada `forEach`/`map`/`filter`/`getChildren()` di `updateEntity`; tidak ada import ke `systems/` atau scenes; turret tidak tertinggal saat enemy mati atau scene restart.

## Fase 3 — Wiring di `Game`

**File:** `src/game/scenes/Game.ts` (edit saja, sesuai konvensi assembler)

1. Impor `MachineGun`, lalu di `create()` buat instance **setelah** `GruntPool` (butuh `this.enemies`, `this.enemyBullets`, dan `this.player`) dengan `AssetManager.resolve(AssetKeys.MachineGunBody/Turret)`.
2. Daftarkan ke grup yang sama: `this.enemies.add(machineGun, false)` — overlap peluru pemain, tabrakan badan, laser (`PlayerLaser` membaca `Enemy[]`), dan nuke (`PowerUpManager` membaca `Enemy[]`) langsung bekerja tanpa wiring baru.
3. Simpan di field `private machineGun?: MachineGun` dan panggil `this.machineGun?.spawn()` di `resetRun()` (sejajar `gruntTestRunner.start()`).
4. Di `handleShutdown()`: `this.machineGun?.destroy()` (instance statis, bukan pooled — `destroy()` diperbolehkan), lalu `this.machineGun = undefined`, sebelum `this.enemies = undefined`.
5. Tidak mengubah `GruntTestRunner`, `EnemyTestConfig`, `DebugConfig`, `GameEvents`, atau `Game.update()`.

**Acceptance:** tsc + build bersih; `R` mengembalikan posisi, HP, dan siklus tembak ke awal; tidak ada enemy machine gun ganda setelah restart scene.

## Fase 4 — Dokumentasi & verifikasi

**File:** `docs/struktur-file.md` — tambah baris untuk `MachineGunConfig.ts` dan `MachineGun.ts` di tree, sesuai aturan repo.

**Perintah (urutan penting):**

```bash
bun x tsc --noEmit
bun run build
```

`lang:check` **tidak perlu** (tidak ada perubahan teks).

**Checklist manual (dev server):**

1. Enemy muncul di tengah agak atas, badan lingkaran + turret kotak terlihat, turret menghadap ke bawah / ke arah player.
2. Saat Aim, tidak ada peluru musuh baru; turret berputar mengikuti pergerakan player.
3. Saat Burst, peluru keluar menyebar sesuai `bulletsPerWave`/`spreadAngleDeg` dengan jeda `fireIntervalMs`.
4. Peluru player / laser / shield-ram / nuke menimbulkan ledakan + skor (`enemy-killed`), tidak ada double kill karena laser + peluru di frame sama.
5. Shield-ram tidak langsung membunuh enemy (`ramDamage 40 < maxHp 120`).
6. `R`: musuh kembali ke posisi config, HP penuh, siklus Aim lagi; peluru lama dibersihkan.
7. Ganti bahasa (`8`) dan pause/resume: tidak ada error, turret tetap diam saat pause.

## Invariant lintas fase

- Konfigurasi: semua angka (posisi, ukuran, HP, timing, spread, warna) ada di `MachineGunConfig` / konstanta `AssetManager`; tidak ada literal di scene/entity.
- Ketergantungan: `scenes → systems → entities → types/utils/config`; turret child bukan entitas baru dan tidak menambah pool.
- Damage/kill: pakai `takeDamage(source)` dan event `enemy-killed` yang ada; jangan memanggil `ScoreSystem.registerKill()` dari entity/sistem lain.
- Performa: loop tembak memakai `for` biasa, tanpa objek/array/closure baru, dan `delta` dalam milidetik.
- Bahasa: tidak ada `add.text(..., 'literal')`; tidak ada key bahasa baru.
- Commit: hapus file plan ini setelah implementasi selesai (aturan `CONTRIBUTING.md`).

## Di luar scope

- Gerak masuk/anchoring 6 node, booking timeout, overflow, hover sway, atau exit behavior.
- Varian Tipe 2 lain (Sniper, Missile Cruiser) dan modul boss/mothership.
- Wave spawner, formasi, atau penggantian skenario `GruntTestRunner`.
- Pooling machine gun, tombol debug baru, dan homing missile.
- Aim yang terus mengikuti player selama Burst (arah sengaja dikunci di awal Burst; bisa diubah di plan berikutnya).
