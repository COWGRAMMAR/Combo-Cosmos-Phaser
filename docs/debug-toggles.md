# Debug Toggles — Daftar Tombol Debug

Status: terverifikasi 2026-11-28 terhadap `src/game/systems/DebugTools.ts`, `src/game/debug/ScoreDebug.ts`, dan `src/game/config/DebugConfig.ts`.
Dokumen ini menjawab satu pertanyaan: **tombol apa saja yang bisa dipakai saat game berjalan, dan apa efeknya.**
Untuk urutan uji Grunt memakai tombol-tombol ini, lihat `docs/panduan-uji-grunt.md`.

---

## 1. Ringkasan tombol

| Tombol | Aksi di `DebugActions` | Efek instan | Butuh aksi lanjutan? |
| ------ | ---------------------- | ----------- | -------------------- |
| `F1`   | `setEnabled`           | Master toggle: nyalakan/matikan **semua** debug | Tidak |
| `F2`   | `stress(1000)`         | Hujan 1000 peluru musuh dari atas layar | Tidak |
| `F3`   | `stress(3000)`         | Hujan 3000 peluru musuh dari atas layar | Tidak |
| `F4`   | `cycleLanes`           | Putar jumlah jalur tembak pemain 1 → 5 → 1 | Tidak |
| `EIGHT` (`8`) | `toggleLanguage` | Ganti bahasa aktif `en` ⇄ `id` | Tidak |
| `R`    | `resetEnemyTest`       | Ulangi skenario tes Grunt dari awal + bersihkan peluru musuh | Tidak |
| `Z`    | `powerUp(Lane)`        | Tambah 1 jalur tembak permanen (run ini) | Tidak |
| `X`    | `powerUp(AtkSpeed)`    | Masukkan AtkSpeed ke slot inventory | Ya — tekan `1`/`2`/`3` |
| `C`    | `powerUp(Shield)`      | Masukkan Shield ke slot inventory | Ya — tekan `1`/`2`/`3` |
| `V`    | `powerUp(Laser)`       | Masukkan Laser ke slot inventory | Ya — tekan `1`/`2`/`3` |
| `B`    | `powerUp(Nuke)`        | Masukkan Nuke ke slot inventory | Ya — tekan `1`/`2`/`3` |
| `N`    | `powerUp(Life)`        | Tambah 1 nyawa langsung | Tidak |
| `L`    | ScoreDebug `toggle`    | Tampilkan/sembunyikan overlay skor | Tidak |
| `Q` `T` `Y` `U` `I` `O` `P` | ScoreDebug | Kill common/elite/boss/laser/ram, graze, player hit | Ya — overlay skor harus tampil |
| `H` `J` `K` | ScoreDebug        | Nuke x10, nuke x60, reset skor | Ya — overlay skor harus tampil |

`F1` menyalakan/mematikan **semua** debug. Saat mati, semua tombol di atas diabaikan (termasuk `L` dan tombol ScoreDebug), overlay statistik dan overlay skor disembunyikan, serta jalur visual power-up dibersihkan. Nilai awal diambil dari `DebugConfig.enabled = true`, jadi debug hidup saat scene `Game` dibuat.

Semua tombol dibaca lewat `keyboard.addKey` + `JustDown` di `Game.update()`. Karena `Game.update()` berhenti saat pause, **semua tombol debug — termasuk ganti bahasa — mati saat game di-pause**. Tidak ada listener `window` dan tidak ada hook `window.__language` lagi. Di `MainMenu` dan `Preloader` tombol debug tidak terdaftar.

---

## 2. Detail per tombol

### F1 — Master toggle semua debug

Membalik `DebugTools.debugActive`, lalu lewat aksi `setEnabled` menyamakan visibilitas `DebugOverlay`. Overlay **sudah tampil sejak awal** karena `DebugConfig.enabled = true`, jadi tekan F1 pertama akan mematikan debug sekaligus menyembunyikan overlay.

