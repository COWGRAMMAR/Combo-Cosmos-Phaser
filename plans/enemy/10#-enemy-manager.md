# 10# — Enemy Manager (API Spawn + Konfigurasi)

- **Status:** rencana (belum diimplementasi)
- **Tanggal:** 2026-12-12
- **Tujuan:** menyediakan satu pintu masuk (`EnemyManager`) untuk spawn enemy dan query jumlah enemy aktif, dengan parameter spawn yang bisa di-override per panggilan.

## 1. Keputusan yang sudah dikunci

| # | Keputusan |
|---|---|
| 0A | "Missile launcher" = `MissileCruiser` (nama kode tetap `MissileCruiser`/`missileCruiser`). |
| 1A | Class baru `src/game/systems/enemy/EnemyManager.ts` **membungkus** `GruntPool` + `Tier2SpawnManager` (keduanya tetap ada). |
| 2A | API spawn berupa method terpisah: `spawnGrunt(...)`, `spawnMachineGun(...)`, `spawnSharpshooter(...)`, `spawnMissileCruiser(...)`. |
| 3A | Parameter yang tidak diisi memakai default dari config yang sudah ada. |
| 4A | Entity/pool diubah agar nilai bisa **di-override per spawn** (disuntik saat `spawn()`); default tetap dari config. |
| 5A | `spawnGrunt` mendukung formasi `single` / `wall` / `stream` saja (**tanpa `rain`**). Formasi tetap bisa memunculkan banyak unit (perilaku formasi yang ada dipertahankan). |
| 6B | `spawnX` meng-override posisi X; parameter formasi (count/spacing/interval/dll.) juga bisa dikirim saat panggil. Nilai yang tidak dikirim ikut default config. |
| 7A | Ada method konfigurasi: `configureTier2Movement({ selection, tier2PoolSizePerType, entrySpeed, overflowSpeed })`. |
| 8A | `tier2PoolSizePerType` hanya diubah **sebelum game berjalan / saat inisialisasi** (recreate pool diperbolehkan). |
| 9A | Fungsi jumlah musuh mengembalikan **satu angka total** semua enemy aktif (Grunt + MachineGun + Sharpshooter + MissileCruiser). |
| 10B | Wiring `Game.ts` dirapikan agar memakai `EnemyManager` (menggantikan pemakaian langsung `GruntPool`/`Tier2SpawnManager`/alur spawn yang relevan). |

## 2. Ruang lingkup

### Termasuk
- `EnemyManager` sebagai facade untuk spawn Grunt/Tier2, konfigurasi movement Tier2, reset, update, destroy, dan query jumlah enemy aktif.
- Override per-spawn untuk parameter yang diminta user (lihat bagian API).
- Penyesuaian entity/pool/movement agar override dan konfigurasi movement bisa jalan tanpa merusak default config.
- Wiring `Game.ts` + debug (`DebugTools`) ke `EnemyManager`.

### Tidak termasuk (non-goal)
- Sistem wave (`WaveManager`), trigger checkpoint/save, atau emit `WAVE_CLEARED` (lihat `1#-handover-enemy-wave.md`).
- Formasi `rain` (sesuai keputusan 5A; `RainFormation`/`GruntTestRunner` tetap ada, tapi bukan bagian API `spawnGrunt`).
- Spawn posisi/node Tier2 custom di luar yang sudah ada (param Tier2 yang diminta hanya stat/weapon + movement config).
- Mengubah balance default di config.

## 3. API yang ditargetkan

Nama final boleh disesuaikan saat implementasi, tapi kontrak perilakunya harus sama.

