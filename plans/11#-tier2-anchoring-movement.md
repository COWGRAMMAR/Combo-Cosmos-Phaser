# Plan #11 — Gerak Anchoring Enemy Tier 2 + Spawn Hotkey

- **Tanggal:** 2026-12-02
- **Status:** siap eksekusi (keputusan user sudah dikunci)
- **Scope:** menambahkan sistem 6 anchoring node, movement masuk/overflow untuk tiga enemy Tier 2, pool unit, spawn lewat hotkey debug, dan visual node di overlay F1.
- **Referensi:** `plans/enemy/Ide Enemy.md` bagian 1.2–1.4 dan 2 (Pola Gerakan Tipe 2), `docs/enemy-api.md`, `docs/debug-toggles.md`, `docs/struktur-file.md`.

## 1. Keputusan yang sudah dikunci

| Hal | Keputusan |
| --- | --- |
| Cakupan | Ketiga Tier 2: Machine Gun, Sharpshooter, Missile Cruiser |
| Spawn | Pool banyak unit per jenis; auto-spawn Tier 2 dimatikan |
| Hotkey | `4` Machine Gun, `5` Sharpshooter, `6` Missile Cruiser |
| Node | 6 node global, 2 baris × 3 kolom, dipilih yang terdekat dari titik spawn |
| Setelah tiba | Diam sampai mati |
| Menembak | Sejak spawn, termasuk saat masih terbang ke node |
| Overflow | Lewat lurus ke bawah, lalu despawn |
| Pool | 8 unit per jenis (dapat diubah di config) |
| Booking | Node dipesan saat spawn; dilepas saat unit mati/despawn/reset |
| Timeout booking | 5 detik, memakai delta game agar beku saat pause |

Asumsi yang dipakai:

- Spawn X acak dalam rentang `80..980`, spawn Y `-48` (di atas layar).
- Unit overflow tetap menembak karena keputusan "menembak sejak spawn". Kalau nanti ingin overflow khusus tidak menembak, tambahkan guard terpisah.
- Node debug hanya tampil saat overlay F1 aktif.
- Tidak ada mekanisme keluar setelah hold time; node tetap dipakai sampai unit mati.

## 2. Kondisi saat ini

- `MachineGun`, `Sharpshooter`, dan `MissileCruiser` adalah satu instance statis di posisi config masing-masing.
- Ketiganya di-spawn otomatis oleh `EnemyTestRunner` berdasarkan `EnemyTestConfig`.
- `Game` menyimpan referensi langsung ke tiga instance itu dan memasukkannya ke group `enemies`.
- `DebugTools.renderEnemyAim()` hanya menerima tiga referensi tunggal.
- `BaseEntity` memasang `setCollideWorldBounds(true)`, sehingga unit yang bergerak ke bawah akan berhenti di tepi canvas kalau tidak dimatikan.

## 3. Target akhir

1. Tiga jenis Tier 2 bisa muncul berkali-kali lewat hotkey `4/5/6`.
2. Semua unit berbagi 6 node; satu node hanya boleh dipakai satu unit.
3. Unit masuk dari atas menuju node terdekat, lalu diam di sana sampai mati.
4. Jika semua node penuh, unit baru masuk mode overflow dan keluar layar.
5. Unit yang mati, despawn, atau di-reset melepas node-nya.
6. `R` tetap berfungsi sebagai reset harness: membersihkan peluru, mereset Grunt, mengosongkan semua Tier 2 dan node.
7. Overlay F1 bisa menampilkan status node: kosong, dipesan, atau terisi.
8. Perilaku serangan yang sudah ada tidak berubah; hanya posisi dan lifecycle yang berubah.

## 4. Arsitektur

```
Game (scene)
├─ EnemyTestRunner
│  ├─ GruntTestRunner
│  └─ Tier2SpawnManager (systems/enemy)
│     ├─ pool MachineGun[]
│     ├─ pool Sharpshooter[]
│     ├─ pool MissileCruiser[]
│     └─ AnchoringNodeManager (entities/enemy/movement)
├─ DebugTools
│  ├─ hotkey spawn 4/5/6
│  ├─ render aim semua Tier2 aktif
│  └─ render visual node
└─ enemies group (overlap, laser, nuke)

Tier2Enemy (entities/enemy)
├─ turret + aim
├─ AnchoringMovement (entities/enemy/movement)
└─ subclass: MachineGun / Sharpshooter / MissileCruiser
```