Saat debug mati, `DebugTools.update()` langsung `return` sebelum memeriksa tombol lain, `ScoreDebug.update(false)` menyembunyikan overlay skor, dan `DebugOverlay.update()` tidak merakit string — biaya performa nol.

F1 juga mengendalikan **visual dunia** power-up (`DebugTools.renderPowerUpPaths()`), digambar di `pathGraphics` dengan depth `PowerUpConfig.itemDepth + 1`:

| Visual | Sumber | Arti |
| ------ | ------ | ---- |
| Titik-titik jalur | `item.predict(ageMs)` untuk 0–3000 ms tiap 100 ms | Prediksi lintasan item memakai rumus gerak yang sama dengan gameplay |
| Kotak 300×300 | `PowerUpSpawnManager.getSpawnZone()` | Zona spawn aktif (pusat + sisi dari `PowerUpConfig.spawnZone`) |
| Titik pusat zona | pusat kotak | Titik acuan spawn item |
| Ring di pemain | radius `PowerUpConfig.minPlayerSpawnDistance` (150 px) | Item tidak akan di-spawn di dalam ring ini |
| Garis arah pendek | `item.getDirectionAngleDeg()` (hanya pola `straight`) | Arah diagonal item: 0° = lurus bawah, negatif = miring kiri, positif = miring kanan |

Semua graphics dibersihkan (`clear()`) tiap frame dan ditinggal kosong saat overlay disembunyikan, jadi tidak ada sisa visual setelah F1 ditekan lagi.

Lokasi: `DebugTools.update()` membaca `DebugConfig.keys.masterToggle`, lalu `Game.create()` → aksi `setEnabled`; render per frame di `Game.update()`.

### F2 — Stress test ringan (1000 peluru)

Memanggil `spawnStressBullets(1000)`: 1000 peluru musuh dibuat di `x` acak dalam play area, `y = -offScreenMargin`, kecepatan `EnemyConfig.bullet.speed`. Dipakai untuk melihat baseline FPS dan `spawn ms` saat beban normal.

Lokasi: `Game.create()` → `this.spawnStressBullets(count)`.

### F3 — Stress test berat (3000 peluru)

Sama seperti F2 dengan jumlah 3000. Gunanya menguji batas pool peluru musuh: perhatikan `aktif / max / overflow` di overlay. Kalau `overflow` naik, pool kehabisan objek dan spawn dibatalkan (bukan crash).

### F4 — Putar jumlah jalur tembak

Memanggil `PlayerWeapon.cycleLanes()`: `lanes` naik satu, dan kalau sudah mencapai `PlayerConfig.weapon.maxLanes` (5) kembali ke 1. Nilai awal `PlayerConfig.weapon.lanes = 1`, jarak antar jalur `laneSpacing = 20`.

Efeknya: pola tembakan berubah langsung (1 peluru → 2 peluru sejajar → dst). Nilai ini **bukan** permanen antar run: `resetForPool()` mengembalikan ke nilai config.

Lokasi: `Game.create()` → `this.weapon?.cycleLanes()` (`PlayerWeapon.cycleLanes()`).

### EIGHT (`8`) — Ganti bahasa

Memanggil `LanguageManager.toggleLanguage()`: bahasa aktif berpindah ke bahasa berikutnya di `LanguageConfig.supportedLanguages` (`en` → `id` → `en`). `setLanguage` menitip `profileService.updateSettings({ language })` lalu emit `GameEvents.LANGUAGE_CHANGED`, sehingga semua `TranslatedText` yang masih hidup langsung menulis ulang teksnya.

Tombol ini sekarang memakai `keyboard.addKey(DebugConfig.keys.toggleLanguage)` dengan nama Phaser `EIGHT` dan dibaca lewat `JustDown` di `Game.update()`, sama seperti tombol debug lainnya. Konsekuensinya: `8` **hanya bekerja saat debug aktif dan game berjalan** — saat pause atau saat debug dimatikan lewat F1, tombol ini tidak merespons. Tidak ada listener `window` dan tidak ada hook `window.__language`.

