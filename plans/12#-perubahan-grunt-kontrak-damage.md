# Plan — Perubahan Grunt untuk Kontrak Damage & Kill

- **Tanggal:** 2026-11-27
- **Status:** Siap dikerjakan; bagian Cow ada di `plans/11#-kontrak-damage-kill-enemy.md`.
- **Scope:** hanya sisi enemy (Grunt dan kelas dasar/facility yang dibutuhkan Grunt).
- **Tidak termasuk:** wave, elite/boss, dan perubahan internal `ScoreSystem`.
- **Pasangan plan:** `plans/11#-kontrak-damage-kill-enemy.md` (informasi untuk Cow).
- **Prasyarat:** `plans/combo-score-spec.md` §2 kontrak damage, §5.2 ram, §6 nuke.

## Tujuan

Grunt menjadi sumber data yang pasti untuk sistem combo/skor:

1. Setiap kematian karena damage memancarkan `enemy-killed` **tepat sekali**,
   lengkap dengan `tier` dan `source`.
2. Kematian karena kontak badan dan keluar canvas tidak menghasilkan skor.
3. Grunt mengekspos `tier`, `maxHp`, dan `isDead` supaya nuke dan ram bisa
   menghitung damage tanpa menyentuh HP internal.
4. Semua call site damage (peluru, laser, ram) mengirim `source` yang benar.

## Ruang Lingkup

| Termasuk | Tidak termasuk |
|---|---|
| Tipe kontrak di `types/Combat.ts` | `WaveManager`, `WaveConfig`, state wave |
| `tier`, `maxHp`, `isDead` di Grunt | Consumer `enemy-exited` (dipakai wave nanti) |
| `takeDamage(amount, source)` + jaminan emit | Perubahan algoritma `ScoreSystem` |
| Event `enemy-destroyed` dan `enemy-exited` | Save high score, HUD wave |
| Ganti `Enemy.kill()` dengan `despawn(reason)` | Elite/boss class |
| Call site peluru, laser, ram di `Game.ts` | `PowerUpManager.useBomb()` (milik Cow) |
| `PlayerConfig.shield.ramDamage` | Tombol debug baru |

## Keputusan Final

| Hal | Keputusan |
|---|---|
| Payload kill | `{ x, y, tier, source }`, tanpa objek `enemy` |
| Sumber kill | Wajib dieksplisitkan lewat parameter `source` |
| Kontak badan | Event terpisah `enemy-destroyed`, **tidak** diskor |
| Keluar canvas | Event terpisah `enemy-exited`, **tidak** diskor |
| Clamp HP | Dilakukan enemy sendiri; pemanggil tidak clamp |
| Reset pool | Tetap `die()` senyap, tanpa event apa pun |
| Lokasi tipe | `src/game/types/Combat.ts`, di-re-export dari `ComboScoreConfig` |
| Emitter | `scene.events` (ikuti pola gameplay yang sudah ada) |
| Ram damage | `40` (HP common `30`, elite/boss nanti wajib > 40) |

## Langkah Implementasi

### 1. Baru: `src/game/types/Combat.ts`

Vocabulary lintas lapisan (dipakai `entities`, `systems`, `config`). Tidak boleh
import `config/`, `entities/`, atau `systems/`.

```ts
/** Tier musuh; menentukan basis skor, rasio nuke, dan ketahanan ram. */
export type EnemyTier = 'common' | 'elite' | 'boss';

/** Sumber damage yang tercatat untuk aturan skor. */
export type DamageSource = 'bullet' | 'laser' | 'ram' | 'nuke';

/** Payload event enemy-killed; sengaja tidak membawa objek entity. */
export interface EnemyKilledPayload
{
    readonly x: number;
    readonly y: number;
    readonly tier: EnemyTier;
    readonly source: DamageSource;
}

/** Kontrak yang dibutuhkan sistem skor dan nuke dari sebuah musuh. */
export interface IEnemyDamageable
{
    readonly tier: EnemyTier;
    readonly maxHp: number;
    readonly isDead: boolean;
    takeDamage(amount: number, source: DamageSource): void;
}
```

### 2. `src/game/config/ComboScoreConfig.ts`

- Hapus deklarasi lokal `EnemyTier` dan `DamageSource`.
- Ganti dengan re-export:

  ```ts
  export type { EnemyTier, DamageSource } from '../types/Combat';
  ```

- Tidak ada angka atau logika yang berubah. Ini menjaga `ScoreSystem.ts` dan
  `ScoreDebug.ts` (yang mengimpor tipe dari config) tetap tidak perlu disentuh.

