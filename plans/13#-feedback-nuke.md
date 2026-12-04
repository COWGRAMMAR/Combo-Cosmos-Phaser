# 13# — Feedback Nuke + Penundaan Eksekusi Kill

- **Status:** DI-ACC untuk dibuat (plan), implementasi belum dimulai.
- **Tanggal:** 2026-12-04
- **Scope:** Hanya Nuke. Feedback saat player kena hit (`PLAYER_HIT`) dikerjakan di tugas lain dan TIDAK disentuh.
- **Keputusan terkunci:** area main memakai `ScreenConfig.playArea` = 1060×1080; combo cap nuke tetap 30 (`ComboScoreConfig`, tidak diubah); timing memakai Phaser Clock `delayedCall` + Phaser tween; config ditempatkan di `src/game/config/effect/NukeConfig.ts` (folder `effect/` sengaja disiapkan untuk efek power-up lain).

## 1. Temuan kode yang jadi dasar

- `PowerUpManager.useNuke()` hanya dipanggil lewat event `GameEvents.NUKE_USED`. Pemancarnya `NukeBuff.apply()`, yang dipicu `ActiveBuffManager.activate()` saat slot dipakai. `apply()`/`applyBuffType()` untuk Nuke hanya mengisi slot, bukan eksekusi.
- `Game.updateSlotKeybinds()` memanggil `slotManager.use(i)` **sebelum** `activeBuffManager.activate()` → slot sudah terconsume saat event keluar. Guard harus dicek sebelum `use(i)`.
- Imun sudah ada: `Player.startInvulnerability(durationMs)` memakai `Math.max` (tumpang tindih → durasi terakhir yang menang), dan `BaseEntity.preUpdate()` menguranginya per fixed-step → otomatis beku saat scene di-pause. Tidak perlu sistem imun baru.
- `public/assets` hanya berisi 3 PNG; tidak ada BGM/SFX. Jadi SFX & ducking wajib berupa hook/stub yang no-op tanpa error.
- `Game` camera viewport hanya play area; `Hud` scene memakai kamera sendiri. Flash/shake yang dibuat di scene `Game` tidak menyentuh panel HUD.
- `DepthConfig` perlu 2 layer baru; tidak ada shake lain di repo saat ini.

## 2. Config dan nilai turunan

`src/game/config/effect/NukeConfig.ts` — data murni `as const`, dibagi per jenis efek supaya preset shake lain (mis. `hit`) bisa ditambah tanpa mengubah struktur:

```
fireball : { durationMs: 250, radius, color, startScale, endScale, startAlpha, endAlpha }
flash    : { startMs: 250, durationMs: 650, color: 0xffffff, alpha: 1 }
shake    : { nuke: { startMs: 250, durationMs: 400, intensity: 0.01 } }
sfx      : { whoosh: { startMs: 0, key: null }, impact: { startMs: 250, key: null } }
ducking  : { startMs: 0, durationMs: 900, toRatio: 0.35 }
immunity : { bufferMs: 150 }
```

`src/game/utils/nukeTiming.ts` (murni, tanpa Phaser) menghitung turunan — tidak ditulis manual:

- `killDelayMs = fireball.durationMs` = 250
- `interruptMs = max(flash.startMs + flash.durationMs, shake.nuke.startMs + shake.nuke.durationMs)` = 900
- `totalMs = max(interruptMs, ducking.startMs + ducking.durationMs, fireball.durationMs)` = 900
- `immunityMs = interruptMs + immunity.bufferMs` = 1050
- `guardMs = totalMs` = 900

SFX tidak ikut dihitung (panjang audio urusan asset). Mengubah satu angka durasi di config harus mengubah imun, guard, dan efek tanpa edit di tempat lain.

## 3. Alur waktu

`t = 0`
- Tombol nuke ditekan; guard dicek dulu di `Game.updateSlotKeybinds()` sebelum slot dikonsumsi.
- Slot dikonsumsi → `NukeBuff.apply()` emits `NUKE_USED` → `PowerUpManager.useNuke()`.
- Guard aktif (`running = true`); `player.startInvulnerability(immunityMs)`; player tetap bisa bergerak.
- Emit `NUKE_STARTED` → feedback: bola api mulai (tween scale naik + alpha), ducking BGM mulai, SFX whoosh opsional (stub).
- Jadwalkan `scene.time.delayedCall(killDelayMs, …)` dan `scene.time.delayedCall(guardMs, …)`.

`t = 250 (puncak)`
- Callback delayed: emit `NUKE_IMPACT` → overlay putih menutup play area, `camera.shake(durasi, intensitas, true)`, SFX dentuman (stub), fade putih mulai.
- Di momen yang sama, jalankan blok damage/clear peluru nuke yang sudah ada — isinya TIDAK diubah. Target dibaca saat eksekusi: musuh yang mati sebelum puncak tidak ikut; musuh spawn di jendela itu boleh ikut.
- Aturan combo/skor (register dulu, cap 30, boss 25% max HP, elite 75% max HP, source `'nuke'`) tetap.

