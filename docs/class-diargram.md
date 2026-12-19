# Class Diagram Domain Combo-Cosmos-Phaser

Dokumen ini menjawab soal UAS bagian 1a. Isinya diambil dari kode di `src/game/`, lalu diperiksa ulang dengan knowledge graph Graphify. Semua class yang disebut di sini benar-benar ada di repo dan tiap atribut serta method cocok dengan sumbernya.

Pendekatan perancangan mengikuti Pertemuan 14 mata kuliah Pemrograman Berorientasi Objek: tentukan entitas, atribut, method, lalu relasi. Definisi tiga jenis relasi mengikuti Modul Praktikum 13: association untuk objek independen, aggregation untuk whole-part dengan kepemilikan lemah, dan composition untuk whole-part dengan kepemilikan kuat.

Delapan class domain dipilih. Tiga interface disertakan karena menopang relasi polymorphism dan dependency inversion.

## 1. Daftar class domain

### 1.1 `BaseEntity` (abstract)

Sumber: `src/game/entities/BaseEntity.ts:10`.

| Kategori | Isi |
| --- | --- |
| State | `_maxHp?: number`, `_hp: number`, `moveSpeed: number`, `team: Team`, `invulnerableRemainingMs: number`, `_accumulatorMs: number` |
| Behavior | `takeDamage(amount, source)`, `isInvulnerable()`, `resetForPool(x, y, maxHp?)`, `captureFrameInput()`, `resetAccumulator()`, `preUpdate(time, delta)`, `updateEntity(time, delta)` abstrak, `onDamaged()`, `onDeath(source)`, `die()` abstrak |
| Responsibility | Menyimpan HP, tim, dan kebal damage. Mengatur ulang entitas untuk object pool. Menjalankan loop fixed-step dan memanggil `updateEntity()` tiap langkah. Menjadi induk bersama `Player` dan `Enemy`. |

Getter `hp`, `maxHp`, `hpRatio`, dan `isAlive` memberi akses baca tanpa mengizinkan perubahan langsung. `takeDamage()` menolak damage saat entitas mati, jumlah tidak positif, atau masih kebal.

### 1.2 `Player`

Sumber: `src/game/entities/player/Player.ts:14`.

| Kategori | Isi |
| --- | --- |
| State | `entityState: PlayerState`, `inputSource: IInputSource`, `_weapon?: PlayerWeapon`, `_lives: number`, `shieldActive: boolean`, `_dashRemainingMs`, `_dashCooldownRemainingMs`, `dashDirX`, `dashDirY`, `_inputAxisX`, `_inputAxisY`, `_inputDashJustDown`, `_inputFireDown`, `_laneAnimIndex`, `LANE_ANIMS` |
| Behavior | `applyHit()`, `startInvulnerability(durationMs)`, `isDamageImmune()`, `setShield(active)`, `addLife()`, `restoreLives(lives)`, `isDashing()`, `isDashReady()`, `captureFrameInput()`, `updateEntity(time, delta)`, `syncLaneAnimation()`, `resetForPool(x, y)`, `die()` |
| Responsibility | Mengelola nyawa, shield, dash, dan pergerakan. Menangkap input sekali per frame lalu meneruskannya ke senjata. Menentukan kematian berbasis sisa nyawa, bukan HP `BaseEntity`. |

`isAlive()` dioverride agar berbasis `_lives > 0`. `applyHit()` mengurangi satu nyawa dan memulai kebal bila masih ada nyawa. `isDamageImmune()` menggabungkan kebal waktu dan shield.

### 1.3 `Enemy`

Sumber: `src/game/entities/enemy/Enemy.ts:16`.

| Kategori | Isi |
| --- | --- |
| State | `entityState: EnemyState`, `tier: EnemyTier`, `hitFlashRemainingMs: number` |
| Behavior | `takeDamage(amount, source)`, `updateEntity(time, delta)`, `onDamaged()`, `preUpdate(time, delta)`, `resetForPool(x, y)`, `isDead()`, `onDeath(source)`, `despawn(reason)`, `die()` |
| Responsibility | Menerima damage hanya saat status `Active`. Menampilkan siluet merah sesaat saat terkena damage. Memancarkan event `enemy-killed` berisi posisi, tier, dan sumber damage saat mati. Melepaskan musuh dari pool lewat `despawn()` tanpa memberi skor. |

`onDeath()` membaca posisi sebelum `die()` supaya koordinat masih valid untuk efek ledakan. Payload tidak membawa objek entity karena objek itu berasal dari pool yang akan dipakai ulang.

### 1.4 `PlayerWeapon`

Sumber: `src/game/entities/player/PlayerWeapon.ts:11`.