### 3. `src/game/entities/IDamageable.ts`

Ganti `source?: unknown` menjadi tipe kontrak:

```ts
import type { DamageSource } from '../types/Combat';

takeDamage(amount: number, source: DamageSource): void;
```

`Player` dan `BaseEntity` ikut menyesuaikan signature; perilakunya tidak berubah.

### 4. `src/game/entities/BaseEntity.ts`

- Rename field `protected readonly maxHp?: number` → `_maxHp`, lalu expose getter:

  ```ts
  /** HP maksimum entitas; 0 bila tidak didefinisikan. */
  public get maxHp(): number
  {
      return this._maxHp ?? 0;
  }
  ```

- Hapus getter `maxHealth`; sudah dicek dengan grep, getter itu tidak dipakai di
  luar `BaseEntity.ts`.
- `hpRatio` dan `resetForPool` memakai `_maxHp`.
- `takeDamage(amount, source: DamageSource)`:
  - guard tetap: `!isAlive`, `amount <= 0`, `isInvulnerable()`;
  - HP di-clamp ke 0 di sini;
  - `onDamaged()` tetap dipanggil setiap damage yang diterima;
  - `onDeath(source)` dipanggil saat HP habis.
- Hook kematian membawa sumber:

  ```ts
  protected onDeath(_source: DamageSource): void
  {
      this.die();
  }
  ```

  `source` diteruskan supaya `Enemy` bisa mencatat sumber yang membunuh tanpa
  menyimpan field tambahan.
- Catatan: `Player` tidak menyetel `maxHp` di config, sehingga getter-nya 0.
  Tidak ada perubahan perilaku karena `Player` hidup berbasis nyawa.

### 5. `src/game/entities/enemy/Enemy.ts`

Ini inti perubahan.

- Tambah parameter `tier` di constructor (opsional dengan default `'common'`,
  supaya subclass lama tidak pecah beruntun):

  ```ts
  public readonly tier: EnemyTier;
  ```

- Tambah getter `isDead` dengan arti "sudah tidak bisa menerima damage":

  ```ts
  /** Musuh mati atau sudah despawn; damage berikutnya harus diabaikan. */
  public get isDead(): boolean
  {
      return !this.isAlive || this.entityState === EnemyState.Dying;
  }
  ```

- Override `takeDamage` untuk menutup celah musuh pooled/despawn:

  ```ts
  public takeDamage(amount: number, source: DamageSource): void
  {
      if (!this.active || this.entityState !== EnemyState.Active)
      {
          return;
      }

      super.takeDamage(amount, source);
  }
  ```

- Override `onDeath(source)` untuk memancarkan kill berpayload:

  ```ts
  protected onDeath(source: DamageSource): void
  {
      const payload: EnemyKilledPayload = {
          x: this.x,
          y: this.y,
          tier: this.tier,
          source
      };

      this.scene.events.emit(GameEvents.ENEMY_KILLED, payload);
      this.die();
  }
  ```

  Posisi dibaca sebelum `die()` supaya koordinat masih valid. Emit terjadi
  **sinkron dan tepat sekali**: `super.takeDamage()` hanya memanggil `onDeath()`
  ketika HP berpindah ke 0, dan guard `isDead`/`entityState` menolak damage
  berikutnya di frame yang sama.

- Ganti `kill()` dengan despawn beralasan:

  ```ts
  /**
   * Menghilangkan musuh tanpa kematian karena damage.
   * `contact` = ditabrak pemain, `exited` = keluar canvas. Keduanya tidak diskor.
   */
  public despawn(reason: 'contact' | 'exited'): void
  {
      if (this.isDead || !this.active)
      {
          return;
      }

      const event = reason === 'contact'
          ? GameEvents.ENEMY_DESTROYED
          : GameEvents.ENEMY_EXITED;

      this.scene.events.emit(event, this.x, this.y);
      this.die();
  }
  ```

- `die()` tetap publik dan **senyap**; tetap dipakai `GruntPool.reset()`.
- `resetForPool()` (lewat `super`) sudah mengembalikan HP penuh; pastikan
  `entityState` diset `Active` oleh `spawn()` sehingga `isDead` ikut false.

### 6. `src/game/entities/enemy/Grunt.ts`

- Teruskan tier dari config ke `super(...)` — satu baris di objek config
  constructor atau parameter tambahan.
- Despawn bawah layar (sekarang `this.die()` di `updateEntity`) menjadi:

  ```ts
  if (this.y > GruntConfig.despawnY)
  {
      this.despawn('exited');
      return;
  }
  ```

