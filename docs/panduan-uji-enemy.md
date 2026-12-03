# Panduan Uji Enemy — Combo-Cosmos-Phaser

Dokumen ini merangkum cara menguji seluruh enemy yang sudah diimplementasikan: **Grunt (Tipe 1)** dan **3 varian Tipe 2 dengan gerak anchoring** (Machine Gun, Sharpshooter, Missile Cruiser). Semua konfigurasi diambil dari `config/*Config.ts`, `Tier2MovementConfig.ts`, dan `EnemyTestConfig.ts`.

---

## 1. Persiapan

```bash
# Install (Bun wajib)
bun install

# Jalankan dev server
bun run dev
# Buka http://localhost:8080
```

Masuk ke scene `Game` (lewati MainMenu). Semua uji dilakukan di scene ini.

---

## 2. Tombol Debug Global

| Tombol | Fungsi |
|--------|--------|
| **F1** | Toggle overlay statistik (pool, FPS, nyawa, dll) |
| **F2** | Spawn 1000 peluru musuh (stress ringan) |
| **F3** | Spawn 3000 peluru musuh (stress berat) |
| **F4** | Siklus jumlah jalur tembak pemain (1–5) |
| **4** | Spawn 1 Machine Gun Tier 2 |
| **5** | Spawn 1 Sharpshooter Tier 2 |
| **6** | Spawn 1 Missile Cruiser Tier 2 |
| **8** | Ganti bahasa (EN/ID) — jalan saat pause |
| **Z–N** | Spawn power-up: Z=Lane, X=AtkSpeed, C=Shield, V=Laser, B=Bomb, N=Life |
| **1/2/3** | Gunakan slot power-up 1/2/3 |
| **E + 1/2/3** | Buang slot power-up 1/2/3 |
| **R** | Reset: bersihkan semua Tier 2 + node + peluru, ulangi skenario Grunt |

---

## 3. Enemy Test Harness (`EnemyTestConfig`)

File: `src/game/config/EnemyTestConfig.ts`

```typescript
export const EnemyTestConfig = {
    enabled: true,
    enemies: {
        grunt:        { enabled: false, scenario: 'single' },
        machineGun:   { enabled: false },
        sharpshooter: { enabled: false },
        missileCruiser: { enabled: false }
    },
    tier2PoolSizePerType: 8,
    resetKey: 'R',
    resetKeyEnabled: true
};
```

### Cara pakai
1. Tier 2 default **tidak auto-spawn**; tekan `4`/`5`/`6` di scene `Game` untuk memunculkan unit.
2. Kalau ingin auto-spawn saat reset, ubah `enabled: true` untuk jenis terkait.
3. Grunt butuh `scenario` dipilih: `'single' | 'wall' | 'stream' | 'rain'`.
4. Tekan **R** untuk membersihkan semua Tier 2 + node dan mengulang skenario Grunt.

> **Catatan:** Hanya **satu** scenario Grunt yang aktif per run. Tier 2 memakai node bersama, bukan posisi config `position`. Posisi `position` pada config tiap jenis tinggal nilai awal konstruksi dan tidak dipakai saat spawn.

### Alur cepat uji Tier 2

1. Masuk `Game` dan tekan **F1** — enam node anchoring tampil berwarna abu-abu (kosong).
2. Tekan **4** / **5** / **6** untuk mengambil satu unit idle dari pool (maksimal 8 unit per jenis; kalau habis, hotkey tidak berefek).
3. Unit lahir di `y = -48`, X acak `80..980`, memesan node kosong terdekat, lalu terbang ke sana. Node berubah kuning saat dipesan dan hijau saat unit tiba.
4. Unit diam di node sampai mati. Node dilepas saat unit mati, despawn, atau `R` ditekan.
5. Kalau keenam node penuh, unit baru overflow lurus ke bawah dan despawn di `y = 1128`; garis aim F1 tetap mengikuti unit ini.
6. **Serangan sudah berjalan sejak spawn**, tetapi peluru pertama baru keluar saat fase Aim/Charge selesai. Jarak entry hanya ~1,2–1,6 detik, lebih pendek dari timer Aim/Charge (2–5 detik), jadi pada config default tembakan biasanya terlihat setelah unit tiba di node.