Di `MainMenu` dan `Preloader` tombol ini tidak terdaftar.

### R — Ulangi skenario tes Grunt

Memanggil `GruntTestRunner.restart()` setelah `EnemyBulletManager.clearAll()`. Skenario dijalankan ulang dari pola pertama, sehingga bisa dipakai membandingkan `single`, `wall`, `stream`, dan `rain` tanpa reload halaman.

Tombol ini hanya didaftarkan kalau `EnemyTestConfig.enabled` dan `EnemyTestConfig.resetKeyEnabled` bernilai true. Nama tombolnya diambil dari `EnemyTestConfig.resetKey` (default `R`).

### Z — Lane (auto-pickup)

`PowerUpType.Lane` termasuk kategori `AutoPickup`, jadi `PowerUpManager.applyBuffType()` langsung memanggil `buff.apply(...)` → `Player.addLane()` → satu jalur tembak tambahan, dijepit ke `maxLanes`.

Beda dengan F4: F4 hanya memutar jumlah jalur (bisa turun lagi), Z menambah permanen sampai batas.

### N — Life (auto-pickup)

`PowerUpType.Life` juga `AutoPickup` → langsung `Player.addLife()`, dijepit ke `PlayerConfig.maxLives` (5).

### X / C / V / B — power-up slotted

`AtkSpeed`, `Shield`, `Laser`, dan `Nuke` berkategori `Slotted`. Menekan tombolnya **tidak** langsung mengaktifkan efek; buff masuk ke slot inventory lewat `PowerUpSlotManager.add()`.

Aturan masuk slot:

1. Kalau sudah ada slot dengan jenis sama dan stack belum penuh → stack bertambah.
2. Kalau tidak ada, dipakai slot kosong pertama.
3. Kalau semua slot penuh atau stack sudah maksimum → **gagal diam-diam** (tidak ada pesan di layar).

Batas stack per jenis ada di `PowerUpConfig.maxStackPerSlot`: AtkSpeed 3, Shield 2, Laser 2, Nuke 1.

Setelah masuk slot, tekan `1`/`2`/`3` untuk memakai, atau tahan `E` lalu tekan `1`/`2`/`3` untuk membuang.

- **X — AtkSpeed**: cooldown tembak dikalikan turun (fire rate naik) untuk durasi tertentu.
- **C — Shield**: lingkaran pelindung di sekitar pemain; menyerap hit.
- **V — Laser**: menembak beam terus-menerus; tembakan biasa diblokir selama aktif.
- **B — Nuke**: saat dipakai, damage besar ke semua musuh aktif dan seluruh peluru musuh dibersihkan (`PowerUpManager.useNuke()`).

### ScoreDebug — overlay skor

Tombol overlay skor tidak lagi di-hardcode: default-nya dibaca dari `DebugConfig.score`. Tombol lama `F5` (toggle), `W`, `E`, `R`, `T`, `Y`, `U`, `I`, `O`, `P` untuk aksi lama sudah diganti:

| Tombol | Aksi |
| ------ | ---- |
| `L` | Tampilkan/sembunyikan overlay skor |
| `Q` | Kill common |
| `T` | Kill elite |
| `Y` | Kill boss |
| `U` | Kill laser |
| `I` | Kill ram |
| `O` | Graze |
| `P` | Player hit |
| `H` | Nuke x10 |
| `J` | Nuke x60 |
| `K` | Reset skor |

Overlay skor awalnya tersembunyi. Tekan `L` saat debug aktif untuk menampilkannya; aksi lain hanya diproses saat overlay tampil. Saat F1 mematikan debug, overlay skor ikut hilang dan seluruh tombol di atas diabaikan (termasuk `L`). `ScoreDebug` hanya memanggil API publik `ScoreSystem` — tidak mengubah logika skor gameplay.