- Tidak ada perubahan gerak, timer tembak, maupun `fire()`.
- `spawn()` sudah memanggil `resetForPool()`; tidak perlu reset flag lain
  karena `isDead` diturunkan dari `isAlive` dan `entityState`.

### 7. `src/game/entities/enemy/DummyEnemy.ts`

Placeholder debug. Cukup ikut signature constructor baru (teruskan `'common'`).
Tidak ada perilaku yang ditambah.

### 8. `src/game/config/GruntConfig.ts`

Tambah satu angka di blok utama:

```ts
/** Tier musuh untuk basis skor, rasio nuke, dan aturan ram. */
tier: 'common',
```

Bertahan `as const`, tanpa import kelas, sesuai aturan `config/*` sebagai data murni.

### 9. `src/game/config/GameEvents.ts`

Tambah dua event non-skor:

```ts
/** Dipancarkan saat musuh hilang karena kontak badan pemain, bukan damage. */
ENEMY_DESTROYED: 'enemy-destroyed',
/** Dipancarkan saat musuh keluar canvas tanpa mati. */
ENEMY_EXITED: 'enemy-exited',
```

`ENEMY_KILLED` tetap ada, tetapi payload-nya berubah dari `(x, y)` menjadi
`EnemyKilledPayload`.

### 10. `src/game/config/PlayerConfig.ts`

Tambah di blok `shield`:

```ts
/** Damage ram saat shield menabrak musuh; >= HP common dan < HP elite. */
ramDamage: 40,
```

Angka ini tidak boleh menjadi literal di `Game.ts`.

### 11. `src/game/scenes/Game.ts`

Call site yang tersisa di sisi enemy:

- Import `EnemyKilledPayload` dari `../types/Combat`.
- Peluru pemain:

  ```ts
  enemy.takeDamage(bullet.damage, 'bullet');
  ```

- Handler kill berubah bentuk menjadi:

  ```ts
  private readonly handleEnemyKilled = (payload: EnemyKilledPayload): void =>
  {
      this.explosions?.spawn(payload.x, payload.y);
      this.scoreSystem?.registerKill(payload.tier, payload.source);
  };
  ```

- Handler non-damage, khusus ledakan visual:

  ```ts
  private readonly handleEnemyDestroyed = (x: number, y: number): void =>
  {
      this.explosions?.spawn(x, y);
  };
  ```

  `enemy-exited` sengaja **tidak** ditangani di fase ini; listener-nya belum
  dipasang supaya tidak ada alokasi/perulangan sia-sia. Wave nanti yang
  mendengarkan.
- Daftarkan listener `ENEMY_DESTROYED` berdampingan dengan `ENEMY_KILLED` di
  `create()` (pola `off` lalu `on`), dan lepas di `handleShutdown()`.
- Handler kontak badan, urutan baru:

  ```ts
  const frame = this.game.loop.frame;

  if (this.lastEnemyContactFrame === frame)
  {
      return;
  }

  if (this.effects?.isActive(EffectType.Shield))
  {
      this.lastEnemyContactFrame = frame;
      enemy.takeDamage(PlayerConfig.shield.ramDamage, 'ram');
      this.effects.stop(EffectType.Shield);
      return;
  }

  this.lastEnemyContactFrame = frame;
  enemy.despawn('contact');

  if (player.isDamageImmune() || player.isDashing())
  {
      return;
  }

  this.damagePlayer();
  ```

  Poin penting:
  - `enemy.kill()` dihapus, jadi tabrakan biasa tidak lagi memicu `registerKill`.
  - Satu shield hanya menghasilkan satu ram: `EffectManager.stop()` langsung
    membuat `isActive` false, dan `lastEnemyContactFrame` menahan sisa Grunt
    yang overlap di frame yang sama agar tidak masuk jalur kontak dan melukai
    player.
  - Skor ram tetap lewat jalur normal: ram menyebabkan HP habis, sehingga
    `enemy-killed` dengan `source: 'ram'` yang memicu `registerKill`.

### 12. `src/game/entities/player/PlayerLaser.ts`

Satu baris:

```ts
enemy.takeDamage(PlayerConfig.laser.damage, 'laser');
```

Loop laser sudah melewati `!enemy.active`; guard baru di `Enemy.takeDamage`
menutup kasus musuh yang mati oleh tick yang sama.

### 13. Dokumentasi

- `docs/struktur-file.md`: tambahkan `types/Combat.ts` dan event baru bila file
  ini mencantumkan daftar event.