Aturan dependensi:

- `AnchoringNodeManager` dan `AnchoringMovement` diletakkan di `entities/enemy/movement` supaya entity tidak mengimpor `systems`.
- `Tier2SpawnManager` boleh mengimpor entity karena arah `systems → entities` memang diizinkan.
- Config tetap data murni (`as const`), tanpa objek Phaser dan tanpa state runtime.
- Tidak ada alokasi array/objek baru di loop per frame; gunakan array cache dan `for` biasa.

## 5. Konfigurasi awal

### `EnemyMovementConfig`

| Field | Nilai awal | Catatan |
| --- | --- | --- |
| `nodes` | 6 posisi | 2 baris × 3 kolom |
| `activeNodeCount` | `6` | Bisa dikurangi tanpa mengubah array |
| `selection` | `'nearest'` | Alternatif: `'random'`, `'left-to-right'` |
| `entrySpeed` | `180` | px/detik |
| `overflowSpeed` | `160` | px/detik |
| `overflowAngleDeg` | `0` | 0 = lurus ke bawah |
| `spawnMargin` | `48` | Spawn Y = `-48` |
| `spawnXRange` | `{ min: 80, max: 980 }` | Lebar play area 1060 |
| `bookingTimeoutMs` | `5000` | Pengaman node terkunci |
| `despawnY` | `1128` | `playArea.height + 48` |

Posisi node:

| Node | X | Y |
| --- | --- | --- |
| 0 | 265 | 170 |
| 1 | 530 | 170 |
| 2 | 795 | 170 |
| 3 | 265 | 310 |
| 4 | 530 | 310 |
| 5 | 795 | 310 |

Urutan node mengikuti baris: tiga node atas lebih dulu, lalu tiga node bawah. Dengan pemilihan `nearest`, tiga spawn pertama biasanya mengisi baris atas, tiga berikutnya baris bawah.

Nilai `despawnY`, posisi X node, dan batas `spawnXRange` sebaiknya diturunkan dari `ScreenConfig.playArea` agar tetap sinkron kalau ukuran play area berubah.

### `EnemyTestConfig`

Tambahkan ukuran pool dan matikan auto-spawn Tier 2 saat fase integrasi:

```ts
export const EnemyTestConfig = {
    enabled: true,
    enemies: {
        grunt: {
            enabled: false,
            scenario: 'single' as EnemyTestScenario
        },
        machineGun: {
            enabled: false
        },
        sharpshooter: {
            enabled: false
        },
        missileCruiser: {
            enabled: false
        }
    },
    tier2PoolSizePerType: 8,
    resetKey: 'R',
    resetKeyEnabled: true
} as const;
```

Field `enabled` per jenis tetap dipertahankan agar auto-spawn bisa dinyalakan lagi untuk pengujian tanpa mengubah kode. Nilai `false` di atas adalah target Fase 4; sampai Fase 3 selesai, biarkan flag auto-spawn tetap `true` agar tiga instance tunggal masih bisa diuji.

### `DebugConfig`

Tambahkan:

```ts
spawnTier2: [
    { type: 'machineGun', key: 'FOUR' },
    { type: 'sharpshooter', key: 'FIVE' },
    { type: 'missileCruiser', key: 'SIX' }
] as const
```

Penting: key disimpan sebagai nama KeyCodes Phaser (`FOUR`, `FIVE`, `SIX`), bukan `'4'`, `'5'`, `'6'`. `keyboard.addKey('4')` tidak memicu apa pun.

Tambahkan juga style visual node:

```ts
graphics: {
    // ...
    anchoringNodes: {
        radius: 14,
        lineWidth: 2,
        freeColor: 0x64748b,
        bookedColor: 0xfacc15,
        occupiedColor: 0x22c55e,
        alpha: 0.8
    }
}
```

## 6. Kontrak API

### `Tier2EnemyType`

```ts
export type Tier2EnemyType = 'machineGun' | 'sharpshooter' | 'missileCruiser';
```

Letakkan di `src/game/types/Tier2EnemyType.ts` agar bisa dipakai config, systems, dan debug tanpa melanggar arah dependensi.

