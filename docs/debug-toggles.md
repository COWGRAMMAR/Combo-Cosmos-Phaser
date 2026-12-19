# Debug Toggles — Daftar Tombol Debug

Status: diperbarui 2026-12-05 terhadap `debug/DebugConfig.ts`, `debug/DebugTools.ts`, `debug/DebugMode.ts`, `debug/DebugOverlay.ts`, `debug/ScoreDebug.ts`, `debug/PowerUpDebugPanel.ts`, dan `scenes/Game.ts`.
Dokumen ini menjawab: **tombol apa saja yang bisa dipakai saat game berjalan, dan apa efeknya.**

---

## 1. Alur toggle bertingkat

```
F1 (master) → [ / ] / \ / ; (pilih SATU mode) → panel langsung tampil → R T Y U F G H J (unit test, kecuali mode panel)
```

- `DebugConfig.enabled = false`: saat scene `Game` dibuat, debug **mati**, mode `none`, dan tidak ada panel yang tampil.
- `F1` menyalakan/mematikan seluruh debug. Saat dimatikan, mode di-reset `none` dan panel ikut hilang.
- Setelah F1, menekan **salah satu** tombol mode langsung mengaktifkan mode itu dan panel/legendnya langsung terlihat. **Tidak perlu menekan `;` dulu.**
- Ada **empat mode yang saling eksklusif**: `stress`, `powerup`, `score`, dan `panel`. Hanya satu yang aktif.
- Kalau mode A aktif lalu tombol mode B ditekan, **abaikan**. Untuk pindah mode, tekan tombol mode yang sedang aktif sampai kembali `none`, baru tekan mode lain.
- Menekan tombol mode yang sedang aktif lagi mematikan mode itu (kembali `none`) dan panelnya hilang.
- `;` sekarang adalah **mode panel ke-4**: teks debug stat umum yang tidak berkaitan dengan tiga panel lainnya. Mode ini tidak punya unit test, jadi legendnya kosong (`-`).
- Semua tombol dibaca via `keyboard.addKey` + `JustDown` di `DebugTools.update()` (dipanggil dari `Game.update()`), sehingga **mati saat game di-pause**. Tidak ada listener `window` dan tidak ada `window.__language`.

