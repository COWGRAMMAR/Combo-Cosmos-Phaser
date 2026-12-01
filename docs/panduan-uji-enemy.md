# Panduan Uji Enemy — Combo-Cosmos-Phaser

Dokumen ini merangkum cara menguji seluruh enemy yang sudah diimplementasikan: **Grunt (Tipe 1)** dan **3 varian Tipe 2 statis** (Machine Gun, Sharpshooter, Missile Cruiser). Semua konfigurasi diambil dari `config/*Config.ts` dan `EnemyTestConfig.ts`.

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
| **8** | Ganti bahasa (EN/ID) — jalan saat pause |
| **Z–N** | Spawn power-up: Z=Lane, X=AtkSpeed, C=Shield, V=Laser, B=Bomb, N=Life |
| **1/2/3** | Gunakan slot power-up 1/2/3 |
| **E + 1/2/3** | Buang slot power-up 1/2/3 |

---

## 3. Enemy Test Harness (`EnemyTestConfig`)

File: `src/game/config/EnemyTestConfig.ts`

```typescript
export const EnemyTestConfig = {
    enabled: true,
    enemies: {
        grunt:        { enabled: false, scenario: 'single' },
        machineGun:   { enabled: true },
        sharpshooter: { enabled: true },
        missileCruiser: { enabled: true }
    },
    resetKey: 'R',
    resetKeyEnabled: true
};
```

### Cara pakai
1. Ubah `enabled: true/false` per enemy di `EnemyTestConfig.ts`
2. Simpan file → Vite HMR reload otomatis
3. Tekan **R** untuk reset/spawn ulang semua enemy yang `enabled: true`
4. Grunt butuh `scenario` dipilih: `'single' | 'wall' | 'stream' | 'rain'`

> **Catatan:** Hanya **satu** scenario Grunt yang aktif per run. Tipe 2 statis tidak pakai scenario — muncul di posisi config masing-masing.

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

## 5. Machine Gun (Tipe 2 — Static, Aim/Burst Spread)

**File:** `src/game/config/MachineGunConfig.ts`  
**Tier:** `elite` | **HP:** 120 | **Body Radius:** 28  
**Posisi:** Tengah play area (X=530, Y=30% = 324)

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
- Garis dari turret ke posisi player real-time

### Checklist Uji
- [ ] Spawn di posisi config (tengah, Y=324)
- [ ] Turret rotasi smooth mengikuti player
- [ ] Fase Aim 3 detik: **tidak ada peluru** keluar
- [ ] Fase Burst 0.6 detik: 3 gelombang (200ms interval), tiap gelombang 3 peluru spread ±15°
- [ ] Peluru kecepatan 220, lurus (tanpa homing)
- [ ] Kembali ke Aim setelah Burst habis
- [ ] HP 120, mati setelah damage cukup, event `ENEMY_KILLED` terbang

---

## 6. Sharpshooter (Tipe 2 — Static, Charge/Volley)

**File:** `src/game/config/SharpshooterConfig.ts`  
**Tier:** `elite` | **HP:** 100 | **Body Radius:** 28  
**Posisi:** Kanan Machine Gun (X=750, Y=324)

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

### Checklist Uji
- [ ] Spawn di posisi config (kanan, X=750, Y=324)
- [ ] Turret rotasi smooth mengikuti player
- [ ] Fase Charge 2 detik: garis telegraph **putus-putus** dari turret ke player, alpha naik 0.2→0.85
- [ ] Volley instan: 3 peluru spread ±15° sekaligus, kecepatan **2000** (hampir instan hit)
- [ ] Cooldown 2 detik sebelum charge berikutnya
- [ ] HP 100, mati setelah damage cukup

---

## 7. Missile Cruiser (Tipe 2 — Static, Aim/Burst Homing Salvo)

**File:** `src/game/config/MissileCruiserConfig.ts`  
**Tier:** `elite` | **HP:** 120 | **Body Radius:** 28  
**Posisi:** Kiri Machine Gun (X=310, Y=324)

### Visual
- **Badan:** Lingkaran radius 28 (placeholder hijau `0x4ade80`)
- **Turret:** Kotak 34×22 (placeholder hijau muda `0x86efac`), child di tengah badan

### Siklus Serangan (Aim → Burst → Aim → ...)
| Fase | Durasi | Perilaku |
|------|--------|----------|
| **Aim** | `aimDurationMs: 2000ms` | Turret lock ke player, **tidak menembak** |
| **Burst** | `burstDurationMs: 5000ms` | Salvo misil tiap `salvoIntervalMs` |

### Weapon (Salvo)
| Parameter | Nilai | Keterangan |
|-----------|-------|------------|
| `salvoIntervalMs` | 500ms | Jeda antar salvo saat burst |
| `missilesPerSalvo` | 3 | Misil per salvo |
| `spreadAngleDeg` | 60° | Total sebaran (center ±30°) |
| `missileSpeed` | **320 px/detik** | Lebih cepat dari peluru biasa |
| `muzzleOffset` | 26 px | |

### Homing (Misil Penjejak)
| Parameter | Nilai | Keterangan |
|-----------|-------|------------|
| `homingDurationMs` | 2200ms | Durasi belok ke player |
| `steerRadPerSec` | 2.4 rad/s | Kecepatan belok (~137°/detik) |