```ts
// systems/enemy/EnemyManager.ts (baru)
export interface GruntSpawnParams {
  // stat/weapon
  maxHP?: number;
  moveSpeed?: number;
  aimMode?: GruntAimMode;        // 'down' | 'targeted'
  fireInterval?: number;          // ms, dipetakan ke weapon.fireIntervalMs
  bulletSpeed?: number;
  spawnX?: number;
  // formasi (tanpa 'rain')
  formasi?: 'single' | 'wall' | 'stream';
  // param formasi (opsional, default dari GruntConfig)
  count?: number;
  spacing?: number;
  streamDelayMs?: number;
  moveAngleDeg?: number;
}

export interface MachineGunSpawnParams {
  maxHP?: number;
  aimDurationMs?: number;
  burstDurationMs?: number;
  fireIntervalMs?: number;
  bulletsPerWave?: number;
  spreadAngleDeg?: number;
  bulletSpeed?: number;
  muzzleOffset?: number;
}

export interface MissileCruiserSpawnParams {
  maxHP?: number;                 // (user menulis maxHp; API menerima maxHP secara konsisten)
  aimDurationMs?: number;
  burstDurationMs?: number;
  salvoIntervalMs?: number;
  missilesPerSalvo?: number;
  spreadAngleDeg?: number;
  missileSpeed?: number;
  muzzleOffset?: number;
  homingDurationMs?: number;
  steerRadPerSec?: number;
}

export interface SharpshooterSpawnParams {
  maxHP?: number;
  chargeDurationMs?: number;
  bulletsPerVolley?: number;
  spreadAngleDeg?: number;
  bulletSpeed?: number;
}

export interface Tier2MovementSettings {
  selection?: NodeSelectionStrategy;   // 'nearest' | 'random' | 'left-to-right'
  tier2PoolSizePerType?: number;
  entrySpeed?: number;
  overflowSpeed?: number;
}

export class EnemyManager {
  spawnGrunt(params?: GruntSpawnParams): void;
  spawnMachineGun(params?: MachineGunSpawnParams): boolean;
  spawnSharpshooter(params?: SharpshooterSpawnParams): boolean;
  spawnMissileCruiser(params?: MissileCruiserSpawnParams): boolean;

  configureTier2Movement(settings: Tier2MovementSettings): void;

  /** Total enemy aktif di canvas/play area (Grunt + semua Tier2). */
  getActiveEnemyCount(): number;

  update(deltaMs: number): void;
  reset(): void;
  destroy(): void;

  // getter yang dibutuhkan wiring/debug (minimal): poolGroup grunt, akses tier2 aktif/node manager
}
```

Catatan:
- `spawnGrunt` mengembalikan `void` karena formasi `wall/stream` bisa memunculkan banyak unit / terjadwal; keberhasilan spawn per-unit tetap dibatasi pool (overflow dicatat pool seperti sekarang). (Jika implementasi butuh return, boleh tambah tanpa mengubah perilaku.)
- `spawnMachineGun/Sharpshooter/MissileCruiser` mengembalikan `boolean` seperti `Tier2SpawnManager.spawn()` saat ini.
- Nama parameter mengikuti permintaan user; alias `maxHp` (lowercase p) boleh diterima di level tipe/input bila ingin toleran, tapi satu nama kanonik didokumentasikan.

## 4. Perubahan desain utama

### 4.1 Grunt: override per spawn
Masalah saat ini: `Grunt` membaca `GruntConfig` statis (maxHp, weapon, despawn) dan `Grunt.spawn()` hanya menerima `(x,y,movement)`.

Rencana:
- Tambah tipe opsi override Grunt (mis. `GruntSpawnOverrides` / field di params) berisi: `maxHp`, `aimMode`, `fireIntervalMs`, `bulletSpeed`, `muzzleOffsetY` (default dari config), `moveSpeed` (dipakai saat membentuk `LinearMovement`).
- `Grunt.spawn(...)` menerima override opsional dan menyimpan nilai aktif pada instance (field private). `fire()`/`updateEntity()` membaca field aktif, bukan langsung `GruntConfig.weapon.*`.
- `maxHP` override: butuh cara set max HP per spawn. Opsi minimal: tambah method protected/public terbatas di `BaseEntity`/`Enemy` untuk set maxHp saat reset (mis. `resetForPool(x,y,maxHp?)` atau `setMaxHpForSpawn()`), lalu `resetForPool` memakai nilai itu. Jangan ubah kontrak damage/kill.
- `spawnX`: dipakai oleh manager/formasi sebagai posisi X spawn. Y default `-GruntConfig.spawnMargin` (tetap). `despawnY` tetap pakai config kecuali ada kebutuhan nyata (tidak diminta).

### 4.2 Formasi Grunt (single/wall/stream, tanpa rain)
Masalah saat ini: formasi punya parameter hardcoded dari `GruntConfig` dan `GruntTestRunner` yang memilih formasi.

Rencana:
- Bentuk formasi tetap dipakai (`SingleFormation`, `WallFormation`, `StreamFormation`) agar perilaku spawn tetap konsisten.
- Perluas constructor/start API formasi agar menerima override param (minimal: `spawnX`, `count`, `spacing`, `streamDelayMs`, `moveSpeed`, `moveAngleDeg`). Nilai default = nilai config saat ini.
- `EnemyManager.spawnGrunt()`:
  - `formasi` default `single`.
  - membuat movement dari `moveSpeed`/`moveAngleDeg` efektif.
  - untuk `single`: spawn 1 unit langsung via pool.
  - untuk `wall`: spawn 1 baris langsung (sekali).
  - untuk `stream`: butuh update berjangka (karena ada delay). Manager menyimpan formasi Grunt aktif (atau antrian kecil) dan memajukannya di `update(deltaMs)`.