| Tombol | Fungsi | Syarat |
| ------ | ------ | ------ |
| `F1` | Nyalakan/matikan seluruh debug | Selalu |
| `[` (`OPEN_BRACKET`) | Masuk/keluar mode **stress** (bullet + enemy) | Debug aktif |
| `]` (`CLOSED_BRACKET`) | Masuk/keluar mode **power-up** | Debug aktif |
| `\` (`BACK_SLASH`) | Masuk/keluar mode **score** | Debug aktif |
| `;` (`SEMICOLON`) | Masuk/keluar mode **panel** ke-4 (stat umum) | Debug aktif |
| `I` | Spawn 1 Machine Gun Tier 2 | Debug aktif |
| `O` | Spawn 1 Sharpshooter Tier 2 | Debug aktif |
| `M` | Spawn 1 Missile Cruiser Tier 2 | Debug aktif |

Tombol `1`/`2`/`3` sengaja tidak dipakai debug karena merupakan slot gameplay (`InputAction.Slot1/2/3`). Tombol lama `8` (bahasa) dan `L` (overlay skor) sudah dihapus; bahasa tetap diganti lewat scene Settings.

---

## 2. Delapan slot unit test bersama

Makna tombol ditentukan **mode aktif**, bukan tombolnya sendiri. Mode `panel` tidak menjalankan unit test.

| Slot | Mode stress | Mode power-up | Mode score | Mode panel |
| ---- | ----------- | ------------- | ---------- | ---------- |
| `R` | Mulai/ulang skenario enemy | `Lane` | Kill common | *(kosong)* |
| `T` | Stress ringan (1000 peluru) | `AtkSpeed` | Kill elite | *(kosong)* |
| `Y` | Stress berat (3000 peluru) | `Shield` | Kill boss | *(kosong)* |
| `U` | Putar jalur tembak | `Laser` | Kill laser | *(kosong)* |
| `F` | Matikan pemain (force game over) | `Nuke` | Kill ram | *(kosong)* |
| `G` | *(cadangan)* | `Life` | Graze | *(kosong)* |
| `H` | *(cadangan)* | *(cadangan)* | Nuke 10 kill | *(kosong)* |
| `J` | *(cadangan)* | *(cadangan)* | Nuke 60 kill | *(kosong)* |

Slot `F` mode stress mengabaikan shield/i-frame dan tetap menjalankan urutan highscore → hapus run → GameOver.

Aksi lama `hit` (`P`) dan `reset skor` (`K`) tidak mendapat slot; reset skor bisa lewat restart scene. Skenario enemy **tidak auto-start** saat scene dibuat — tekan `R` pada mode stress. Jika `EnemyTestConfig.enabled = false`, slot `R` tidak melakukan apa pun.

### Spawn Tier 2 di luar slot mode

`I`/`O`/`M` adalah tombol unik yang **tidak termasuk delapan slot** dan tidak mengubah mode aktif. Syaratnya hanya debug menyala (F1). Mereka memanggil `Tier2SpawnManager.spawn(kind)` untuk mengambil satu unit idle dari pool (8 unit per jenis).

- Unit lahir di `y = -48`, X acak `80..980`, memesan node kosong terdekat dari 6 node yang dipakai bersama ketiga jenis.
- Terbang ke node dengan `entrySpeed` 50 px/detik, lalu diam sampai mati. Timer serangan berjalan sejak spawn, tetapi peluru pertama baru muncul saat fase Aim/Charge selesai.
- Kalau 6 node penuh, unit masuk `overflow` dan turun dengan `overflowSpeed` 50 px/detik sampai `despawnY = 1128`.
- Booking node dilepas otomatis setelah `bookingTimeoutMs` 10000 ms (akumulasi delta game, jadi beku saat pause).
- Node dilepas saat unit mati, despawn, atau `R` ditekan di mode stress.
- Posisi node dan parameter gerak ada di `src/game/config/Tier2MovementConfig.ts`.

---

## 3. Panel mengikuti mode

Panel langsung tampil begitu mode aktif; tidak ada toggle panel terpisah. `DebugOverlay` merangkai stat umum di semua mode, `ScoreDebug` hanya tampil di mode `score`, dan `PowerUpDebugPanel` hanya tampil di mode `powerup`.

| Mode aktif | Yang tampil | Isi |
| ---------- | ----------- | --- |
| `stress` (`[`) | Overlay stat | Header `MODE: STRESS`, legend stress, FPS, pool peluru, grunt, nyawa, status buff |
| `powerup` (`]`) | Overlay stat + panel power-up | Header `MODE: POWERUP`, power-up terakhir |
| `score` (`\`) | Overlay stat + panel skor | Header `MODE: SCORE`, skor/combo/timer/batch |
| `panel` (`;`) | Overlay stat | Panel stat umum ke-4: header `MODE: PANEL`, legend kosong (`-`), FPS, pool, grunt, nyawa, status buff |

Header selalu memuat `DEBUG ON/OFF | MODE: NONE/STRESS/POWERUP/SCORE/PANEL | PANEL: <mode aktif>`. Legend diambil dari `DebugConfig.unitTestLabels`, sehingga urutan tombol dan label tidak bisa beda; `unitTestLabels.panel` sengaja `[]`. Header dan legend hanya digambar oleh `DebugOverlay`; panel mode (`ScoreDebug` / `PowerUpDebugPanel`) hanya menampilkan konten uniknya.

Saat debug aktif, ring hitbox pemain (hijau, outline) digambar oleh `DebugTools` terlepas mode (depth di atas player), begitu juga garis aim dari **semua** unit Tier 2 aktif (warna per jenis) dan 6 lingkaran node anchoring: abu-abu `0x64748b` = kosong, kuning `0xfacc15` = dipesan, hijau `0x22c55e` = terisi. Keduanya memakai layer `enemyGraphics`/`nodeGraphics` terpisah dan ikut di-`clear()` saat debug mati. Visual dunia power-up (zona spawn, ring jarak player, prediksi jalur item, garis arah) hanya digambar saat **mode power-up aktif**; layer selalu di-`clear()` tiap frame.

---

## 4. Lokasi kode

| File | Peran |
| ---- | ----- |
| `src/game/debug/DebugConfig.ts` | Status awal, tombol 4 mode, `I/O/M`, label (termasuk `panel`), jumlah stress, styling aim/node |
| `src/game/debug/DebugMode.ts` | Union tipe mode: `none \| stress \| powerup \| score \| panel` |
| `src/game/debug/DebugTools.ts` | F1, empat mode eksklusif, delapan slot, `I/O/M`, visual jalur + hitbox + aim/node; tanpa toggle panel terpisah |
| `src/game/debug/DebugOverlay.ts` | Panel stat + header + legend (termasuk mode `panel`) |
| `src/game/debug/ScoreDebug.ts` | Panel skor (tanpa tombol sendiri) |
| `src/game/debug/PowerUpDebugPanel.ts` | Panel power-up (tanpa tombol sendiri) |
| `src/game/debug/EnemyTestConfig.ts` | Skenario enemy & tombol mulai/ulang |
| `src/game/config/Tier2MovementConfig.ts` | Node, kecepatan, timeout, dan ukuran pool Tier 2 |
| `src/game/systems/enemy/Tier2SpawnManager.ts` | Pool per jenis + spawn/reset/update |
| `src/game/scenes/Game.ts` | Wiring aksi gameplay, manager Tier 2 & state panel tiap frame |

---

## 5. Checklist manual

1. Masuk game: tidak ada panel, tidak ada enemy spawn otomatis.
2. Tekan `F1`: debug ON, mode masih `none`, panel masih tersembunyi.
3. Tekan `;`: mode `PANEL` langsung aktif; panel stat tampil dengan header `DEBUG ON | MODE: PANEL | PANEL: PANEL` dan legend `-`.
4. Tekan `;` lagi: mode `none`, panel hilang.
5. Tekan `[`: mode `STRESS` langsung tampil (tanpa `;` dulu); `R` memunculkan/ulang enemy, `T`/`Y` stress ringan/berat, `U` putar jalur.
6. Tekan `]` saat `STRESS` masih aktif: **tidak ada perubahan**. Tekan `[` lagi untuk matikan, lalu `]` → mode `POWERUP` langsung tampil; `R..G` memberi Lane/AtkSpeed/Shield/Laser/Nuke/Life.
7. Matikan `]` lalu tekan `\`: mode `SCORE` langsung tampil; `R..J` memberi kill common/elite/boss/laser/ram, graze, nuke x10, nuke x60.
8. Tekan `F1`: debug mati, mode `none`, panel && visual jalur hilang; `8`/`L` tidak mengubah apa pun.
9. Saat pause, semua tombol debug tidak merespons.
10. F1 ON → tekan `I`/`O`/`M`: unit Tier 2 muncul dari atas; node berubah kuning lalu hijau saat unit tiba.
11. Tekan berulang sampai 6 node penuh → spawn berikutnya overflow ke bawah; tidak ada dua unit di satu node.
12. Bunuh unit di node → node kembali abu-abu; `[` + `R` mengosongkan semua Tier 2 dan node.
13. F1 OFF → garis aim dan lingkaran node ikut hilang.
