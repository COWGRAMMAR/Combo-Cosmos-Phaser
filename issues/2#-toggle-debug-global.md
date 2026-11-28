# Bug — tidak ada toggle debug global dan tombol debug bocor saat pause

**Status:** Perbaikan dikerjakan di `src/game/config/DebugConfig.ts`, `src/game/systems/DebugTools.ts`, `src/game/debug/ScoreDebug.ts`, `src/game/scenes/Game.ts` (2026-11-28)
**Keputusan:** ACC proposal toggle debug global

## Gejala

- Tidak ada saklar untuk mematikan seluruh debug sekaligus. `F1` hanya membalik overlay statistik; jalur power-up, stress test, power-up instan, dan ScoreDebug tetap hidup.
- `F5` juga dipakai ScoreDebug sebagai toggle overlay kedua, sehingga ada dua jalur tampilan yang tidak sinkron dengan `F1`.
- Tombol `8` (ganti bahasa) dipasang lewat `window.addEventListener('keydown', ...)`. Karena `Game.update()` berhenti saat pause, `8` **tetap berfungsi saat game di-pause** — ini dianggap salah karena pause bukan gameplay.
- Hook console `window.__language` ikut dipasang dan dihapus oleh `DebugTools`, sehingga debug menyentuh objek global browser.
- Keybind ScoreDebug di-hardcode di `ScoreDebug.ts` (`F5`, `Q`, `W`, `E`, `R`, `T`, `Y`, `U`, `I`, `O`, `P`) dan bentrok dengan tombol debug lain: `R` sudah dipakai reset enemy test, `Q`/`W`/`E` berada di area tombol gameplay.

## Root cause

- `DebugConfig.keys.overlay = 'F1'` dipakai `DebugTools` hanya untuk `actions.toggleOverlay()` → `DebugOverlay.toggle()`. Tidak ada state `debugActive` yang menggating aksi lain, dan `ScoreDebug` tidak menerima status debug dari scene.
- `DebugTools` memasang listener `window` khusus `8` dengan dalih tetap jalan saat pause; `languageKey` disimpan sebagai string dan dibandingkan dengan `event.key`, bukan `Phaser.Input.Keyboard.Key`.
- `ScoreDebug` memiliki default keybind lokal di konstruktor, tidak dibaca dari `DebugConfig`, dan `update()` tidak menerima parameter status debug aktif.
- `Game.update()` memanggil `scoreDebug.update()` tanpa argumen, sehingga ScoreDebug tidak tahu apakah debug sedang mati.

## Keputusan ACC

- `F1` = toggle global on/off untuk **semua** debug. Overlay statistik mengikuti `F1`, bukan toggle sendiri.
- Saat debug mati, semua key debug diabaikan, jalur visual dibersihkan, dan overlay ScoreDebug disembunyikan.
- Pause bukan gameplay: tombol ganti bahasa pindah dari `window` ke `keyboard.addKey`/`JustDown` di `Game.update()`, jadi mati saat pause. Hook `window.__language` dihapus.
- Seluruh keybind debug (termasuk ScoreDebug) jadi satu sumber kebenaran di `DebugConfig.ts`.
- `ScoreDebug` tetap hanya memanggil API publik `ScoreSystem`; tidak ada perubahan pada logika gameplay inti.

## Daftar keybind final

**DebugTools**

| Tombol | Aksi |
| --- | --- |
| `F1` | master toggle on/off semua debug |
| `F2` | stress 1000 peluru musuh |
| `F3` | stress 3000 peluru musuh |
| `F4` | putar jumlah jalur tembak |
| `EIGHT` (tombol fisik `8`) | ganti bahasa (hanya saat game berjalan, bukan saat pause) |
| `R` | ulangi skenario tes Grunt |
| `Z` `X` `C` `V` `B` `N` | Lane, AtkSpeed, Shield, Laser, Nuke, Life |

**ScoreDebug**

| Tombol | Aksi |
| --- | --- |
| `L` | tampilkan/sembunyikan overlay skor |
| `Q` | kill common |
| `T` | kill elite |
| `Y` | kill boss |
| `U` | kill laser |
| `I` | kill ram |
| `O` | graze |
| `P` | player hit |
| `H` | nuke x10 |
| `J` | nuke x60 |
| `K` | reset skor |

Key lama `F5` (toggle ScoreDebug), `W`, `E`, `R`, `T`, `Y`, `U`, `I`, `O`, `P` untuk aksi lama tidak dipakai lagi sesuai tabel di atas.

## Perbaikan

- `DebugConfig`: `keys.masterToggle = 'F1'`, `keys.toggleLanguage = 'EIGHT'`, `keys.resetEnemyTest = 'R'`, objek `score` berisi kesebelas key ScoreDebug.
- `DebugTools`: hapus `DebugWindow`, listener `window`, dan hook `window.__language`; `languageKey` jadi `Phaser.Input.Keyboard.Key`; tambah `debugActive` + getter `isActive` + aksi `setEnabled`. `update()` mengecek F1 lebih dulu, lalu early-return bila mati; `renderPowerUpPaths()` tetap `clear()` dulu lalu return bila mati.
- `ScoreDebug`: default key dari `DebugConfig.score`; `update(debugActive)` menyetel visibilitas overlay = `visible && debugActive`, early-return bila debug mati (termasuk toggle `L` ikut mati).
- `Game.ts`: dua titik wiring saja — aksi `setEnabled` yang menyamakan `DebugOverlay` dengan status master, dan `scoreDebug.update(this.debugTools?.isActive ?? false)`.

## Checklist verifikasi manual

1. Masuk `Game`: overlay statistik tampil seperti semula (`DebugConfig.enabled = true`).
2. Tekan `F1` → overlay statistik hilang **dan** jalur power-up hilang; tekan `F2`/`Z` saat mati → tidak ada efek.
3. Tekan `F1` lagi → overlay tampil; `F2`/`Z` kembali berfungsi.
4. Tekan `EIGHT` di `Game` saat debug aktif → bahasa berganti; tekan lagi → kembali.
5. Pause game, tekan `8` → bahasa **tidak** berubah (tidak ada listener `window` lagi).
6. Saat debug aktif, tekan `L` → overlay skor tampil; `Q`/`T`/`Y`/`U`/`I`/`O`/`P` mengubah skor sesuai label; `H`/`J` menjalankan batch nuke; `K` mereset skor.
7. Matikan debug dengan `F1` saat overlay skor tampil → overlay skor ikut hilang, tombol ScoreDebug (termasuk `L`) tidak merespons.
8. Tidak ada `window.__language` di console; restart scene tidak meninggalkan listener keyboard ganda.