- Karena 10B merapikan wiring Game.ts, `GruntTestRunner` tetap boleh dipakai untuk debug/test lama, tetapi `Game` harus lewat `EnemyManager` untuk spawn/update/reset enemy. (Pilih satu jalur agar tidak ada dua sumber kebenaran.)

### 4.3 Tier2: override per spawn
Masalah saat ini: Tier2 entity membaca config statis di `fire/update/resetAttackState` dan `spawn()`.

Rencana:
- Tambah tipe override per jenis (sesuai daftar user).
- Simpan override aktif di instance (field). `resetAttackState()` / `updateAttack()` / metode fire memakai nilai efektif (`override ?? Config`).
- `Tier2SpawnManager` menambah method spawn per jenis yang menerima override, meneruskannya ke instance idle: `spawnMachineGun(opts?)`, `spawnSharpshooter(opts?)`, `spawnMissileCruiser(opts?)`.
- `Tier2Enemy.spawn()` / `spawnAt()` perlu menerima override maxHP (dan meneruskan ke reset HP). Posisi spawn tetap mengikuti movement config saat ini.
- Pastikan override tidak bocor ke spawn berikutnya: saat spawn tanpa override, nilai kembali ke default config.

### 4.4 Tier2 movement config (7A, 8A)
Masalah saat ini: `Tier2MovementConfig` `as const` dibaca statis oleh `Tier2SpawnManager`, `AnchoringNodeManager`, `AnchoringMovement`, `Tier2Enemy`.

Rencana:
- Perkenalkan objek settings runtime (mutable) yang dipegang `EnemyManager`/`Tier2SpawnManager`, diinisialisasi dari `Tier2MovementConfig` default.
- `configureTier2Movement()` meng-update settings.
- `selection`: diterapkan ke node manager. Karena node manager saat ini menyimpan selection di constructor, sediakan cara aman (recreate node manager saat idle/reset, atau setter yang hanya dipakai sebelum run/init).
- `entrySpeed`/`overflowSpeed`: `AnchoringMovement` saat ini menghitung overflow velocity di constructor dan membaca entrySpeed/despawnY statis. Perlu refactor kecil agar membaca settings runtime (mis. movement pegang referensi settings). Perhatikan hot loop: jangan alokasi per frame.
- `tier2PoolSizePerType`: hanya init/before run (8A). Jika nilai berubah, `EnemyManager`/`Tier2SpawnManager` melakukan recreate pool:
  - destroy semua instance lama (termasuk turret/telegraph),
  - bersihkan group membership/list,
  - buat pool baru dengan ukuran baru,
  - reset node manager.
  - Ini aman dilakukan saat init/reset, bukan saat wave aktif.
- Karena 10B, `Game` akan memanggil `enemyManager.configureTier2Movement(...)` hanya pada jalur init/reset yang aman (atau expose untuk debug sebelum start).

## 5. "Jumlah musuh yang ada di canvas" (9A)

Tambahkan:
```ts
getActiveEnemyCount(): number
```
Definisi: total enemy aktif saat ini = `grunts.activeCount + tier2 active count`.
- Grunt: dari `GruntPool.activeCount`.
- Tier2: dari `Tier2SpawnManager` (jumlah `getActiveUnits()` aktif; sudah dipertahankan tanpa alokasi).
- Ini menghitung enemy yang `active` (termasuk yang sedang masuk dari atas / overflow selama masih active), sesuai arti praktis "di canvas/gameplay".

(Opsional internal: getter terpisah boleh ada untuk debug, tapi API yang diminta user adalah satu fungsi total.)

## 6. Rencana perubahan file

Urutan implementasi disarankan:

1. **Tambah tipe/API**
   - `src/game/systems/enemy/EnemyManager.ts` (baru) + tipe param/override.
   - (Opsional) `src/game/types/...` hanya jika tipe perlu dibagi lintas layer; jika hanya dipakai systems/entities enemy, simpan dekat manager/entity.

2. **Grunt override + formasi param**
   - `src/game/entities/enemy/Grunt.ts` — terima override saat spawn; pakai nilai efektif untuk weapon/maxHp.
   - `src/game/entities/BaseEntity.ts` / `Enemy.ts` — dukungan maxHp override saat reset pool (minimal, aman).
   - `src/game/systems/enemy/GruntPool.ts` — teruskan override ke `grunt.spawn(...)` (signature spawn pool diperluas).
   - `src/game/systems/enemy/SingleFormation.ts`, `WallFormation.ts`, `StreamFormation.ts` — terima param override formasi.
   - `src/game/systems/enemy/IGruntFormation.ts` (jika perlu penyesuaian tipe) — pastikan kontrak masih sederhana.