`t = 650` shake selesai. `t = 900` putih hilang, BGM kembali, guard dilepas. Imun tetap berjalan sampai ~1050 via timer tetap, tidak menunggu callback animasi.

Nuke tanpa musuh tetap memakai efek penuh (batch skor sudah no-op saat 0 kill).

## 4. Guard & penundaan

- `PowerUpManager.canUseNuke(): boolean` dipanggil di `Game.updateSlotKeybinds()` sebelum `slotManager.use(i)`; kalau false → `continue`, slot tidak berkurang.
- `useNuke()` tetap punya early-return guard sebagai pertahanan; ini bukan jalur eksekusi kedua.
- Satu-satunya penundaan ada di `PowerUpManager.useNuke()` via `scene.time.delayedCall(killDelayMs, …)`. Blok kill lama dipindah verbatim ke private `executeNukeKill()` lalu dipanggil dari callback tersebut.
- `cancelNuke()` menghapus timer dan melepas guard; dipanggil dari `Game.resetRun()` dan `handleShutdown()`.

## 5. Visual / audio / pause

File baru `src/game/systems/NukeFeedback.ts`:
- Hanya subscribe `NUKE_STARTED`, `NUKE_IMPACT`, dan perintah reset; tidak memegang logika gameplay.
- Bola api: `this.add.circle(...)` di tengah play area, depth `nukeFireball`, tween scale/alpha selama `fireball.durationMs`. Placeholder tanpa asset; ganti asset final cukup di config.
- Flash: rectangle putih `setScrollFactor(0)`, depth `nukeFlash`, alpha 1 di puncak lalu tween ke 0 sekali — tidak strobo.
- Shake: `camera.shake(durasi, intensitas, true)` supaya menimpa shake berjalan; shake tanpa `force` dari sistem lain tidak akan menskip nuke. Karena efek kamera tetap berjalan saat scene di-pause, simpan sisa durasi lewat `update(delta)` fixed-step; saat PAUSE `shakeEffect.reset()`, saat RESUME `shake(remaining, intensity, true)`.
- Tween & Clock scene ikut freeze saat `scene.pause()`; tidak pakai `setTimeout`/`setInterval`.
- Audio stub: `playSfx(key)` no-op bila `scene.cache.audio.exists(key)` false; ducking lewat hook `setMusicSound()` yang saat ini null → tidak ada perubahan volume nyata, tidak error.

`DepthConfig`: tambah `nukeFireball` (antara `effect` dan `worldUi`) dan `nukeFlash` (di atas `worldUi`).

## 6. File yang akan diubah saat implementasi

| File | Perubahan |
|---|---|
| `src/game/config/effect/NukeConfig.ts` | baru: config nuke |
| `src/game/utils/nukeTiming.ts` | baru: nilai turunan murni |
| `src/game/systems/NukeFeedback.ts` | baru: visual + shake + stub audio |
| `src/game/config/GameEvents.ts` | tambah `NUKE_STARTED`, `NUKE_IMPACT` |
| `src/game/config/DepthConfig.ts` | tambah 2 depth nuke |
| `src/game/systems/PowerUpManager.ts` | guard, `canUseNuke()`, `cancelNuke()`, delay kill + emit event |
| `src/game/scenes/Game.ts` | wiring feedback, guard pre-check, pause/resume shake, cleanup reset/shutdown |
| `docs/struktur-file.md` | daftarkan 3 file baru di `src/` (plan ini sudah didaftarkan lebih dulu) |

TIDAK disentuh: `Player.ts`, `BaseEntity.ts`, `ScoreSystem.ts`, `ComboScoreConfig.ts`, `NukeBuff.ts`, event `PLAYER_HIT`, `AssetKeys`/`AssetManifest`.

## 7. Uji manual (selesai kalau)

1. Tekan nuke: api mengembang → putih puncak, musuh hilang tepat di puncak (bukan t=0), shake + dentuman bareng, putih memudar, total ~1 detik.
2. HUD tidak putih dan tidak goyang.
3. Player bisa bergerak & tidak bisa kena hit sampai imun habis (~1,05 dtk).
4. Stack nuke ≥2: yang kedua ditolak, slot tidak berkurang.
5. Pause di tengah efek lalu resume: timeline lanjut dari titik terakhir, kill tetap sekali.
6. Game over/restart di tengah efek: tidak ada sisa flash, ducking, imun, atau delayed kill.
7. Nuke tanpa musuh: efek tetap jalan penuh.
8. Ubah satu angka durasi di `NukeConfig.ts`: imun, guard, dan efek ikut menyesuaikan.

Verifikasi statis: `node "node_modules\typescript\bin\tsc" --noEmit`.

## 8. Yang tidak bisa diverifikasi di tahap plan

Tidak ada aset audio → suara/ducking tidak bisa didengar; perilaku pause camera shake Phaser 4 harus dibuktikan di browser; timing subjektif ~1 detik dan cleanup game-over perlu uji lapangan. Belum ada test otomatis di repo.