Detail node ada di bagian 8, sedangkan parameter serangan per jenis ada di bagian 5–7.

---

## 4. Grunt (Tipe 1 — Basic Unit)

**File:** `src/game/config/GruntConfig.ts`  
**Tier:** `common` | **HP:** 30 | **Body Radius:** 20 | **Pool:** 96

### Parameter Umum
| Parameter | Nilai | Keterangan |
|-----------|-------|------------|
| `tier` | `'common'` | Basis skor, rasio nuke |
| `maxHp` | 30 | |
| `bodyRadius` | 20 | Hitbox lingkaran |
| `despawnY` | `playHeight + 48` | Dihapus saat lewat batas bawah |
| `spawnMargin` | 48 | Spawn di Y = -48 (di atas layar) |
| `poolSize` | 96 | Prewarm saat boot |

### Weapon (Grunt)
| Parameter | Nilai | Keterangan |
|-----------|-------|------------|
| `aimMode` | `'targeted'` | `'down'` = ikuti gerak, `'targeted'` = ke player |
| `fireIntervalMs` | 1000 | Jeda antar tembak |
| `initialFireDelayMs` | 700 | Jeda tembak pertama |
| `bulletSpeed` | 250 | px/detik |
| `muzzleOffsetY` | 18 | Jarak muzzle dari pusat |

### Pola Formasi (Scenario)

#### 4.1 Single (`scenario: 'single'`)
Satu Grunt meluncur lurus ke bawah dari tengah.
| Parameter | Nilai |
|-----------|-------|
| `spawnX` | Tengah play area (530) |
| `moveSpeed` | 140 px/detik |
| `moveAngleDeg` | 0 (lurus bawah) |

#### 4.2 Wall (`scenario: 'wall'`)
Baris horizontal beberapa Grunt, turun serentak.
| Parameter | Nilai |
|-----------|-------|
| `count` | 3 unit |
| `spacing` | 84 px antar pusat |
| `centerX` | Tengah play area |
| `moveSpeed` | 120 px/detik |
| `moveAngleDeg` | 0 |

#### 4.3 Stream (`scenario: 'stream'`)
Kolom vertikal, unit muncul berurutan.
| Parameter | Nilai |
|-----------|-------|
| `count` | 10 unit |
| `spacing` | 72 px vertikal |
| `streamDelayMs` | 200 ms antar unit |
| `spawnX` | Tengah play area |
| `moveSpeed` | 150 px/detik |
| `moveAngleDeg` | 0 |

#### 4.4 Rain (`scenario: 'rain'`)
Mengulang satu pola dasar berulang kali.
| Parameter | Nilai |
|-----------|-------|
| `type` | `'wall'` (bisa ganti `'single'`/`'stream'`) |
| `spawnX` | Tengah play area |
| `count` | 10 pola |
| `intervalMs` | 1000 ms antar pola |
| `jitterMs` | 0 (tidak acak) |

---

## 5. Machine Gun (Tipe 2 — Anchoring, Aim/Burst Spread)

**File:** `src/game/config/MachineGunConfig.ts`  
**Tier:** `elite` | **HP:** 120 | **Body Radius:** 28  
**Spawn:** hotkey `4`; lahir di `y = -48`, X acak `80..980`, lalu menempati node kosong terdekat.

### Visual
- **Badan:** Lingkaran radius 28 (placeholder biru)
- **Turret:** Kotak 34×22 (placeholder cyan), child di tengah badan, rotasi mengikuti player

### Siklus Serangan (Aim → Burst → Aim → ...)
| Fase | Durasi | Perilaku |
|------|--------|----------|
| **Aim** | `aimDurationMs: 3000ms` | Turret lock ke player, **tidak menembak** |
| **Burst** | `burstDurationMs: 600ms` | Tembak gelombang tiap `fireIntervalMs` |