### `AnchoringNodeManager`

```ts
export type AnchoringNodeState = 'free' | 'booked' | 'occupied';

export class AnchoringNodeManager
{
    requestNode(owner: object, spawnX: number, spawnY: number): number;
    arrive(owner: object, index: number): void;
    release(owner: object): void;
    isBookedBy(owner: object, index: number): boolean;
    update(deltaMs: number): void;
    reset(): void;
    getNode(index: number): { x: number; y: number };
    getState(index: number): AnchoringNodeState;
    getActiveCount(): number;
}
```

Aturan:

- `requestNode()` mengembalikan index node atau `-1` jika tidak ada node bebas.
- `nearest` memakai jarak kuadrat dari `(spawnX, spawnY)` ke node; tanpa `Math.sqrt`.
- Node yang dipesan berstatus `booked` dan menyimpan referensi owner.
- `arrive()` mengubah `booked` menjadi `occupied` hanya jika owner masih cocok.
- `release()` membebaskan semua node milik owner.
- `update(deltaMs)` hanya menghitung timeout untuk status `booked`, bukan `occupied`.
- Waktu timeout memakai akumulasi `deltaMs`, bukan `Date.now()`, supaya pause tidak memicu timeout.
- `reset()` mengosongkan semua node dan owner.

### `AnchoringMovement`

```ts
export type AnchoringMovementState = 'entry' | 'anchored' | 'overflow';

export interface IAnchoringMovementTarget
{
    readonly x: number;
    readonly y: number;
    setVelocity(x: number, y: number): unknown;
    snapTo(x: number, y: number): void;
}

export class AnchoringMovement
{
    readonly state: AnchoringMovementState;
    readonly nodeIndex: number;

    begin(owner: object, nodeIndex: number, spawnX: number, spawnY: number): void;
    update(target: IAnchoringMovementTarget, deltaMs: number): void;
    release(): void;
    shouldDespawn(target: IAnchoringMovementTarget): boolean;
}
```

Aturan:

- `nodeIndex >= 0` → mulai dari state `entry`; selain itu langsung `overflow`.
- Saat `entry`, velocity diarahkan ke node. Jika `isBookedBy()` sudah false (misalnya timeout), switch ke `overflow`.
- Saat jarak ke node tinggal satu langkah, panggil `target.snapTo(node.x, node.y)`, set velocity `0`, panggil `manager.arrive()`, lalu state menjadi `anchored`.
- Saat `anchored`, velocity selalu `0`.
- Saat `overflow`, velocity konstan sesuai `overflowSpeed` dan `overflowAngleDeg`.
- `shouldDespawn()` true saat `target.y > despawnY`.
- `release()` memanggil `manager.release(owner)` dan mengosongkan state.

### `Tier2Enemy`

```ts
export abstract class Tier2Enemy extends Enemy
{
    readonly kind: Tier2EnemyType;

    protected readonly target: ITargetPosition;
    protected readonly turret: Phaser.GameObjects.Sprite;
    protected aimDirX: number;
    protected aimDirY: number;

    spawn(): void;
    spawnAt(nodeIndex: number, spawnX: number, spawnY: number): void;
    protected abstract resetAttackState(): void;
    protected abstract updateAttack(delta: number): void;
    protected snapTo(x: number, y: number): void;
}
```

Tanggung jawab base class:

- Membuat turret child, menyimpan target, dan menyiapkan `AnchoringMovement`.
- Memanggil `setCollideWorldBounds(false)` agar unit bisa keluar layar saat overflow.
- `spawn()`: pilih spawn X acak dari config, minta node ke manager, lalu panggil `spawnAt()`.
- `spawnAt()`: reset HP/posisi, mulai movement, reset state serangan, tampilkan turret.
- `updateEntity()`: update movement, sync turret, update arah aim, panggil `updateAttack()`, lalu cek despawn.
- `die()`: release node, sembunyikan turret, nonaktifkan entity.
- `destroy()`: hancurkan turret.
- `snapTo()`: set posisi sprite dan `body.reset(x, y)` agar body Arcade ikut pindah.
- Subclass hanya mengurus timer dan pola serangan.

Subclass yang diubah:

- `MachineGun`: `resetAttackState()` mereset Aim/Burst; `updateAttack()` menjalankan siklus yang sekarang.
- `Sharpshooter`: `resetAttackState()` mereset charge dan telegraph; `updateAttack()` menjalankan charge/voli.
- `MissileCruiser`: `resetAttackState()` mereset Aim/Burst salvo; `updateAttack()` menjalankan salvo misil.

### `Tier2SpawnManager`

```ts
export class Tier2SpawnManager
{
    spawn(kind: Tier2EnemyType): boolean;
    reset(): void;
    update(deltaMs: number): void;
    getActiveUnits(): readonly Tier2Enemy[];
    getNodeManager(): AnchoringNodeManager;
    destroy(): void;
}
```

Aturan:

- Prewarm `tier2PoolSizePerType` instance untuk tiap jenis saat konstruksi.
- Semua instance didaftarkan ke group `enemies` sekali saat dibuat, bukan tiap spawn.
- `spawn()` mengambil instance pertama yang `!active`, lalu memanggil `unit.spawn()`; unit yang mengurus spawn X acak dan permintaan node.
- Jika pool jenis itu habis, `spawn()` mengembalikan `false` tanpa crash.
- `reset()` memanggil `die()` pada semua instance dan `nodeManager.reset()`.
- `update()` memanggil `nodeManager.update(deltaMs)` dan merapikan daftar `activeUnits` di tempat.
- `getActiveUnits()` dipakai debug untuk menggambar aim; jangan mengembalikan array baru tiap frame.
- `destroy()` menghancurkan semua instance dan turret.

### Debug hooks

```ts
export interface DebugActions
{
    // ...aksi lama
    spawnTier2: (kind: Tier2EnemyType) => void;
}

// DebugTools
renderEnemyAim(
    units: readonly Tier2Enemy[],
    playerX: number,
    playerY: number,
    enabled: boolean
): void;

renderAnchoringNodes(
    nodeManager: AnchoringNodeManager,
    enabled: boolean
): void;
```

- `renderEnemyAim()` menggambar garis untuk setiap unit aktif; warnanya mengikuti `kind`.
- `renderAnchoringNodes()` memakai `nodeGraphics` terpisah agar tidak menghapus garis aim.
- Keduanya hanya menggambar saat overlay F1 aktif.

## 7. Perilaku detail

### Spawn

1. Hotkey `4/5/6` memanggil `Tier2SpawnManager.spawn(kind)`.
2. Manager memilih instance idle dari pool jenis tersebut.
3. Spawn X acak dalam `spawnXRange`; spawn Y `-spawnMargin`.
4. Node manager memilih node bebas terdekat dan menandainya `booked`.
5. Unit masuk state `entry` dan bergerak ke node.
6. Kalau tidak ada node bebas, unit masuk `overflow` dari titik spawn.

### Entry

- Velocity dihitung setiap fixed-step menuju node.
- Serangan tetap berjalan selama entry sesuai keputusan "menembak sejak spawn".
- Turret mengikuti posisi badan dan tetap mengarah ke player.
- Jika node di-release karena timeout, unit beralih ke overflow.

### Anchored

- Unit di-snap ke posisi node.
- Velocity `0`.
- Node berstatus `occupied`.
- Serangan berjalan seperti biasa.
- Node tidak dilepas sampai unit mati/despawn/reset.

### Overflow

- Unit bergerak lurus ke bawah dengan `overflowSpeed`.
- Tidak memakai node.
- Tetap menembak selama aktif.
- Despawn saat melewati `despawnY`; memancarkan `enemy-exited` lewat `despawn('exited')`.

### Kematian / despawn / reset

- `die()` dari damage, ram, atau reset wajib memanggil `movement.release()`.
- `despawn('exited')` dan `despawn('contact')` juga berakhir di `die()`, jadi node ikut lepas.
- `Tier2SpawnManager.reset()` mengosongkan semua unit dan node.
- `Game.resetRun()` dan tombol `R` memakai jalur reset yang sama.

### Pause

- Movement memakai `delta` fixed-step dari `BaseEntity`; saat scene pause, movement berhenti.
- Booking timeout memakai akumulasi `delta` game dari `Tier2SpawnManager.update()`; karena `Game.update()` berhenti saat pause, timeout ikut beku.
- Tidak boleh memakai `performance.now()` atau `Date.now()` untuk booking timeout.