---

## 3. Isi overlay (F1)

Overlay menampilkan 6 baris:

| Baris | Isi | Sumber data |
| ----- | --- | ----------- |
| 1 | `FPS`, `frame` (ms), `lanes` | `game.loop.actualFps`, delta frame, `weapon.laneCount` |
| 2 | Peluru pemain: aktif / max / overflow | `PlayerWeapon.bulletGroup`, `playerBulletMax`, `overflowCount` |
| 3 | Peluru musuh: aktif / max / overflow | `EnemyBulletManager.activeCount/maxActive/overflowCount` |
| 4 | Total dibuat / frame ini / `spawn` ms | `totalCreated`, `createdThisFrame`, `spawnMsThisFrame` |
| 5 | Grunt: aktif / overflow / skenario | `GruntPool.activeCount/overflowCount`, `EnemyTestConfig.scenario` |
| 6 | Pemain kena / nyawa / status | `playerHitCount`, `player.lives`, rangkaian status |

Status di baris 6 dirakit dari: `dash siap` / `dash cooldown`, lalu tambahan `kebal`, `shield`, `atk+`, `laser` sesuai yang sedang aktif.

---

## 4. Konfigurasi & letak kode

| Hal | Lokasi | Catatan |
| --- | ------ | ------- |
| Tombol & pengecekan | `src/game/systems/DebugTools.ts` | Key & styling dibaca dari `DebugConfig`, bukan `InputAction`; F1 = master toggle |
| Sumber konfigurasi debug | `src/game/config/DebugConfig.ts` | `enabled` (nilai awal), `keys` (F1–F4, `EIGHT`, `R`, Z–N), `score` (L, Q, T, Y, U, I, O, P, H, J, K), `stress`, `graphics` |
| Aksi yang dipanggil | `Game.create()` | Satu-satunya tempat `new DebugTools(...)`; aksi `setEnabled` menyamakan overlay statistik |
| Overlay statistik | `src/game/ui/DebugOverlay.ts` | Visibilitas awal dari `DebugConfig.enabled`, mengikuti F1 |
| Overlay skor | `src/game/debug/ScoreDebug.ts` | Key dari `DebugConfig.score`; tampil hanya bila overlay aktif dan debug aktif |
| Default overlay tampil | `src/game/config/DebugConfig.ts` (`enabled`) | `enabled: true` |
| Stress test | `Game.spawnStressBullets()` | Jumlah datang dari `DebugConfig.stress.light/heavy` |
| Slot & pemakaian | `PowerUpConfig`, `PowerUpSlotManager` | Nilai gameplay (slot, pickup, pool) tetap di `PowerUpConfig`, bukan `DebugConfig` |

Tombol debug **tidak** didaftarkan di `InputAction`/`InputBindings` supaya keybind gameplay tetap bersih dan tombol debug bisa dicabut tanpa menyentuh sistem input pemain.

---

## 5. Konflik tombol yang perlu diwaspadai

| Tombol | Konflik | Mitigasi |
| ------ | ------- | -------- |
| `F1` | Chrome/Edge membuka halaman help | Fokuskan window game; kalau tetap ditelan browser, ganti ke tombol lain |
| `F2` | VS Code: rename symbol (hanya saat editor fokus) | Tidak masalah saat game di browser |
| `F3` | Browser: find/search | Sama seperti F1 |
| `F4` | Umumnya aman (di beberapa aplikasi = close window) | Tidak dipakai browser sebagai shortcut utama |
| `F5`, `F11`, `F12` | Reload / fullscreen / devtools | **Tidak dipakai lagi** — toggle ScoreDebug sekarang `L` |
| `Z..N` serta `Q`, `T`, `Y`, `U`, `I`, `O`, `P`, `H`, `J`, `K`, `L` | Sengaja terpisah dari `InputAction`, jadi tidak ikut di-rebind pemain | Semua mati saat F1 nonaktif |
| `8` (`EIGHT`) | Gameplay memakai `1`/`2`/`3` untuk slot, bukan `8` | Mati saat pause; tidak ada listener `window` |