| Kategori | Isi |
| --- | --- |
| State | `scene`, `bulletAsset`, `group: Phaser.Physics.Arcade.Group`, `bullets: PlayerBullet[]`, `_idle: PlayerBullet[]`, `cooldownRemainingMs`, `lanes`, `cooldownMultiplier`, `_overflowCount`, `_firingEnabled` |
| Behavior | `update(delta, muzzleX, muzzleY, firing)`, `cycleLanes()`, `setLanes(count)`, `addLane()`, `setCooldownMultiplier(multiplier)`, `setFiringEnabled(enabled)`, `releaseBullet(bullet)`, `reset()`, `clearAll()`, `cullOffScreen()`, `fire(x, y)` |
| Responsibility | Mengatur cooldown dan jumlah jalur tembak. Memiliki pool `PlayerBullet` dan free-list idle. Menembakkan satu peluru per jalur dengan offset simetris. Mengembalikan peluru yang keluar layar ke pool. |

Kelas ini hanya menerima posisi muzzle dan status tombol tembak, sehingga tidak ada ketergantungan balik ke `Player`. `Player` membaca `laneCount` dari weapon lewat getter untuk memilih animasi pesawat yang sesuai.

### 1.5 `PlayerBullet`

Sumber: `src/game/entities/bullet/PlayerBullet.ts:11`, induk abstrak di `src/game/entities/bullet/Bullet.ts:8`.

| Kategori | Isi |
| --- | --- |
| State | `radius: number` dari `Bullet`, `damage: number` |
| Behavior | `activate(x, y)`, `deactivate()`, `fire(x, y, velocityX, velocityY)` |
| Responsibility | Menjadi peluru pemain dengan body fisika Arcade. Mengaktifkan dan menghentikan body saat dipakai atau dikembalikan ke pool. Tidak memakai `collideWorldBounds` karena peluru akan menumpuk di tepi layar. |

`Bullet` mewarisi `Phaser.GameObjects.Sprite` supaya peluru yang butuh animasi, misalnya misil, bisa memanggil `play()`. Peluru musuh tetap tanpa body fisika. Peluru pemain menambah body sendiri di `PlayerBullet`.

### 1.6 `ScoreSystem`

Sumber: `src/game/systems/ScoreSystem.ts:12`.

| Kategori | Isi |
| --- | --- |
| State | `_combo`, `_timerMs`, `_multiplier`, `_score`, `_totalKills`, `_batchActive`, `_batchKills: EnemyTier[]`, `_hitThisWave` |
| Behavior | `reset()`, `restoreScore(score)`, `beginBatch()`, `endBatch()`, `registerKill(tier, source)`, `addGraze()`, `addFlat(amount)`, `onPlayerHit()`, `update(deltaMs)`, `onWaveStart()`, `_scoreFor(base, mult)`, `_updateMultiplier()` |
| Responsibility | Menghitung skor dan combo tanpa dependensi Phaser. Memakai delta fixed-step supaya timer beku saat pause. Menangani mode batch untuk nuke dan bonus flat untuk laser, ram, graze, dan pickup. |

Combo menaik sebelum multiplier dihitung. Skor dihitung dengan integer math `floor((base * mult + 99) / 100)`.

### 1.7 `PowerUpSlotManager`

Sumber: `src/game/systems/power-ups/PowerUpSlotManager.ts:11`.

| Kategori | Isi |
| --- | --- |
| State | `slotCount`, `slots: IPowerUpBuff[][]`, `slotTypes: PowerUpBuffType[]`, `slotCounts: number[]`, `maxStackPerSlot` |
| Behavior | `add(type, buff, player)`, `use(index)`, `discard(index)`, `findSlot(type)`, `canAccept(type)`, `isFull()`, `getSlotType(index)`, `getSlotCountAt(index)`, `getMaxStackAt(index)`, `reset()`, `restore(items, buffRegistry)` |
| Responsibility | Menyimpan inventory tiga slot untuk power-up berkategori `Slotted`. Menumpuk buff sejenis sampai batas config. Memilih slot kosong pertama untuk jenis baru. Menolak item saat semua slot penuh. |

`add()` memanggil `buff.isValid(player)` sebelum menerima item. `use()` mengembalikan satu instance buff untuk diaktifkan oleh `ActiveBuffManager`.

### 1.8 `ActiveBuffManager`

Sumber: `src/game/systems/power-ups/ActiveBuffManager.ts:14`.

| Kategori | Isi |
| --- | --- |
| State | `effects: EffectManager`, `activeBuffs: Map<PowerUpBuffType, { buff, remainingMs, totalMs }>`, `blocksNormalFireFlag`, `_paused` |
| Behavior | `activate(buff, player, weapon, scene)`, `update(delta)`, `deactivate(type)`, `pauseAll()`, `resumeAll()`, `isPaused()`, `getActiveBuffTypes()`, `getRemainingMs(type)`, `canFireNormal()`, `reset()` |
| Responsibility | Mengelola buff aktif dan durasinya. Menyinkronkan sisa durasi dari `EffectManager` sebagai sumber kebenaran tunggal. Menandai apakah ada buff yang memblokir tembakan biasa, misalnya `Laser`. Menjaga durasi tetap beku saat game pause. |