- `docs/debug-toggles.md`: tidak berubah (tidak ada tombol baru).
- `plans/combo-score-spec.md`: tidak diubah pada fase ini.

## Urutan Pengerjaan yang Aman

1. Tipe baru + re-export `ComboScoreConfig` → typecheck masih hijau.
2. `IDamageable` + `BaseEntity` (signature `source` wajib) → error TypeScript
   muncul persis di call site yang perlu diubah.
3. `Enemy` (tier, `isDead`, payload kill, `despawn`, hapus `kill()`).
4. `Grunt`, `DummyEnemy`, `GruntConfig`.
5. `GameEvents` + `PlayerConfig.ramDamage`.
6. Call site di `Game.ts` dan `PlayerLaser.ts`.
7. Dokumentasi, lalu verifikasi penuh.

Setelah langkah 6 selesai, `PlayerConfig.bomb.damage` jadi satu-satunya angka
nuke lama yang tidak terpakai; penghapusannya adalah bagian pekerjaan Cow.

## Verifikasi

1. `bun x tsc --noEmit` — wajib hijau; signature baru memastikan tidak ada call
   site `takeDamage` yang tertinggal.
2. `bun run build`.
3. Cek manual di browser:
   - Tembak Grunt sampai mati → satu ledakan, satu `enemy-killed`
     `{ tier: 'common', source: 'bullet' }`, combo/skor naik satu kali.
   - Peluru dan laser mengenai Grunt yang sama di tick yang sama → tetap satu
     ledakan dan satu kill.
   - Laser membunuh Grunt → `source: 'laser'`.
   - Tabrak Grunt tanpa shield → Grunt hilang + ledakan, **skor/combo tidak
     bertambah**, nyawa berkurang satu.
   - Shield aktif lalu tabrak Grunt → `source: 'ram'`, shield pecah, nyawa aman,
     hanya satu kill walau beberapa Grunt bertumpuk.
   - Grunt keluar lewat bawah → `enemy-exited`, tanpa ledakan dan tanpa skor.
   - `R` (reset skenario) dan game over → tidak ada event/ledakan tertinggal.
4. Regresi skenario `single`, `wall`, `stream`, `rain`; F2/F3 tetap jalan.

## Risiko & Catatan

- Payload `ENEMY_KILLED` berubah bentuk. Hanya `Game.ts` yang mengonsumsi event
  ini, dan TypeScript akan menangkap call site yang terlewat.
- `Enemy.kill()` dihapus. Call site satu-satunya ada di
  `Game.handlePlayerTouchesEnemy`.
- `GruntPool.reset()` wajib tetap memanggil `die()` langsung, bukan `despawn()`,
  supaya reset run tidak memancarkan `enemy-exited` massal.
- `isDead` untuk Grunt yang masih di pool (belum pernah spawn) bernilai false
  karena HP masih penuh; karena itu guard `!active` di `takeDamage` tetap wajib.
- `maxHealth` dihapus dan digantikan `maxHp`; `hpRatio` juga tidak punya pemakai
  di luar `BaseEntity.ts`, jadi tetap ada tetapi hanya menyesuaikan nama field.
- Urutan ram vs dash/invuln: sesuai potongan kode di atas, ram dievaluasi
  sebelum cek dash/invuln sehingga shield tetap pecah saat menabrak. Kalau
  hasil playtest meminta dash kebal dari ram, pindahkan cek
  `player.isDashing()`/`isDamageImmune()` ke atas blok shield.
- Nuke dan batch skor tidak diimplementasi di plan ini; keduanya sudah disiapkan
  lewat `tier`, `maxHp`, dan jaminan `takeDamage`.

## Definition of Done

- Tidak ada lagi `Enemy.kill()` di repo.
- Tidak ada literal angka damage/tier di `Game.ts` atau `Grunt.ts`.
- Semua `takeDamage` memanggil dengan `source` eksplisit.
- Typecheck dan build hijau.
- Skor bertambah hanya lewat event `enemy-killed`; kontak badan dan keluar
  canvas terbukti tidak menambah skor.
- `docs/struktur-file.md` sudah menyebut `types/Combat.ts`.

## Referensi

- `plans/11#-kontrak-damage-kill-enemy.md` — kontrak dan bagian pekerjaan Cow.
- `plans/combo-score-spec.md` — §2 kontrak damage, §5.2 ram, §6 nuke.
- `docs/struktur-file.md` — aturan lapisan `scenes → systems → entities → types/utils/config`.