3. **Tier2 override + movement settings runtime**
   - `src/game/entities/enemy/movement/AnchoringMovement.ts` — baca settings runtime (entry/overflow/despawn) tanpa alokasi per frame.
   - `src/game/entities/enemy/movement/AnchoringNodeManager.ts` — dukung selection runtime/init yang aman.
   - `src/game/entities/enemy/Tier2Enemy.ts` — spawn menerima/menyimpan konteks movement settings + maxHp override; jangan baca konstanta statis untuk nilai yang dikonfigurasi.
   - `src/game/entities/enemy/MachineGun.ts`, `Sharpshooter.ts`, `MissileCruiser.ts` — simpan weapon override per instance.
   - `src/game/systems/enemy/Tier2SpawnManager.ts` — spawn per jenis dengan override; dukung recreate/configure movement.

4. **Manager + wiring**
   - `src/game/systems/enemy/EnemyManager.ts` — orkestrasi pool/formasi aktif/movement config/count.
   - `src/game/scenes/Game.ts` — ganti pemakaian langsung `GruntPool`/`Tier2SpawnManager`/`GruntTestRunner` dengan `EnemyManager` (sesuai 10B), termasuk reset/update/debug hooks.
   - `src/game/debug/DebugTools.ts` (dan/atau `DebugConfig`) — sesuaikan hook spawn/reset agar lewat manager.

5. **Dokumen**
   - `docs/struktur-file.md` — tambah `EnemyManager.ts` (dan file baru lain bila ada) + perbarui deskripsi jika perlu.
   - `docs/debug-toggles.md` / `docs/panduan-uji-enemy.md` hanya jika perilaku debug berubah nyata.

## 7. Wiring Game.ts (10B) — arah perubahan

- Ganti field `grunts`, `gruntTestRunner`, `tier2SpawnManager` dengan `enemyManager` (atau minimal jadikan manager sumber utama; hindari dua sumber kebenaran).
- Konstruksi `EnemyManager` dengan dependency yang sama (scene, bullet spawner/missile spawner, target/player, enemy group, asset refs).
- `resetRun()`: `enemyManager.reset()`; hapus panggilan reset/spawn terpisah yang duplikat.
- `update()`: `enemyManager.update(delta)` untuk formasi Grunt terjadwal + update Tier2 movement/node timeout.
- Debug:
  - `startEnemyTest` (R mode stress) tetap berfungsi. Pilihan implementasi: manager punya `startDebugScenario()`/`spawnGrunt(...)` yang dipakai debug, atau `GruntTestRunner` diadaptasi untuk memakai manager. Jangan biarkan dua jalur spawn aktif bentrok.
  - spawn Tier2 debug (`I/O/M`) panggil `enemyManager.spawnMachineGun/Sharpshooter/MissileCruiser()`.
- Pastikan `poolGroup` musuh yang dipakai overlap/laser/nuke tetap group yang sama.

## 8. Verifikasi

- `npx tsc --noEmit`
- `npm run build`
- `npm run lang:check` (hanya jika key bahasa berubah; rencana ini tidak menambah key).
- Manual (dev server):
  - Spawn tiap enemy lewat API/debug path baru: Grunt single/wall/stream, MachineGun, Sharpshooter, MissileCruiser muncul normal.
  - Override param terlihat (mis. HP/speed/fire interval/bullet speed berbeda dari default).
  - `getActiveEnemyCount()` naik saat spawn dan turun saat enemy mati/keluar layar.
  - `configureTier2Movement()` (selection/entrySpeed/overflowSpeed/poolSize init) memberi efek sesuai setting.
  - Reset run membersihkan semua enemy aktif/formasi aktif dan tidak ada state bocor.
  - Tidak ada error pause/resume, tidak ada spawn dobel dari dua jalur.

## 9. Risiko / catatan

- **Override maxHP** menyentuh `BaseEntity.resetForPool()`/state HP; harus tetap aman untuk semua entity pooled.
- **Tier2 movement config saat ini static**: refactor ke runtime settings harus menjaga perilaku default identik.
- **Formasi stream** berjalan lintas frame; manager harus punya state formasi aktif dan dibersihkan saat reset/destroy.
- **Urutan dependensi** tetap `scenes -> systems -> entities -> types/utils/config`; manager di `systems/enemy` boleh bergantung pada pool/entity/config, bukan sebaliknya.
- Per AGENTS: jangan pakai `destroy()` untuk pooled object; recreate pool (8A) adalah kasus khusus init/reset dan harus dispose instance lama dengan benar.