### Pool habis

- Hotkey tidak menambah unit baru.
- Tidak ada error; cukup return `false`.
- Overlay debug boleh menampilkan jumlah aktif agar kelihatan.

## 8. Fase implementasi

### Fase 1 — Kontrak data dan config

**Tugas:**

1. Tambah `src/game/types/Tier2EnemyType.ts`.
2. Tambah `src/game/config/EnemyMovementConfig.ts`.
3. Tambah `tier2PoolSizePerType` di `EnemyTestConfig`; jangan ubah flag auto-spawn dulu.
4. Tambah key `spawnTier2` dan style `anchoringNodes` di `DebugConfig`.

**File:**

- `src/game/types/Tier2EnemyType.ts` (baru)
- `src/game/config/EnemyMovementConfig.ts` (baru)
- `src/game/config/EnemyTestConfig.ts`
- `src/game/config/DebugConfig.ts`

**Selesai bila:**

- `bun x tsc --noEmit` lolos.
- Belum ada perubahan perilaku runtime; config baru belum dipakai.

### Fase 2 — Node manager

**Tugas:**

1. Implementasi `AnchoringNodeManager` dengan 6 node, state `free/booked/occupied`.
2. Implementasi pemilihan `nearest`, `random`, dan `left-to-right` (minimal `nearest` wajib; dua lainnya boleh disiapkan).
3. Implementasi booking timeout berbasis akumulasi delta.
4. Implementasi release dan reset tanpa alokasi di loop.

**File:**

- `src/game/entities/enemy/movement/AnchoringNodeManager.ts` (baru)

**Selesai bila:**

- `bun x tsc --noEmit` lolos.
- Tidak ada import Phaser di file ini.
- Tidak ada alokasi array/objek di `update()` atau `requestNode()`.

### Fase 3 — Movement dan base class

**Tugas:**

1. Implementasi `AnchoringMovement` dengan state `entry`, `anchored`, `overflow`.
2. Tambah `Tier2Enemy` sebagai base class turret/aim/movement.
3. Refactor `MachineGun`, `Sharpshooter`, dan `MissileCruiser` agar turun dari `Tier2Enemy`.
4. Pindahkan `syncTurret`, `updateAimDirection`, `die`, dan `destroy` ke base class.
5. Pastikan `setCollideWorldBounds(false)` dipasang untuk semua Tier 2.
6. Untuk sementara, sambungkan `Game` ke satu `AnchoringNodeManager` bersama dan tetap pakai tiga instance tunggal agar movement bisa diuji sebelum pool.

**File:**

- `src/game/entities/enemy/movement/AnchoringMovement.ts` (baru)
- `src/game/entities/enemy/Tier2Enemy.ts` (baru)
- `src/game/entities/enemy/MachineGun.ts`
- `src/game/entities/enemy/Sharpshooter.ts`
- `src/game/entities/enemy/MissileCruiser.ts`
- `src/game/scenes/Game.ts` (wiring sementara)

**Selesai bila:**

- `bun x tsc --noEmit` lolos.
- `bun run build` lolos.
- Tiga instance tunggal bergerak ke node terdekat, berhenti di sana, dan tetap menyerang.
- Unit yang mati melepas node.

### Fase 4 — Pool, spawn manager, dan hotkey

**Tugas:**

1. Implementasi `Tier2SpawnManager` dengan pool per jenis.
2. Ganti tiga instance tunggal di `Game` dengan `Tier2SpawnManager`.
3. Ubah `EnemyTestRunner` agar memegang `Tier2SpawnManager`, bukan tiga entity.
4. Matikan auto-spawn Tier 2 di `EnemyTestConfig`.
5. Tambah aksi `spawnTier2` di `DebugTools` dan key `4/5/6`.
6. Ubah `DebugTools.renderEnemyAim()` agar menerima daftar unit aktif, bukan tiga referensi tunggal.
7. Pastikan `R` dan `resetRun()` mereset pool + node.
8. Pastikan shutdown menghancurkan manager dan semua turret, serta melepas key spawn di `destroy()`.

**File:**

- `src/game/systems/enemy/Tier2SpawnManager.ts` (baru)
- `src/game/systems/enemy/EnemyTestRunner.ts`
- `src/game/systems/DebugTools.ts`
- `src/game/scenes/Game.ts`
- `src/game/config/EnemyTestConfig.ts`