---

## 6. Cara menambah tombol debug baru

1. Tambah aksi di `DebugActions` (`DebugTools.ts`) — misal `teleportPlayer: () => void`.
2. Implementasikan aksi itu di call site `Game.create()`.
3. Tambah key di `DebugConfig.keys` (`src/game/config/DebugConfig.ts`), lalu daftarkan lewat `keyboard.addKey(DebugConfig.keys.<nama>)` di constructor.
4. Tambah blok `JustDown` di `update()` dengan komentar satu baris: tombol apa, efek apa.
5. Tambah `keyboard.removeKey(...)` di `destroy()` agar tidak bocor saat scene restart.
6. Perbarui tabel di dokumen ini dan `docs/struktur-file.md` bila ada file baru.

Catatan: semua tombol debug (termasuk ganti bahasa) memakai `keyboard.addKey` + `JustDown` di `Game.update()`, jadi otomatis mati saat pause. Jangan memasang listener `window` lagi; blok `JustDown` baru cukup diletakkan setelah pengecekan `debugActive`.

Kalau yang ditambah hanya varian jumlah (misal stress 500), cukup tambah satu tombol + satu argumen `stress(n)`; tidak perlu mengubah `Game.ts`.

---

## 7. Di luar cakupan

Belum ada dan sengaja tidak dibuat di sini:

- scene debug terpisah / cheat console
- spawn musuh manual atau wave skipping
- toggle invulnerable, time scale, atau god mode
- teleport pemain
- daftar tombol yang bisa di-rebind (tombol debug selalu hardcode)

`DebugTools` adalah pintu masuk untuk semua itu nanti; tambahkan aksi baru di `DebugActions`, jangan menyebar `keyboard.addKey` ke scene lain.

---

## 8. Checklist verifikasi manual

1. Masuk ke scene `Game`, overlay statistik sudah terlihat (6 baris, FPS bergerak).
2. `F1` → overlay statistik hilang **dan** jalur power-up hilang; `F2`/`Z` saat mati tidak berefek; `F1` lagi → semuanya kembali.
3. `F2` → hujan peluru terlihat; baris 3 overlay `aktif` naik.
4. `F3` → `aktif` mendekati `max`, `overflow` boleh naik, game tetap jalan (tidak crash).
5. `F4` → pola tembak berubah 1 → 2 → 3 → 4 → 5 → 1.
6. `Z` → jalur tembak bertambah permanen; `N` → nyawa bertambah (maks 5).
7. `X`/`C`/`V`/`B` → slot terisi, lalu `1/2/3` mengaktifkan; `E` + `1/2/3` membuang.
8. `B` lalu pakai → semua peluru musuh hilang, musuh aktif menerima damage besar.
9. Restart run → jalur kembali 1, slot kosong, nyawa kembali ke `PlayerConfig.lives`.
10. `R` → skenario Grunt mulai lagi dari pola pertama dan peluru musuh hilang.
11. `F1` saat overlay tampil → terlihat kotak zona 300×300 + titik pusat, ring 150 px di pemain, titik-titik jalur item, dan garis arah untuk item `straight`; `F1` lagi → semua visual itu hilang tanpa sisa.
12. `8` (`EIGHT`) saat debug aktif dan game berjalan → label HUD berganti bahasa; pause lalu tekan `8` → bahasa tidak berubah.
13. `L` → overlay skor tampil; `Q`/`T`/`Y`/`U`/`I`/`O`/`P`/`H`/`J` mengubah isi overlay; `K` mereset skor.
14. Matikan debug dengan `F1` saat overlay skor tampil → overlay skor ikut hilang dan `L` tidak merespons; `F1` lagi → `L` berfungsi kembali.