### Weapon (Burst)
| Parameter | Nilai | Keterangan |
|-----------|-------|------------|
| `fireIntervalMs` | 200ms | Jeda antar gelombang saat burst |
| `bulletsPerWave` | 3 | Peluru per gelombang |
| `spreadAngleDeg` | 30° | Total sebaran (center ±15°) |
| `bulletSpeed` | 220 px/detik | Lebih lambat dari Sharpshooter |
| `muzzleOffset` | 26 px | Jarak spawn dari pusat badan |

### Debug Visual (F1 Overlay)
- **Garis aim:** Warna `0x00ff96` (hijau muda), alpha 0.3, tebal 2px
- Satu garis per unit aktif dari badan ke posisi player, termasuk saat unit masih terbang; garis ini berbeda dengan telegraph serangan

### Checklist Uji
- [ ] Tekan `4` → unit muncul dari atas, terbang ke node terdekat; timer Aim sudah berjalan sejak spawn
- [ ] Sampai di node → berhenti, turret rotasi smooth mengikuti player
- [ ] Fase Aim 3 detik: **tidak ada peluru** keluar (termasuk saat entry, karena jarak tempuh < 2 detik)
- [ ] Fase Burst 0.6 detik: 3 gelombang (200ms interval), tiap gelombang 3 peluru spread ±15°
- [ ] Peluru kecepatan 220, lurus (tanpa homing)
- [ ] Kembali ke Aim setelah Burst habis
- [ ] HP 120, mati setelah damage cukup, event `ENEMY_KILLED` terbang, node langsung bebas

---

## 6. Sharpshooter (Tipe 2 — Anchoring, Charge/Volley)

**File:** `src/game/config/SharpshooterConfig.ts`  
**Tier:** `elite` | **HP:** 100 | **Body Radius:** 28  
**Spawn:** hotkey `5`; lahir di `y = -48`, X acak `80..980`, lalu menempati node kosong terdekat.

### Visual
- **Badan:** Lingkaran radius 28 (placeholder merah)
- **Turret:** Kotak 34×22 (placeholder oranye), child di tengah badan
- **Telegraph:** Garis putus-putus dari turret ke player selama charge

### Siklus Serangan (Charge → Volley → Charge → ...)
| Fase | Durasi | Perilaku |
|------|--------|----------|
| **Charge** | `chargeDurationMs: 2000ms` | Turret lock ke player, **garis telegraph** tampil, **tidak menembak** |
| **Volley** | Instan | Lepas `bulletsPerVolley` sekaligus, lalu cooldown = `chargeDurationMs` |

### Weapon (Volley)
| Parameter | Nilai | Keterangan |
|-----------|-------|------------|
| `bulletsPerVolley` | 3 | Peluru per volley |
| `spreadAngleDeg` | 30° | Total sebaran (center ±15°) |
| `bulletSpeed` | **2000 px/detik** | Sangat cepat (hitscan-like) |
| `muzzleOffset` | 26 px | |

### Telegraph (Garis Bidik)
| Parameter | Nilai |
|-----------|-------|
| `color` | `0xffb347` (oranye hangat) |
| `alphaFrom` | 0.2 (awal charge) |
| `alphaTo` | 0.85 (sebelum volley) |
| `lineWidth` | 1 px |
| `dashLength` | 12 px |
| `gapLength` | 10 px |

### Debug Visual (F1 Overlay)
- **Garis aim:** Warna `0x4da6ff` (biru), alpha 0.45, tebal 2px
- Garis aim debug ini berbeda dengan telegraph oranye yang dipakai serangan

