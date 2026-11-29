---
status: implemented
phase: 2
updated: 2026-11-29
---

# Rombakan Sistem Debug Toggle Bertingkat

> Status: **sudah diimplementasi 2026-11-29**. ACC penulisan plan dan keputusan final mode ke-4 diberikan user; tidak menunggu ACC lagi.

## Goal
Mengganti sistem debug yang sekarang menjadi toggle bertingkat `F1 → mode → aksi`, dengan 8 slot unit test bersama, tiga panel terpisah, dan skenario enemy yang tidak langsung berjalan saat scene dibuat.

## Context & Decisions
| Keputusan | Alasan | Sumber |
|-----------|--------|--------|
| `F1` tetap master toggle, tapi `DebugConfig.enabled` jadi `false` | Agar F1 benar-benar "mengaktifkan" debug; sekarang `enabled: true` membuat F1 pertama justru mematikan | `src/game/config/DebugConfig.ts:10`, `src/game/systems/DebugTools.ts:83-93` |
| Mode: `[` = stress bullet+enemy, `]` = power-up, `\` = score, `;` = panel | `1/2/3` dipakai slot gameplay (`InputAction.Slot1/2/3`), jadi dipindah ke klaster kurung | ACC user 2026-11-29; `src/game/config/InputBindings.ts:17-19`; `node_modules/phaser/types/phaser.d.ts:81134,81164,81179,81181` |
| Nama kunci Phaser: `OPEN_BRACKET`, `CLOSED_BRACKET`, `BACK_SLASH`, `SEMICOLON` | Pakai `keyboard.addKey` seperti sekarang, bukan `event.code` | `src/game/systems/DebugTools.ts:67-74` |
| 8 slot unit test bersama: `R,T,Y,U,F,G,H,J`; artinya ditentukan mode aktif | User: "semua unit test debug berbagi keybind yang sama" | ACC user 2026-11-29 |
| Tiga panel tetap terpisah: stat, score, power-up; isi panel mengikuti mode aktif | User: "ingat panel total ada 3" | ACC user 2026-11-29 |
| Panel tidak tampil default; hanya muncul setelah `;` ditekan | User: setelah F1, tanpa tombol overlay tidak ada panel | ACC user 2026-11-29 |
| Enemy scenario tidak auto-start; `R` di mode stress memulai/ulang skenario | `GruntTestRunner.start()` sekarang dipanggil di `Game.create()` | ACC user 2026-11-29; `src/game/scenes/Game.ts:368-369` |
| Tombol `8` (bahasa) dihapus dari debug | Bahasa masih bisa diganti lewat scene Settings | ACC user 2026-11-29; `src/game/scenes/Settings.ts:409-458` |
| `L` dihapus; `\` menggantikan peran `L` sebagai pintu masuk ScoreDebug | "kita ngubah semua togglenya" | ACC user 2026-11-29 |

## Phase 1: Analisis & ACC Desain [COMPLETE]
- [x] 1.1 Audit alur debug aktif: `DebugConfig`, `DebugTools`, `DebugOverlay`, `ScoreDebug`, `Game`, `GruntTestRunner`
- [x] 1.2 Identifikasi bentrok `1/2/3` dengan slot gameplay dan konfirmasi klaster `[`, `]`, `\`, `;`
- [x] 1.3 Konfirmasi perilaku 3 panel, trigger enemy, dan penghapusan tombol `8`/`L`

## Phase 2: Implementasi [COMPLETE]
- [x] **2.1 Definisikan state & konfigurasi baru di `DebugConfig.ts` + `debug/DebugMode.ts`**
- [x] 2.2 Ubah `DebugTools.ts`: F1 master, empat mode eksklusif `[`/`]`/`\`/`;`, 8 slot bersama, hapus `EIGHT`
- [x] 2.3 Ubah `ScoreDebug.ts`: pintu masuk jadi mode `score`, panel mengikuti mode aktif, pakai slot bersama
- [x] 2.4 Tambah panel power-up (legend 6 power-up + 2 slot cadangan) di `debug/`
- [x] 2.5 Ubah `DebugOverlay.ts`: header status `DEBUG ON/OFF`, `MODE`, `PANEL`, dan legend tombol aktif
- [x] 2.6 Ubah `Game.ts`: hapus `gruntTestRunner.start()` saat create; wiring start skenario ke slot `R` mode stress
- [x] 2.7 Sesuaikan `EnemyTestConfig.ts`: `resetKey` jadi tombol mulai/ulang skenario

## Phase 3: Dokumentasi & Verifikasi [PARTIAL]
- [x] 3.1 Tulis ulang `docs/debug-toggles.md` sesuai tabel tombol baru
- [x] 3.2 Bersihkan referensi basi: `docs/struktur-file.md` (hotkey ScoreDebug), `docs/hud-system.md` (F5), `docs/language.md` (`__language`, tombol 8, "aktif saat pause")
- [x] 3.3 Update `docs/struktur-file.md` untuk file baru di `types/` dan `debug/` (saat implementasi)
- [x] 3.4 Verifikasi: `tsc --noEmit` + `npm run lang:check` — catatan: checklist manual browser belum dijalankan
- [x] 3.5 Laporkan perubahan per file + nomor baris sesuai aturan AGENTS.md

---

## Spesifikasi Tombol

### Toggle bertingkat
| Tombol | Fungsi | Syarat |
|--------|--------|--------|
| `F1` | Nyalakan/matikan seluruh debug. Mati → mode di-reset `none`, panel tersembunyi | Selalu |
| `[` | Masuk/keluar mode **stress** (bullet + enemy) | Debug aktif |
| `]` | Masuk/keluar mode **power-up** | Debug aktif |
| `\` | Masuk/keluar mode **score** (menggantikan `L`) | Debug aktif |
| `;` | Masuk/keluar **mode panel ke-4** (stat umum, legend kosong); bukan toggle panel terpisah | Debug aktif |

Keputusan final: empat mode saling eksklusif; setelah F1, tombol mode mana pun langsung menampilkan panel/legendnya. Hanya satu mode aktif — menekan tombol mode lain diabaikan sampai mode saat ini dimatikan dengan tombol yang sama.

### 8 slot unit test bersama (makna mengikuti mode aktif)
| Slot | Mode stress | Mode power-up | Mode score |
|------|-------------|---------------|------------|
| `R` | Mulai/ulang skenario enemy | `Lane` | Kill common |
| `T` | Stress ringan (1000) | `AtkSpeed` | Kill elite |
| `Y` | Stress berat (3000) | `Shield` | Kill boss |
| `U` | Putar jalur tembak | `Laser` | Kill laser |
| `F` | *(cadangan)* | `Nuke` | Kill ram |
| `G` | *(cadangan)* | `Life` | Graze |
| `H` | *(cadangan)* | *(cadangan)* | Nuke 10 kill |
| `J` | *(cadangan)* | *(cadangan)* | Nuke 60 kill |

Aksi ScoreDebug lama yang tidak mendapat slot: `hit` (`P`) dan `reset` (`K`) — dihapus dari debug (reset bisa lewat restart scene). Ini keputusan plan; bisa diubah saat ACC implementasi.

## Spesifikasi Panel
- Panel langsung tampil saat mode aktif; tidak ada toggle panel terpisah.
- `;` = mode panel ke-4 berisi stat umum; legend `unitTestLabels.panel` sengaja `[]` (ditampilkan sebagai `-`).
- Header + legend digambar **tunggal** oleh `DebugOverlay` (satu sumber, tidak digandakan panel mode).
- `ScoreDebug` hanya menampilkan konten uniknya (skor/combo/timer/batch); `PowerUpDebugPanel` hanya power-up terakhir. Keduanya tidak menggambar header/legend sendiri. Legend 8 slot sesuai mode aktif bersumber dari tabel di atas.
- Panel stat = `DebugOverlay` yang sekarang; panel score = `ScoreDebug` yang sekarang; panel power-up = baru.
- Panel mengikuti aturan pause yang sama seperti sekarang: key Phaser mati saat scene pause.

## Daftar File yang Berubah
| File | Perubahan |
|------|-----------|
| `src/game/debug/DebugConfig.ts` | `enabled: false`, keys baru (4 mode, `keys.modes.panel`), `unitTest` + peta per mode termasuk `panel: []`; dipindah dari `config/` |
| `src/game/debug/DebugMode.ts` | **Baru** — union `none \| stress \| powerup \| score \| panel` + JSDoc; dipindah dari `types/` |
| `src/game/debug/DebugTools.ts` | F1 + empat mode eksklusif, panel mengikuti mode, slot bersama; tanpa `isPanelVisible`/`panelKey`; dipindah dari `systems/` |
| `src/game/debug/ScoreDebug.ts` | Gate mode `score`, panel mengikuti mode aktif, pakai slot bersama; panel hanya berisi nilai skor/combo/timer/batch (tanpa header/legend; keduanya di `DebugOverlay`) |
| `src/game/debug/PowerUpDebugPanel.ts` | **Baru** — hanya power-up terakhir; header/legend di `DebugOverlay` |
| `src/game/debug/DebugOverlay.ts` | Header status + mode + panel + legend; `;` jadi mode ke-4; dipindah dari `ui/` |
| `src/game/scenes/Game.ts` | Hapus auto-start enemy; wiring start/ulang ke slot `R`; kirim state ke panel |
| `src/game/debug/EnemyTestConfig.ts` | Semantik `resetKey` jadi tombol mulai/ulang skenario; dipindah dari `config/` |
| `docs/debug-toggles.md` | Tabel tombol & alur baru |
| `docs/struktur-file.md` | File baru + hotkey basi |
| `docs/hud-system.md`, `docs/language.md` | Bersihkan referensi F5 / tombol 8 / `__language` |

## Verifikasi
1. `node "node_modules\typescript\bin\tsc" --noEmit` exit 0.
2. `npm run lang:check` exit 0.
3. Manual: F1 menyalakan debug (panel masih hidden) → `;` memunculkan panel stat → `[`/`]`/`\` mengganti panel → 8 tidak mengubah bahasa → `R` memunculkan enemy scenario (tidak ada spawn otomatis saat masuk game) → slot `R,T,Y,U,F,G,H,J` menghasilkan aksi berbeda tiap mode → F1 mati mengembalikan ke kondisi awal.
4. Pastikan `[`/`]`/`\`/`;` tidak memicu slot power-up gameplay.

## Notes
- 2026-11-29: Audit manual dipakai karena dua agent explore idle dan dibatalkan; temuan berasal dari grep/read langsung pada file sumber.
- 2026-11-29: Mode debug tidak boleh diketahui logika inti game selain wiring di `Game.ts`, mengikuti keputusan lama (session log AGENTS.md).
- 2026-11-29: File plan ini ditambahkan ke `docs/struktur-file.md` pada perubahan yang sama.
