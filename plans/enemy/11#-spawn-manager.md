# 11# — Spawn Manager (Sesi Spawn 1 Wave)

- **Status:** rencana (belum diimplementasi)
- **Tanggal:** 2026-12-13
- **Tujuan:** menambah `SpawnManager` sebagai simulator **1 sesi spawn** (dipakai/dikontrol `WaveManager` nanti), dengan interval acak dan paket enemy yang bersih.

## 1. Konteks

Layer yang disepakati:

`EnemyManager -> SpawnManager -> WaveManager`

`EnemyManager` sudah ada (`src/game/systems/enemy/EnemyManager.ts`) dan menjadi eksekutor spawn aktual.

## 2. Keputusan yang dikunci

| # | Keputusan |
|---|---|
| 1A | Tiap interval spawn = **1 paket**. |
| 2A | Spawn pertama langsung saat `startSession()` (detik 0). |
| 3A | Saat durasi habis, yang selesai hanya **produksi spawn**. Enemy yang sudah ada di canvas **tidak dihapus**. |
| 4 | “Paket” = **1 definisi enemy** (1 varian enemy + parameternya), bukan kumpulan banyak enemy. Sesi punya daftar paket; tiap tick memilih 1 paket dari daftar. |
| 5 | Pemilihan default: acak berbobot (`weight`, default 1). |
| 6A | Satuan update: `deltaMs` (milidetik). |

## 3. API yang ditargetkan

File: `src/game/systems/enemy/SpawnManager.ts`

```ts
export type SpawnEnemyKind = 'grunt' | 'machineGun' | 'sharpshooter' | 'missileCruiser';

export type EnemySpawnPackage =
  | { kind: 'grunt'; params?: GruntSpawnParams; weight?: number }
  | { kind: 'machineGun'; params?: MachineGunSpawnParams; weight?: number }
  | { kind: 'sharpshooter'; params?: SharpshooterSpawnParams; weight?: number }
  | { kind: 'missileCruiser'; params?: MissileCruiserSpawnParams; weight?: number };

export interface SpawnSessionConfig {
  durationSec: number;
  minIntervalSec: number;
  maxIntervalSec: number;
  packages: EnemySpawnPackage[];
  onFinished?: () => void;
}

export class SpawnManager {
  constructor(enemyManager: EnemyManager) {}
  startSession(config: SpawnSessionConfig): void;
  update(deltaMs: number): void;
  stopSession(): void;
  isRunning(): boolean;
  isFinished(): boolean;
  getRemainingSec(): number;
}
```

## 4. Perilaku

- `startSession(config)`:
  - hentikan/reset state sesi lama.
  - validasi minimum: `durationSec >= 0`, `minIntervalSec >= 0`, `maxIntervalSec >= minIntervalSec`, `packages.length > 0`.
  - set `running=true`, `finished=false`, `remainingSec=durationSec`.
  - spawn 1 paket langsung (tick pertama).
  - roll interval berikutnya secara acak dalam rentang `minIntervalSec..maxIntervalSec`.
- `update(deltaMs)`:
  - jika tidak running, return.
  - kurangi `remainingSec` sebesar `deltaMs/1000`.
  - akumulasi waktu spawn; saat timer spawn lewat, spawn 1 paket lalu roll interval baru (pakai `while` untuk delta besar).
  - saat `remainingSec <= 0`: `running=false`, `finished=true`, panggil `onFinished()` sekali.
  - **tidak** menghapus/despawn enemy yang sudah ada.
- `stopSession()`:
  - `running=false`, `finished=false` (beda dari selesai normal), tidak panggil `onFinished()`.
  - tidak menghapus enemy yang sudah ada.
- Pemilihan paket: acak berbobot (`weight` default 1).

## 5. Perubahan file

1. `src/game/systems/enemy/SpawnManager.ts` (baru) — class + tipe paket/config.
2. `src/game/systems/enemy/EnemyManager.ts` — ekspor tipe param spawn yang dibutuhkan SpawnManager (jika belum diekspor rapi).
3. `docs/struktur-file.md` — tambah `SpawnManager.ts`.

## 6. Non-goal

- Tidak membuat `WaveManager`.
- Tidak mengubah perilaku spawn musuh yang sudah ada.
- Tidak menghapus enemy saat sesi selesai/stop.
- Tidak menambah sistem save/wave event.

## 7. Verifikasi

### 7.1 Uji 1 fase spawn dulu (sebelum integrasi WaveManager)
Tujuan: memastikan 1 sesi spawn bekerja sendiri lewat `SpawnManager` + `EnemyManager`.

1. Jalankan `npm run dev`, buka game, lalu buka DevTools Console.
2. Ambil manager dari scene:
   - `const gameScene = Phaser.GAMES[0].scene.getScene('Game');`
   - `const em = gameScene.getEnemyManager();`
3. Buat `SpawnManager` (setelah class diimplementasi; sementara bisa lewat wiring debug/console sesuai cara expose yang dipilih):
   - `const sm = new SpawnManager(em);`
4. Mulai 1 fase spawn (contoh 10 detik, interval 0.5–1.5 detik):
   - `sm.startSession({ durationSec: 10, minIntervalSec: 0.5, maxIntervalSec: 1.5, packages: [{ kind: 'grunt', weight: 1, params: { formasi: 'single' } }] });`
5. Pastikan spawn pertama langsung muncul saat `startSession()` dipanggil (detik 0).
6. Pastikan `sm.update(deltaMs)` dipanggil oleh game loop/wiring uji, lalu spawn berikutnya muncul dalam rentang 0.5–1.5 detik.
7. Selama sesi berjalan cek state: `sm.isRunning() === true`, `sm.isFinished() === false`, `sm.getRemainingSec()` turun.
8. Setelah 10 detik: `sm.isFinished() === true`, `sm.isRunning() === false`, dan tidak ada spawn baru.
9. Pastikan enemy yang sudah ter-spawn **tetap ada** di canvas (tidak di-clear saat sesi selesai).
10. Uji stop paksa: mulai sesi baru, panggil `sm.stopSession()` di tengah jalan; pastikan spawn berhenti, enemy lama tetap ada, dan status bukan "finished normal".
11. (Opsional) Uji pilihan paket berbobot dengan 2+ paket (grunt + tier2) dan pastikan keduanya bisa muncul.

### 7.2 Build/typecheck
- `npx tsc --noEmit`
- `npm run build`