### Checklist Uji
- [ ] Tekan `5` → unit muncul dari atas, terbang ke node terdekat; charge dimulai sejak spawn dan telegraph ikut tampil saat entry
- [ ] Sampai di node → berhenti; turret rotasi smooth mengikuti player
- [ ] Fase Charge 2 detik: garis telegraph **putus-putus** dari turret ke player, alpha naik 0.2→0.85
- [ ] Volley instan: 3 peluru spread ±15° sekaligus, kecepatan **2000** (hampir instan hit)
- [ ] Cooldown 2 detik sebelum charge berikutnya
- [ ] HP 100, mati setelah damage cukup, node langsung bebas

---

## 7. Missile Cruiser (Tipe 2 — Anchoring, Aim/Burst Homing Salvo)

**File:** `src/game/config/MissileCruiserConfig.ts`  
**Tier:** `elite` | **HP:** 120 | **Body Radius:** 28  
**Spawn:** hotkey `6`; lahir di `y = -48`, X acak `80..980`, lalu menempati node kosong terdekat.

### Visual
- **Badan:** Lingkaran radius 28 (placeholder hijau `0x4ade80`)
- **Turret:** Kotak 34×22 (placeholder hijau muda `0x86efac`), child di tengah badan

### Siklus Serangan (Aim → Burst → Aim → ...)
| Fase | Durasi | Perilaku |
|------|--------|----------|
| **Aim** | `aimDurationMs: 5000ms` | Turret lock ke player, **tidak menembak** |
| **Burst** | `burstDurationMs: 300ms` | Salvo misil tiap `salvoIntervalMs` |

### Weapon (Salvo)
| Parameter | Nilai | Keterangan |
|-----------|-------|------------|
| `salvoIntervalMs` | 100ms | Jeda antar salvo saat burst |
| `missilesPerSalvo` | 3 | Misil per salvo |
| `spreadAngleDeg` | 60° | Total sebaran (center ±30°) |
| `missileSpeed` | **320 px/detik** | Lebih cepat dari peluru biasa |
| `muzzleOffset` | 26 px | |

### Homing (Misil Penjejak)
| Parameter | Nilai | Keterangan |
|-----------|-------|------------|
| `homingDurationMs` | 10000ms | Durasi belok ke player |
| `steerRadPerSec` | 1.5 rad/s | Kecepatan belok (~86°/detik) |

> **Mekanisme:** Misil spawn dengan velocity awal ke arah player saat itu. Selama 10 detik, misil membelok (`homingMoveStep`) mengikuti posisi **real-time** player. Setelah habis, lurus terus.

### Debug Visual (F1 Overlay)
- **Garis aim:** Warna `0x4ade80` (hijau), alpha 0.45, tebal 2px

### Checklist Uji
- [ ] Tekan `6` → unit muncul dari atas, terbang ke node terdekat; timer Aim berjalan sejak spawn, misil baru keluar setelah 5 detik
- [ ] Sampai di node → berhenti; turret rotasi smooth mengikuti player
- [ ] Fase Aim 5 detik: **tidak ada misil** keluar (termasuk saat entry)
- [ ] Fase Burst 0.3 detik: salvo 3 misil tiap 100ms
- [ ] Tiap salvo: 3 misil spread ±30° dari arah player
- [ ] Misil **homing aktif 10 detik**: belok mengikuti player bergerak
- [ ] Setelah 10 detik misil lurus terus (tidak homing)
- [ ] HP 120, mati setelah damage cukup, node langsung bebas

---

## 8. Node Anchoring Tipe 2 (Play Area 1060×1080)

```
              X=265            X=530            X=795
        ┌──────────────┬──────────────┬──────────────┐
 Y=170  │    node 0    │    node 1    │    node 2    │
        ├──────────────┼──────────────┼──────────────┤
 Y=310  │    node 3    │    node 4    │    node 5    │
        └──────────────┴──────────────┴──────────────┘
```