**Selesai bila:**

- `4/5/6` memunculkan unit sesuai jenis.
- Enam node bisa terisi; spawn berikutnya overflow.
- Tidak ada dua unit di node yang sama.
- Unit mati melepas node dan node bisa dipakai lagi.
- `R` membersihkan semua Tier 2 dan node.
- Pool habis tidak menyebabkan crash.

### Fase 5 — Debug visual dan dokumentasi

**Tugas:**

1. Tambah `nodeGraphics` di `DebugTools` dan hancurkan di `destroy()`.
2. Gambar node saat F1 aktif dengan warna `free/booked/occupied` dari `DebugConfig`.
3. Pastikan hasil perubahan `renderEnemyAim()` dari Fase 4 menggambar semua unit aktif, bukan hanya satu per jenis.
4. Update `docs/debug-toggles.md`: hotkey `4/5/6`, status node, perilaku `R`.
5. Update `docs/panduan-uji-enemy.md`: cara spawn Tier 2 dan checklist node/overflow.
6. Update `docs/struktur-file.md`: file baru dan config baru.

**File:**

- `src/game/systems/DebugTools.ts`
- `src/game/config/DebugConfig.ts`
- `docs/debug-toggles.md`
- `docs/panduan-uji-enemy.md`
- `docs/struktur-file.md`

**Selesai bila:**

- F1 menampilkan 6 node dengan warna status yang benar.
- Garis aim muncul untuk semua unit aktif.
- Dokumentasi menyebut hotkey dan alur spawn yang baru.

### Fase 6 — Verifikasi

**Perintah:**

```bash
bun x tsc --noEmit
bun run build
```

`bun run lang:check` tidak wajib karena tidak ada perubahan teks pemain.

**Checklist manual:**

1. Masuk `Game`; tidak ada Tier 2 yang muncul otomatis.
2. Tekan `4` → Machine Gun muncul dari atas, terbang ke node terdekat, menembak selama terbang, lalu diam.
3. Tekan `4` berulang → node terisi satu per satu; setelah penuh, unit berikutnya overflow dan keluar layar.
4. Tekan `5` dan `6` → jenis lain mengisi node yang masih kosong.
5. Bunuh unit di node → node bebas dan bisa dipakai spawn berikutnya.
6. Bunuh unit saat entry → booking dilepas.
7. Tekan `R` → semua Tier 2 hilang, node kosong, Grunt reset.
8. F1 → node tampil dengan warna status; garis aim semua unit aktif tampil.
9. Pause → resume → movement tidak melompat dan timeout tidak terpicu.
10. Game over / restart / shutdown → tidak ada error dan tidak ada unit tersisa.
11. Skor, combo, power-up, laser, dan nuke tetap berfungsi normal.

## 9. Risiko dan mitigasi

| Risiko | Mitigasi |
| --- | --- |
| Refactor tiga kelas merusak aim/turret/telegraph | Pindahkan hanya kode shared; logika serangan tetap di subclass; uji tiap jenis |
| Unit overflow berhenti di tepi canvas | Wajib `setCollideWorldBounds(false)` di `Tier2Enemy` |
| Hotkey digit tidak memicu | Simpan `FOUR`/`FIVE`/`SIX`, bukan `'4'`/`'5'`/`'6'` |
| Node terkunci setelah unit mati | `die()`, `despawn()`, reset, dan shutdown semuanya memanggil `release()` |
| Timeout jalan saat pause | Pakai akumulasi `delta`, bukan waktu dinding |
| Debug aim hanya menggambar satu unit per jenis | Ganti signature ke daftar unit aktif dari `Tier2SpawnManager` |
| Pool habis saat hotkey ditekan berkali-kali | `spawn()` return `false`; tidak ada crash |
| Dua unit memesan node yang sama | Booking dilakukan sinkron di `requestNode()` sebelum unit mulai bergerak |

## 10. Di luar scope

- Wave manager, jadwal wave, dan syarat boss.
- Mothership / boss dan escort slot.
- Perubahan pola serangan Tier 2.
- Movement melengkung, hover sway, atau pathfinding.
- Mekanisme keluar node setelah hold time (diputuskan diam sampai mati).
- Aset final dan efek suara.