> **Mekanisme:** Misil spawn dengan velocity awal ke arah player saat itu. Selama 2.2 detik, misil membelok (`homingMoveStep`) mengikuti posisi **real-time** player. Setelah habis, lurus terus.

### Debug Visual (F1 Overlay)
- **Garis aim:** Warna `0x4ade80` (hijau), alpha 0.45, tebal 2px

### Checklist Uji
- [ ] Spawn di posisi config (kiri, X=310, Y=324)
- [ ] Turret rotasi smooth mengikuti player
- [ ] Fase Aim 2 detik: **tidak ada misil** keluar
- [ ] Fase Burst 5 detik: salvo 3 misil tiap 500ms (total ~10 salvo)
- [ ] Tiap salvo: 3 misil spread ±30° dari arah player
- [ ] Misil **homing aktif 2.2 detik**: belok mengikuti player bergerak
- [ ] Kecepatan misil 320 (lebih cepat dari player 360? → ya, mendekati)
- [ ] Setelah 2.2 detik misil lurus terus (tidak homing)
- [ ] HP 120, mati setelah damage cukup

---

## 8. Ringkasan Posisi Tipe 2 (Play Area 1060×1080)

```
X=310 (centerX - 220)     X=530 (centerX)        X=750 (centerX + 220)
┌──────────────────┐      ┌──────────────────┐    ┌──────────────────┐
│  MISSILE CRUISER │      │  MACHINE GUN     │    │  SHARPSHOOTER    │
│  (Hijau)         │      │  (Biru)          │    │  (Merah/Oranye)  │
│  Aim/Burst       │      │  Aim/Burst       │    │  Charge/Volley   │
│  Homing Salvo    │      │  Spread Bullet   │    │  Telegraph       │
└──────────────────┘      └──────────────────┘    └──────────────────┘
        Y = 324 (30% height)         Y = 324                 Y = 324
```

Semua Tipe 2: `bodyRadius: 28`, `turret: 34×22`, `muzzleOffset: 26`, `tier: 'elite'`

---

## 9. Debug Stress Test (F2/F3)

| Tombol | Jumlah Peluru | Tujuan |
|--------|---------------|--------|
| **F2** | 1000 | Baseline performa pool & collision |
| **F3** | 3000 | Batas pool (10k) & FPS drop |

Peluru stress **bukan** dari enemy — langsung di-spawn `EnemyBulletManager` untuk uji beban murni.

---

## 10. Reset & Ulang

- **Tekan R** → Semua enemy `enabled: true` di `EnemyTestConfig` di-spawn ulang di posisi config
- Grunt pakai `scenario` yang dipilih
- Tipe 2 statis selalu di posisi tetap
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
position: { x: centerX, y: height*0.3 }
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
position: { x: centerX+220, y: height*0.3 }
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
position: { x: centerX-220, y: height*0.3 }
weapon: {
  aimDurationMs: 2000, burstDurationMs: 5000, salvoIntervalMs: 500,
  missilesPerSalvo: 3, spreadAngleDeg: 60, missileSpeed: 320, muzzleOffset: 26
}
homing: { homingDurationMs: 2200, steerRadPerSec: 2.4 }
```

---

## 12. Troubleshooting Umum

| Gejala | Penyebab | Solusi |
|--------|----------|--------|
| Enemy tidak muncul | `enabled: false` di `EnemyTestConfig` | Set `true`, save, tekan R |
| Grunt tidak spawn | `scenario` tidak valid | Pilih `'single'\|'wall'\|'stream'\|'rain'` |
| Misil tidak homing | `steerRadPerSec` terlalu kecil/besar | Cek `homing.steerRadPerSec: 2.4` |
| Peluru tidak hit player | `player.isDamageImmune()` atau shield | Cek i-frame/shield, matikan power-up Shield |
| FPS drop drastis | Pool overflow | Cek `DebugConfig.stress.heavy`, kurangi angka |
| Garis aim tidak tampil | `DebugConfig.enabled: false` | Set `true` di `DebugConfig.ts` |

---

## 13. File Terkait

| File | Peran |
|------|-------|
| `src/game/config/EnemyTestConfig.ts` | Master switch tiap enemy + reset key |
| `src/game/config/GruntConfig.ts` | Semua parameter Grunt (Tipe 1) |
| `src/game/config/MachineGunConfig.ts` | Parameter Machine Gun (Tipe 2) |
| `src/game/config/SharpshooterConfig.ts` | Parameter Sharpshooter (Tipe 2) |
| `src/game/config/MissileCruiserConfig.ts` | Parameter Missile Cruiser (Tipe 2) |
| `src/game/config/DebugConfig.ts` | Tombol debug, styling garis aim, stress test |
| `src/game/systems/enemy/EnemyTestRunner.ts` | Eksekusi spawn/die/reset per config |
| `src/game/scenes/Game.ts` | Wiring: `enemyTestRunner.update(delta)` di loop |
| `docs/panduan-uji-grunt.md` | Detail khusus Grunt (lama, masih berlaku) |
| `docs/enemy-api.md` | Kontrak `takeDamage`, `ENEMY_KILLED`, scoring |

---

**Versi:** 2026-12-01  
**Branch:** `enemy-tier2-static-complete`  
**Status:** 3/3 Tipe 2 statis selesai (Machine Gun, Sharpshooter, Missile Cruiser)