- Keenam node dipakai bersama oleh Machine Gun, Sharpshooter, dan Missile Cruiser.
- Satu node hanya boleh dipakai satu unit; unit memilih node kosong **terdekat** dari titik spawn.
- Unit masuk dari `y = -48` dengan X acak `80..980`, terbang dengan `entrySpeed` 180 px/detik, lalu diam sampai mati.
- Kalau semua node penuh, unit baru overflow lurus ke bawah dengan `overflowSpeed` 160 px/detik dan despawn di `y = 1128`.
- Booking node yang tidak kunjung tiba dilepas setelah `bookingTimeoutMs` 5 detik (memakai delta game, jadi beku saat pause).
- Warna lingkaran saat F1 aktif: abu-abu `0x64748b` = kosong, kuning `0xfacc15` = dipesan, hijau `0x22c55e` = terisi.
- Timer serangan berjalan sejak spawn, tapi tembakan baru muncul saat fase Aim/Charge berakhir; dengan jarak tempuh < 2 detik, unit biasanya sudah tiba di node sebelum menembak.

Semua Tipe 2: `bodyRadius: 28`, `turret: 34×22`, `muzzleOffset: 26`, `tier: 'elite'`

Nilai node dan gerak ada di `src/game/config/Tier2MovementConfig.ts`, bukan di config masing-masing jenis.

---

## 9. Debug Stress Test (F2/F3)

| Tombol | Jumlah Peluru | Tujuan |
|--------|---------------|--------|
| **F2** | 1000 | Baseline performa pool & collision |
| **F3** | 3000 | Batas pool (10k) & FPS drop |

Peluru stress **bukan** dari enemy — langsung di-spawn `EnemyBulletManager` untuk uji beban murni.

---

## 10. Reset & Ulang

- **Tekan R** → semua unit Tier 2 dimatikan, semua node dikosongkan, peluru musuh dibersihkan
- Skenario Grunt dijalankan ulang sesuai `scenario` yang dipilih
- Tier 2 hanya muncul lagi kalau flag `enabled` jenisnya dinyalakan; default mati, jadi pakai `4/5/6` untuk spawn manual
- Player direset ke tengah bawah, nyawa penuh, combo 0

---

## 11. Config Cepat (Quick Reference)

### Grunt
```typescript
// GruntConfig.ts
tier: 'common', maxHp: 30, bodyRadius: 20
weapon: { aimMode: 'targeted', fireIntervalMs: 1000, bulletSpeed: 250 }
single: { moveSpeed: 140 }
wall:   { count: 3, spacing: 84, moveSpeed: 120 }
stream: { count: 10, spacing: 72, streamDelayMs: 200, moveSpeed: 150 }
rain:   { type: 'wall', count: 10, intervalMs: 1000 }
```

### Machine Gun
```typescript
// MachineGunConfig.ts
tier: 'elite', maxHp: 120, bodyRadius: 28
// position tidak dipakai saat spawn; unit memakai node dari Tier2MovementConfig
weapon: {
  aimDurationMs: 3000, burstDurationMs: 600,
  fireIntervalMs: 200, bulletsPerWave: 3,
  spreadAngleDeg: 30, bulletSpeed: 220, muzzleOffset: 26
}
```

### Sharpshooter
```typescript
// SharpshooterConfig.ts
tier: 'elite', maxHp: 100, bodyRadius: 28
// position tidak dipakai saat spawn; unit memakai node dari Tier2MovementConfig
weapon: {
  chargeDurationMs: 2000, bulletsPerVolley: 3,
  spreadAngleDeg: 30, bulletSpeed: 2000, muzzleOffset: 26
}
telegraph: { color: 0xffb347, alphaFrom: 0.2, alphaTo: 0.85, dashLength: 12, gapLength: 10 }
```

### Missile Cruiser
```typescript
// MissileCruiserConfig.ts
tier: 'elite', maxHp: 120, bodyRadius: 28
// position tidak dipakai saat spawn; unit memakai node dari Tier2MovementConfig
weapon: {
  aimDurationMs: 5000, burstDurationMs: 300, salvoIntervalMs: 100,
  missilesPerSalvo: 3, spreadAngleDeg: 60, missileSpeed: 320, muzzleOffset: 26
}
homing: { homingDurationMs: 10000, steerRadPerSec: 1.5 }
```