Aktivasi ulang jenis yang sama me-refresh durasi, bukan menumpuk, lewat `delete` lalu `set` pada map.

## 2. Interface pendukung

| Interface | Sumber | Peran |
| --- | --- | --- |
| `IDamageable` | `src/game/entities/IDamageable.ts:4` | Kontrak entitas yang punya HP dan bisa menerima damage |
| `IInputSource` | `src/game/types/IInputSource.ts` | Kontrak sumber input agar entity tidak tahu tombol fisik |
| `IPowerUpBuff` | `src/game/systems/power-ups/IPowerUpBuff.ts:12` | Kontrak aturan buff: tipe, kategori, validitas, bobot, efek, dan pemblokiran tembakan |

`IPowerUpBuff` diimplementasi oleh enam class konkret: `LaneBuff`, `AtkSpeedBuff`, `ShieldBuff`, `LaserBuff`, `NukeBuff`, dan `LifeBuff`.

## 3. Class diagram

```mermaid
classDiagram
    direction LR

    class IDamageable {
        <<interface>>
        +hp: number
        +isAlive: boolean
        +takeDamage(amount, source) void
    }

    class IInputSource {
        <<interface>>
        +isDown(action) boolean
        +isJustDown(action) boolean
        +getAxis(negative, positive) number
    }

    class IPowerUpBuff {
        <<interface>>
        +getType() PowerUpBuffType
        +getCategory() PowerUpCategory
        +isValid(player) boolean
        +getWeight(player) number
        +apply(player, weapon, effects, scene) void
        +blocksNormalFire() boolean
    }

    class BaseEntity {
        <<abstract>>
        #_maxHp: number
        -_hp: number
        +moveSpeed: number
        +team: Team
        #invulnerableRemainingMs: number
        -_accumulatorMs: number
        +takeDamage(amount, source) void
        +isInvulnerable() boolean
        +resetForPool(x, y, maxHp) void
        +preUpdate(time, delta) void
        #updateEntity(time, delta)*
        #onDamaged() void
        #onDeath(source) void
        +die()*
    }

    class Player {
        -entityState: PlayerState
        -_lives: number
        -shieldActive: boolean
        -_dashRemainingMs: number
        -_dashCooldownRemainingMs: number
        -_weapon: PlayerWeapon
        -inputSource: IInputSource
        -_laneAnimIndex: number
        +applyHit() boolean
        +startInvulnerability(durationMs) void
        +isDamageImmune() boolean
        +setShield(active) void
        +addLife() void
        +restoreLives(lives) void
        +isDashReady() boolean
        +updateEntity(time, delta) void
        +syncLaneAnimation() void
        +die() void
    }

    class Enemy {
        +entityState: EnemyState
        +tier: EnemyTier
        -hitFlashRemainingMs: number
        +takeDamage(amount, source) void
        +onDamaged() void
        +onDeath(source) void
        +despawn(reason) void
        +die() void
    }

    class Bullet {
        <<abstract>>
        +radius: number
        +activate(x, y) void
        +deactivate() void
    }

    class PlayerBullet {
        +damage: number
        +fire(x, y, vx, vy) void
        +deactivate() void
    }

    class PlayerWeapon {
        -group: Group
        -bullets: PlayerBullet[]
        -_idle: PlayerBullet[]
        -cooldownRemainingMs: number
        -lanes: number
        -cooldownMultiplier: number
        -_firingEnabled: boolean
        +update(delta, muzzleX, muzzleY, firing) void
        +cycleLanes() void
        +setLanes(count) void
        +releaseBullet(bullet) void
        +reset() void
        +clearAll() void
    }

    class ScoreSystem {
        -_combo: number
        -_timerMs: number
        -_multiplier: number
        -_score: number
        -_totalKills: number
        -_batchActive: boolean
        -_batchKills: EnemyTier[]
        +restoreScore(score) void
        +registerKill(tier, source) void
        +beginBatch() void
        +endBatch() void
        +onPlayerHit() void
        +update(deltaMs) void
        +score: number
        +combo: number
    }

    class PowerUpSlotManager {
        -slots: IPowerUpBuff[][]
        -slotTypes: PowerUpBuffType[]
        -slotCounts: number[]
        +add(type, buff, player) boolean
        +use(index) IPowerUpBuff
        +discard(index) void
        +canAccept(type) boolean
        +reset() void
        +restore(items, buffRegistry) void
    }

    class ActiveBuffManager {
        -effects: EffectManager
        -activeBuffs: Map
        -blocksNormalFireFlag: boolean
        -_paused: boolean
        +activate(buff, player, weapon, scene) void
        +update(delta) void
        +deactivate(type) void
        +pauseAll() void
        +resumeAll() void
        +canFireNormal() boolean
    }

    class Game {
        <<scene>>
        +create() void
        +update(time, delta) void
    }

    IDamageable <|.. BaseEntity
    BaseEntity <|-- Player
    BaseEntity <|-- Enemy
    Bullet <|-- PlayerBullet

    Player o-- PlayerWeapon : weapon di-inject
    PlayerWeapon *-- "0..*" PlayerBullet : pool dimiliki weapon
    ActiveBuffManager o-- "0..*" IPowerUpBuff : buff referensi eksternal
    PowerUpSlotManager o-- "0..*" IPowerUpBuff : isi slot

    Player --> IInputSource : membaca aksi
    Enemy ..> ScoreSystem : event enemy-killed
    Game *-- ScoreSystem : dibuat dan dimiliki scene
    Game o-- Player
    Game o-- Enemy
    Game o-- PowerUpSlotManager
    Game o-- ActiveBuffManager
```