### Anchoring (semua Tier 2)
```typescript
// Tier2MovementConfig.ts
nodes: [ (265,170), (530,170), (795,170), (265,310), (530,310), (795,310) ]
activeNodeCount: 6, selection: 'nearest'
entrySpeed: 180, overflowSpeed: 160, overflowAngleDeg: 0
spawnMargin: 48, spawnXRange: { min: 80, max: 980 }
bookingTimeoutMs: 5000, despawnY: 1128
```

---

## 12. Troubleshooting Umum

| Gejala | Penyebab | Solusi |
|--------|----------|--------|
| Tier 2 tidak muncul | Auto-spawn memang dimatikan | Tekan `4`/`5`/`6`, atau set `enabled: true` lalu `R` |
| Semua Tier 2 lewat ke bawah | Keenam node sedang dipakai/booking belum lepas | Normal (overflow); bunuh unit atau tekan `R` |
| Unit berhenti di tepi bawah | `setCollideWorldBounds` masih aktif | Pastikan `Tier2Enemy` mematikan world bounds |
| Node tidak pernah bebas | `die()` tidak melepas node | Cek `AnchoringMovement.release()` dipanggil |
| Grunt tidak spawn | `scenario` tidak valid | Pilih `'single'\|'wall'\|'stream'\|'rain'` |
| Misil tidak homing | `steerRadPerSec` terlalu kecil/besar | Cek `homing.steerRadPerSec: 1.5` |
| Peluru tidak hit player | `player.isDamageImmune()` atau shield | Cek i-frame/shield, matikan power-up Shield |
| FPS drop drastis | Pool overflow | Cek `DebugConfig.stress.heavy`, kurangi angka |
| Garis aim/node tidak tampil | `DebugConfig.enabled: false` atau overlay F1 mati | Set `true` dan tekan F1 |

---

## 13. File Terkait

| File | Peran |
|------|-------|
| `src/game/config/EnemyTestConfig.ts` | Master switch tiap enemy, pool Tier 2, reset key |
| `src/game/config/Tier2MovementConfig.ts` | Node anchoring, kecepatan entry/overflow, rentang spawn, timeout |
| `src/game/config/GruntConfig.ts` | Semua parameter Grunt (Tipe 1) |
| `src/game/config/MachineGunConfig.ts` | Parameter serangan Machine Gun (Tipe 2) |
| `src/game/config/SharpshooterConfig.ts` | Parameter serangan Sharpshooter (Tipe 2) |
| `src/game/config/MissileCruiserConfig.ts` | Parameter serangan Missile Cruiser (Tipe 2) |
| `src/game/config/DebugConfig.ts` | Tombol debug (termasuk `4/5/6`), styling aim & node, stress test |
| `src/game/entities/enemy/Tier2Enemy.ts` | Base badan, turret, aim, lifecycle anchoring |
| `src/game/entities/enemy/movement/AnchoringNodeManager.ts` | Status 6 node, booking, timeout, release |
| `src/game/entities/enemy/movement/AnchoringMovement.ts` | Gerak entry/anchor/overflow per unit |
| `src/game/systems/enemy/Tier2SpawnManager.ts` | Pool 8 unit/jenis + spawn/reset/update |
| `src/game/systems/enemy/EnemyTestRunner.ts` | Eksekusi spawn/reset Grunt dan Tier 2 |
| `src/game/scenes/Game.ts` | Wiring: manager, hotkey, debug render, reset |
| `docs/panduan-uji-grunt.md` | Detail khusus Grunt (lama, masih berlaku) |
| `docs/enemy-api.md` | Kontrak `takeDamage`, `ENEMY_KILLED`, scoring |

---

**Versi:** 2026-12-02  
**Branch:** `dev`  
**Status:** Grunt + 3 varian Tipe 2 dengan gerak anchoring node, spawn manual lewat hotkey `4/5/6`; config gerak: `Tier2MovementConfig.ts`