## 4. Penjelasan relasi

### Inheritance

`Player` dan `Enemy` mewarisi `BaseEntity`. Keduanya memakai `takeDamage()`, kebal damage, dan `resetForPool()`. `Player` menimpa `isAlive()` karena nyawa menggantikan HP sebagai penentu hidup. `Enemy` menimpa `takeDamage()` agar hanya menerima damage saat `entityState === Active`.

`PlayerBullet` mewarisi `Bullet`. Induknya menyimpan `radius` dan mengurus aktivasi dasar. Anaknya menambah body fisika dan method `fire()`.

### Realization

`BaseEntity` mengimplementasi `IDamageable` lewat `takeDamage()`, `hp`, dan `isAlive`. Enam class buff di luar diagram ini mengimplementasi `IPowerUpBuff`. Tidak digambarkan sebagai kotak agar fokus tetap pada delapan class domain di atas. Dengan kontrak itu, `PowerUpSpawnManager`, `PowerUpSlotManager`, dan `ActiveBuffManager` memakai satu antarmuka yang sama tanpa mengetahui detail tiap buff.

### Composition

`PlayerWeapon *-- PlayerBullet` adalah composition. Weapon membuat 400 peluru di konstruktor, menyimpannya di array `bullets`, dan mengembalikannya ke free-list `_idle` saat selesai. Peluru tidak punya makna tanpa weapon yang mengelola poolnya.

`Game *-- ScoreSystem` juga composition. Scene membuat instance `ScoreSystem` dan menjaga siklus hidupnya selama scene berjalan.

### Aggregation

`Player o-- PlayerWeapon` adalah aggregation karena weapon dibuat oleh `Game` lalu di-inject lewat constructor. `Player` memakai weapon tetapi tidak membuatnya.

`ActiveBuffManager o-- IPowerUpBuff` dan `PowerUpSlotManager o-- IPowerUpBuff` adalah aggregation. Objek buff berasal dari luar dan bisa tetap ada setelah manager di-reset. Manager hanya menyimpan referensi.

`Game o-- Player`, `Game o-- Enemy`, dan manager lain menggambarkan composition root. Scene menyusun objek-objek itu, tetapi objek tersebut tidak hancur saat satu komponen di-reset.

### Association

`Player --> IInputSource` menunjukkan pemakaian kontrak input. `Player` memanggil `getAxis()`, `isDown()`, dan `isJustDown()` lewat antarmuka, tanpa mengetahui implementasi keyboard atau gamepad.

`Enemy ..> ScoreSystem` bukan referensi langsung. Relasi terjadi lewat event `enemy-killed` yang dipancarkan `Enemy.onDeath()` dan ditangani sistem skor. Ini menjaga arah dependensi tetap `entities` tidak mengimpor `systems`.

## 5. Verifikasi dengan Graphify

Pemeriksaan memakai tiga kueri dari graph yang sudah dibangun:

- `graphify query "domain entities with hp damage team and health"` menemukan `BaseEntity`, `Player`, `Enemy`, `IDamageable`, dan method `takeDamage()` dengan nomor baris.
- `graphify query "score combo system enemy kill"` menemukan `ScoreSystem`, `registerKill()`, `Enemy`, `EnemyKilledPayload`, dan `ComboScoreConfig`.
- `graphify query "power up slot manager active buff manager"` menemukan `ActiveBuffManager`, `PowerUpSlotManager`, `IPowerUpBuff`, serta method `activate()`, `update()`, `add()`, dan `use()`.

Graph memberi hubungan dan lokasi baris. Nilai state dan detail perilaku diperiksa langsung dengan `read` pada file sumber, karena AST tidak merekam nilai literal seperti `poolSize: 400` atau urutan `delete` lalu `set` pada map.
