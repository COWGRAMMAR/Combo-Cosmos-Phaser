# Struktur File — Combo-Cosmos-Phaser

- **Status:** Fase 0 (fondasi class) + InputManager + Fase 1 (bullet foundation) + Fase 2–4 (survival, efek & power-up, dash) + Fase screen/scale/layer/game loop + HUD power-up + Grunt Tipe 1 (pola single/wall/stream, rain berbasis pola, hit flash & ledakan) + power-up item movement (3 pola gerak, pool 50, pickup berbasis jarak & kapasitas inventory) + dynamic spawn zone (zona 300×300 berpindah tiap 1 item (sesuai `itemsPerZone`), jarak minimum 150 px dari player, straight diagonal, despawn 4 sisi) + pemisahan config power-up ke 4 domain (render/item/spawn/movement) & DebugConfig terpusat + fondasi bahasa (LanguageManager, JSON terjemahan, TranslatedText, script `lang:check`) + **combo & score system (Tahap 1: mesin murni tanpa enemy)** + **HUD Kiri (skor, combo, pengali, dash) + HudDataProvider + IHudGameSource** + storage layer (Tahap 1 save system) + profile service Tahap 2 (validator, SettingsDefaults, adapter SettingsManager) + kontrak damage/kill enemy (tier, maxHp, takeDamage, enemy-killed) + nuke batch + **graze (radius config, 1x per peluru, mati saat dash)** + **high score di profil & tampil di layar GameOver** + dokumentasi save system (`save-system.md` arsitektur + `save-ui-wiring.md` panduan UI) + **feedback nuke (bola api, flash, shake, ducking stub, imun, guard, delay kill)** + **enemy Tier 2 dengan anchoring node: pool 8/jenis, spawn tombol I/O/M, overflow, visual node di debug**
- **Catatan save:** Tahap 1, 2, 3a, 4 (logic), 5, dan 6 (logic) selesai di kode. Profil sekarang dibuat dari popup nama di `Boot`, jadi `commitHighScore` aktif dan rekor tersimpan. Popup memakai komponen resmi `Popup` (`PopupConfig`), belum final art.
- **Tanggal:** 2026-12-05
- **Scope dokumen:** **hanya struktur folder/file**. Rencana class, field, method, dan urutan implementasi tidak lagi disimpan sebagai dokumen terpisah (implementasi aktual ada di `src/`). Rencana porting arsitektur ada di `plans/1#-bullet-hell-porting.md`. Kontrak bullet system ada di `docs/bullet-system.md`.

Dokumen ini adalah **sumber kebenaran struktur file**. Jika isinya berbeda dengan kondisi repo, struktur dianggap belum selesai dikerjakan.

---

## 1. Struktur Folder Saat Ini (verified 2026-12-05)

```
Combo-Cosmos-Phaser/
├─ index.html
├─ package.json
├─ tsconfig.json
├─ README.md
├─ AGENTS.md
├─ 1#-handover-enemy-wave.md   # handover dependency tahap 3b: nomor wave, WAVE_CLEARED, startAt
├─ run-desktop.bat             # double-click peluncur aplikasi desktop Windows
├─ run-desktop.ps1             # build web bila perlu, build wrapper, jalankan exe
├─ desktop/
│  ├─ ComboCosmos.slnx         # solusi .NET 11
│  └─ ComboCosmos/             # proyek WPF + WebView2
├─ vite/
│  ├─ config.dev.mjs
│  └─ config.prod.mjs
├─ public/
│  ├─ assets/                     # sprite, tilemap
│  └─ audio/                      # aset audio .mp3 (22 file)
├─ scripts/
│  └─ check-language-keys.mjs     # pembanding key en vs id (`node scripts\check-language-keys.mjs`; `npm run lang:check` bisa ENOENT di UNC)
├─ plans/
│  ├─ 1#-bullet-hell-porting.md   # (existing)
│  ├─ 9#-combo-score-spec.md      # spesifikasi combo & skor
│  ├─ save-system/                # plan save/persistence, dipecah per tahap
│  │  ├─ save-system-plan.md      # plan induk: keputusan final, layer, diagram, daftar tahap
│  │  ├─ 1#-storage-layer.md      # tahap 1: storage layer generik + probe + storageProblem
│  │  ├─ 2#-validator-dan-profile-service.md  # tahap 2: validator profile + profile service
│  │  ├─ 3#-run-service.md        # tahap 3a: run service (snapshot, validasi, consume)
│  │  ├─ 4#-trigger-run.md        # tahap 3b: trigger checkpoint/kalah/lanjut (NUNGGU wave)
│  │  ├─ 5#-api-flow-menu.md      # tahap 4: API flow menu (bootState, hasValidRun, saran backup)
│  │  ├─ 6#-integrasi-settings.md # tahap 5: integrasi menu setting (SELESAI)
│  │  ├─ 7#-backup-profil.md      # tahap 6: export/import profil (LOGIC SELESAI; UI popup resmi, art final menunggu)
│  │  └─ 8#-logic-4-6-placeholder-ui.md # catatan eksekusi: SaveApi, backup, popup placeholder, UI menu
│  └─ enemy/
│     ├─ 12#-wave-manager.md      # rencana sistem wave (intermission/active/clear, progresi cap wave 30)
│     ├─ Ide Enemy.md             # desain pola gerak & serangan enemy
│     └─ Placeholder Enemy.md     # spesifikasi visual placeholder
├─ docs/
│  ├─ struktur-file.md            # dokumen ini
│  ├─ bullet-system.md            # kontrak fondasi bullet untuk kerja paralel
│  ├─ enemy-api.md                # kontrak API enemy untuk skor, power-up, dan nuke (Cow)
│  ├─ enemy-presets.md            # preset paket spawn Grunt/Tier 2 (fixed/adaptif) untuk SpawnManager/WaveManager
│  ├─ asset-system.md             # arsitektur aset: manifest, resolve, animasi, peta migrasi atlas
│  ├─ asset-system-alur-sederhana.md # alur aset sampai render + aturan main (bahasa sederhana, untuk manusia & AI)
│  ├─ debug-toggles.md            # daftar tombol debug, efek, isi overlay, cara menambah
│  ├─ panduan-uji-wave.md         # panduan uji konfigurasi wave runtime (WaveManager/interval/spread/checkpoint)
│  ├─ panduan-uji-enemy-static.md # panduan uji musuh statis/debug (GruntTestRunner, spawn Tier 2)
│  ├─ language.md                 # kontrak bahasa: pemakaian TranslatedText, konvensi key, aturan restart, larangan teks di gambar
│  ├─ hud-system.md               # dokumentasi HUD untuk designer: arsitektur, HudConfig, language keys, TranslatedText, workflow modifikasi UI-only
│  ├─ save-system.md              # arsitektur save: layer, key storage, bentuk data, validator, alur, API, known gaps
│  ├─ save-ui-wiring.md           # panduan UI save untuk designer: katalog popup/pesan, replikasi kondisi khusus, peta file
│  ├─ testing-save.md             # prosedur uji manual save system (debug/tooling)
│  ├─ build.md                    # panduan build web dan prasyarat desktop
│  └─ desktop-app.md              # struktur wrapper desktop, alur runtime, lokasi data
└─ src/
   ├─ main.ts                     # bootstrap DOM
   ├─ vite-env.d.ts
   └─ game/
      ├─ main.ts                  # Phaser GameConfig
      ├─ config/
      │  ├─ PlayerConfig.ts       # hp, hitbox, nyawa, weapon, shockwave, atk speed, shield, laser, dash, nuke
      │  ├─ EnemyConfig.ts        # hp musuh, hit flash, ledakan, bullet (speed/radius/pool/margin/lifetime)
      │  ├─ GruntConfig.ts        # hp/radius/despawn/pool + senjata & parameter pola Single/Wall/Stream + rain (termasuk spawnX override)
      │  ├─ MachineGunConfig.ts   # serangan Machine Gun Tier 2: HP, turret, timer Aim/Burst, spread; posisi hanya nilai awal konstruksi
      │  ├─ SharpshooterConfig.ts # serangan Sharpshooter Tier 2: HP, turret, Charge, voli spread, telegraph
      │  ├─ MissileCruiserConfig.ts # serangan Missile Cruiser Tier 2: HP, turret, Aim/Burst salvo homing
      │  ├─ Tier2MovementConfig.ts # gerak anchoring Tier 2: 6 node 2×3, entry/overflow, rentang spawn, timeout, ukuran pool
      │  ├─ WaveConfig.ts         # wave runtime: intermission/clear, cap wave, durasi/interval, bobot spread Tier 2
      │  ├─ WorldConfig.ts        # background, letterbox, delay game over, frame play area
      │  ├─ ScreenConfig.ts       # sumber kebenaran canvas, play area, panel HUD, spawn
      │  ├─ TimeConfig.ts         # target/batas FPS + fixed step dan batas akumulasi
      │  ├─ DepthConfig.ts        # urutan layer render bernama
      │  ├─ HudConfig.ts          # HUD nested domain: label (shared) → left (score/combo/multiplier/dash dgn x,y,bar) → right (hp/slot/buffRow dgn x,y); single source untuk semua visual HUD
      │  ├─ PauseConfig.ts        # overlay/title/hint + offset & gaya tombol pause (tanpa config dialog)
      │  ├─ PopupConfig.ts        # data murni komponen popup: scrim, panel, warna aksi (normal/hover/danger), offset, font, maxLength nama
      │  ├─ AssetKeys.ts          # key logis aset (texture) & audio (AudioKeys) — sumber nama key untuk manifest
      │  ├─ AssetManifest.ts      # data murni: entri file/placeholder/audio, frame, dan tabel animasi
      │  ├─ AudioConfig.ts        # data murni audio: channel (music/sfx), baseVolume, throttle anti-clipping, pauseDuckRatio
      │  ├─ GameEvents.ts         # konstanta nama event
      │  ├─ InputBindings.ts      # default binding action → key, daftar tombol sah, action yang bisa di-rebind
      │  ├─ SettingsConfig.ts     # nilai default volume + daftar action rebindable (tanpa kunci storage)
      │  ├─ effect/               # config efek power-up (preset timing/visual per jenis efek)
       │  │  └─ NukeConfig.ts     # data murni timing & visual feedback nuke
       │  ├─ PowerUpConfig.ts      # power-up 4 domain: render (visual item, ikon) → item (slot, stack, pickup, pool, interval) → spawn (spawnZone, jarak aman player, bobot) → movement (kantong pola + rentang speed/amp/ampY/freq/sudut)
      │  ├─ ComboScoreConfig.ts  # config combo & skor: timerMs, tier multiplier (int), nukeComboCap, base per tier, grazeValue, bonusLaser/Ram, itemPickupScore, buffActivateScore, nukeRatio; types EnemyTier, DamageSource
      │  ├─ language/             # sumber kebenaran bahasa (config + data JSON)
      │  │  ├─ LanguageConfig.ts  # daftar bahasa, default, fallback (tanpa storageKey)
      │  │  ├─ en.json            # terjemahan Inggris (flat, key bertitik)
      │  │  └─ id.json            # terjemahan Indonesia (struktur key identik)
      │  └─ enemy/
      │     └─ EnemySpawnPresets.ts # preset paket spawn Grunt fixed (data murni) untuk WaveManager/SpawnManager
      ├─ scenes/
      │  ├─ Boot.ts               # preload aset boot lewat AssetManager
      │  ├─ Preloader.ts          # preload aset main + generate placeholder + registrasi animasi
      │  ├─ MainMenu.ts
      │  ├─ Game.ts               # assembler: pool, overlap, update loop, resetRun
      │  ├─ Hud.ts                # scene paralel, dua kamera panel samping (placeholder TEMP)
      │  ├─ Pause.ts              # overlay pause + popup konfirmasi kembali ke menu
      │  ├─ Settings.ts           # scene pengaturan: Keybinds, Audio, Language
      │  └─ GameOver.ts
      ├─ entities/
      │  ├─ BaseEntity.ts         # abstract, extends Phaser.Physics.Arcade.Sprite
      │  ├─ IDamageable.ts        # interface takeDamage
      │  ├─ bullet/
      │  │  ├─ Bullet.ts          # abstract: activate/deactivate/radius (tanpa fisika)
      │  │  ├─ PlayerBullet.ts    # body fisika + damage
      │  │  └─ EnemyBullet.ts     # tanpa body + hook moveStep
      │  ├─ effects/
      │  │  ├─ Shield.ts         # lingkaran placeholder shield di sekitar pemain
      │  │  └─ Shockwave.ts       # ring meluas, membersihkan peluru musuh di radius
      │  ├─ player/
      │  │  ├─ Player.ts          # gerak, nyawa, i-frame, shield, dash
      │  │  ├─ PlayerState.ts     # string enum
      │  │  ├─ PlayerWeapon.ts    # cooldown + jalur tembakan (1–5) + multiplier cooldown
      │  │  └─ PlayerLaser.ts     # laser persisten, damage per interval (bukan pool)
      │  └─ enemy/
      │     ├─ Enemy.ts           # base musuh: hit flash (tint) + event kematian, tanpa asumsi static
      │     ├─ EnemyState.ts      # string enum
      │     ├─ DummyEnemy.ts      # alat debug musuh diam; TIDAK di-wire ke Game
      │     ├─ Grunt.ts           # musuh Tipe 1: gerak via pattern + tembak + despawn
      │     ├─ Tier2Enemy.ts      # base Tier 2: badan + turret, aim, movement, snapTo, die/destroy
      │     ├─ MachineGun.ts      # serangan Machine Gun: Aim/Burst + spread peluru
      │     ├─ Sharpshooter.ts    # serangan Sharpshooter: Charge → voli + telegraph
      │     ├─ MissileCruiser.ts  # serangan Missile Cruiser: Aim/Burst salvo homing
      │     ├─ movement/
      │     │  ├─ AnchoringNodeManager.ts # status 6 node, booking, timeout, release
      │     │  └─ AnchoringMovement.ts    # gerak entry/anchored/overflow per unit
      │     └─ patterns/
      │        ├─ IMovementPattern.ts # kontrak pola gerak musuh
      │        └─ LinearMovement.ts   # gerak lurus dengan speed + sudut
      ├─ systems/
      │  ├─ AssetManager.ts       # satu pintu aset: preload manifest, placeholder, animasi, resolve key→AssetRef
      │  ├─ InputManager.ts       # implementasi IInputSource di atas KeyboardPlugin
      │  ├─ EnemyBulletManager.ts # satu loop untuk semua peluru musuh (shield-aware)
      │  ├─ EffectManager.ts      # satu timer durasi untuk semua efek (refresh, bukan stack)
      │  ├─ NukeFeedback.ts       # feedback nuke: bola api, flash, shake, ducking & audio stub
       │  ├─ PowerUpManager.ts     # eksekusi efek power-up, delegasi ke buff class + slot manager
      │  ├─ PauseManager.ts       # pause/resume Game+Hud, auto-pause BLUR/HIDDEN
      │  ├─ LanguageManager.ts    # bahasa aktif: init(language), t(), setLanguage(), toggleLanguage(); memori + emit, persistensi dititip ke profileService
      │  ├─ SettingsManager.ts    # adapter tanpa state: baca/tulis lewat profileService, emit KEYBINDS_CHANGED & VOLUME_CHANGED, resetAll
      │  ├─ SoundManager.ts        # pusat kendali audio: volume master/music/sfx, BGM, loop SFX, throttling, ducking, unlock autoplay
      │  ├─ ScoreSystem.ts        # mesin combo & skor murni (tanpa Phaser): combo, timer fixed-step, tier multiplier, scoring integer math, batch nuke, API: registerKill/addGraze/addFlat/onPlayerHit/beginBatch/endBatch/update/reset + getters read-only
      │  ├─ IHudGameSource.ts    # kontrak 4 getter sumber data HUD (Game scene wajib implementasikan)
│  ├─ HudDataProvider.ts    # pintu baca HUD read-only: bungkus IHudGameSource, ekspos skor/combo/multiplier/timer, nyawa/dash, slot/buff aktif; tanpa mutasi, tanpa Phaser, tanpa alokasi per frame
      │  ├─ power-ups/            # sistem power-up (buff, slot, aktif, spawn)
      │  │  ├─ IPowerUpBuff.ts    # kontrak kelas buff (isValid, getWeight, apply, blocksNormalFire)
      │  │  ├─ PowerUpBuffType.ts # enum tipe buff: Lane, AtkSpeed, Shield, Laser, Nuke, Life
      │  │  ├─ PowerUpCategory.ts # enum kategori: AutoPickup, Slotted
│  │  ├─ PowerUpItem.ts      # satu item di dunia: pola gerak, base posisi, reset()/advance()/predict()/setBlocked(), getter pola & sudut
│  │  ├─ PowerUpMovement.ts  # registry 3 pola gerak murni (straight diagonal + sine + infinity) + kantong pola + roll parameter + validasi config
      │  │  ├─ PowerUpSlotManager.ts # inventory slot (3 slot, stack, keybind 1/2/3, E+1/2/3 buang, canAccept)
      │  │  ├─ ActiveBuffManager.ts # buff aktif dengan pause/resume durasi + flag blocksNormalFire
      │  │  ├─ PowerUpSpawnManager.ts # spawn item: pool 50, kantong jenis (bobot) & pola, zona 300×300 berpindah sesuai itemsPerZone, jarak aman player, updateItems fixed-step + despawn 4 sisi
      │  │  ├─ LaneBuff.ts        # AutoPickup: tambah jalur tembakan (max 5)
      │  │  ├─ LifeBuff.ts        # AutoPickup: tambah nyawa (max 5)
      │  │  ├─ AtkSpeedBuff.ts    # Slotted: tembak lebih cepat (fire-rate)
      │  │  ├─ ShieldBuff.ts      # Slotted: kebal peluru musuh (shield)
      │  │  ├─ LaserBuff.ts       # Slotted: laser lurus, blokir tembakan biasa
      │  │  └─ NukeBuff.ts        # Slotted: bom instan, damage semua musuh
      │  ├─ effects/
      │  │  └─ EnemyExplosionPool.ts # pool ledakan musuh: membesar + memudar, tanpa tween
      │  └─ enemy/
      │     ├─ EnemyManager.ts    # facade spawn Grunt/Tier2, override per-spawn, config movement, hitung musuh aktif
      │     ├─ SpawnManager.ts    # simulator 1 sesi spawn (1 channel), interval acak, paket enemy berbobot
      │     ├─ WaveManager.ts    # state machine wave tak terhingga (intermission/active/clear) + progresi kesulitan
      │     ├─ GruntPool.ts       # pool prewarm Grunt + group untuk overlap/laser/bom
      │     ├─ Tier2SpawnManager.ts # pool 8 unit/jenis Tier 2 + node bersama: spawn/reset/update/destroy
      │     ├─ GruntTestRunner.ts # skenario tes Grunt tanpa WaveManager
      │     ├─ IGruntFormation.ts  # kontrak formasi spawn tes
      │     ├─ SingleFormation.ts  # pola dasar: satu unit meluncur ke bawah
      │     ├─ RainFormation.ts    # rain: mengulang satu jenis pola dasar
      │     ├─ WallFormation.ts    # pola dasar: satu baris unit, sekali per run
      │     └─ StreamFormation.ts  # pola dasar: satu kolom, unit muncul berurutan
      ├─ debug/                     # alat debug: config, state, tombol, overlay, dan panel khusus
      │  ├─ DebugConfig.ts        # sumber tunggal debug: enabled=false, F1 master, mode `[`/`]`/`\`/`;`, 8 slot R T Y U F G H J, tombol I/O/M Tier 2, label, stress, graphics (aim/node)
      │  ├─ DebugMode.ts          # union mode debug: none | stress | powerup | score | panel
      │  ├─ EnemyTestConfig.ts    # skenario tes Grunt (single/wall/stream/rain) + reset key opsional
      │  ├─ DebugTools.ts         # F1 master lalu 4 mode eksklusif `[`/`]`/`\`/`;`, 8 slot bersama, tombol I/O/M spawn Tier 2, aim semua unit + status node; pathGraphics/hitbox/enemy/node terpisah
      │  ├─ DebugOverlay.ts       # panel stat mode `;`: header DEBUG/MODE/PANEL + legend, FPS, pool, nyawa, status efek & skenario Grunt
      │  ├─ ScoreDebug.ts         # panel mode score: skor/combo/timer/batch + legend 8 slot; tanpa tombol sendiri (dari DebugTools)
      │  └─ PowerUpDebugPanel.ts  # panel mode power-up: power-up terakhir + legend 8 slot; tanpa tombol sendiri
      ├─ ui/
      │  ├─ HudManager.ts         # koordinator panel HUD kiri + kanan; buat HudDataProvider dari IHudGameSource, inject ke kedua panel
      │  ├─ HudLeftPanel.ts       # panel kiri: SKOR, COMBO (+bar timer), PENGALI, DASH (+bar cooldown); konsumsi HudDataProvider
      │  ├─ HudRightPanel.ts      # panel kanan: HP + slot buff + daftar durasi buff; konsumsi HudDataProvider (tanpa gameScene langsung)
      │  ├─ PowerUpSlotBox.ts     # komponen satu kotak slot buff
      │  ├─ ActiveBuffRow.ts      # komponen satu baris durasi buff aktif
      │  ├─ Popup.ts               # komponen popup resmi: panel + scrim + body + input + aksi variant + message + onEscape
      │  ├─ downloadTextFile.ts   # unduh teks sebagai file lewat Blob + anchor (untuk backup)
      │  ├─ bindButtonAudio.ts    # helper pasang SFX hover/klik tombol UI ke SoundManager
      │  └─ TranslatedText.ts     # Text yang menyimpan key + params dan refresh saat bahasa berubah
      ├─ services/
      │  ├─ SaveApi.ts           # facade tipis save untuk UI: boot state, run, highscore, warning, saran backup
      │  ├─ run/                   # Tahap 3a save system: snapshot run sekali pakai (tanpa Phaser)
      │  │  ├─ RunTypes.ts        # versi skema, ID slot, inventory, bentuk RunSnapshot & hasil load
      │  │  ├─ RunSnapshotValidator.ts # validasi ketat snapshot mentah; field asing dibuang, tanpa repair/migrasi
      │  │  └─ RunService.ts      # simpan/baca satu snapshot di `cosmos:run`, validasi sebelum tulis
      │  ├─ storage/              # storage layer generik (Tahap 1 save system, tanpa Phaser)
      │  │  ├─ StorageKeys.ts     # konstanta key/sufiks/sentinel probe + helper backupKeyFor (murni)
      │  │  ├─ StorageResult.ts   # union hasil read: ok (unknown) / empty / corrupt (raw)
      │  │  └─ StorageLayer.ts    # read/write/remove/copyRawToBackup + flag storageProblem + probe
       │  └─ profile/              # Tahap 2 save system: satu profil valid di memori
       │     ├─ ProfileTypes.ts    # versi, nama default, bentuk Profile, status load, hasil validasi
       │     ├─ SettingsDefaults.ts# default language/keybinds/volumes + tipe ProfileSettings
       │     ├─ ProfileValidator.ts# nama, settings & profile: repair per field + warn (murni)
       │     └─ ProfileService.ts  # load, getSettings, updateSettings, createProfile, highscore, delete, replace
      │  └─ backup/              # Tahap 6 save: export/import file profil
      │     ├─ BackupTypes.ts    # marker "cosmos backup", bentuk BackupFile, hasil parse
      │     └─ BackupService.ts  # exportProfile (dari memori) / parseBackupFile (strict) / importProfile
      ├─ types/
      │  ├─ Team.ts               # enum Team
      │  ├─ PowerUpType.ts        # enum tipe power-up (vocabulary lintas layer, dipakai config & systems)
      │  ├─ EntityConfig.ts       # interface config konstruktor entity
      │  ├─ Combat.ts             # EnemyTier, DamageSource, EnemyKilledPayload, IEnemyDamageable
      │  ├─ AssetRef.ts           # referensi tekstur siap pakai: { texture, frame? }
      │  ├─ InputAction.ts        # enum aksi input lintas layer
      │  ├─ EffectType.ts         # enum jenis efek durasi
      │  ├─ IEnemyBulletSpawner.ts # kontrak spawn peluru musuh untuk entity
      │  ├─ IHomingMissileSpawner.ts # kontrak spawn misil penjejak untuk Missile Cruiser
      │  ├─ Tier2EnemyType.ts     # union jenis Tier 2: machineGun | sharpshooter | missileCruiser
      │  ├─ ITargetPosition.ts    # kontrak posisi target tembakan musuh
      │  ├─ IInputSource.ts       # kontrak sumber input (tanpa Phaser)
      │  └─ Language.ts           # LanguageCode, TranslationParams, TranslationTable
      └─ utils/
         ├─ computeFit.ts         # hitung skala FIT (letterbox) + offset tengah dari ukuran window
         ├─ designCamera.ts       # apply/bind kamera desain: zoom + centerOn + listener resize
         ├─ fixedStep.ts          # helper loop fixed timestep (ekstraksi duplikat Game.ts & BaseEntity.ts)
         ├─ ShuffleBag.ts         # kantong acak tanpa pengembalian (draw/refill/clear) untuk pilihan berbobot
         ├─ nukeTiming.ts         # turunan timing nuke murni dari NukeConfig (kill/imun/guard)
          └─ normalizeKeyName.ts   # terjemah KeyboardEvent.key ke nama tombol Phaser, tolak ESC dan mouse
```

---

## 2. Rencana File Fase Berikutnya (BELUM dibuat)

Jangan dianggap ada sampai file-nya benar-benar dibuat.

```
src/game/
├─ entities/enemy/patterns/
│  └─ HomingPattern.ts
├─ systems/
│  ├─ WaveManager.ts
│  ├─ DifficultyManager.ts
│  ├─ SpawnQueue.ts
│  └─ SkillManager.ts
├─ ui/
│  └─ CooldownIndicator.ts
└─ utils/
   └─ math.ts
```

Catatan: `config/GameConfig.ts` dan `entities/projectile/*` dari rencana lama **tidak dipakai**.
Konfigurasi dipisah per domain (`PlayerConfig`, `EnemyConfig`, `WorldConfig`, `PowerUpConfig` 4 domain, `DebugConfig`), dan bullet
berada di `entities/bullet/` karena dipakai bersama player dan enemy.

---

## 3. Aturan Penempatan File

| #  | Aturan                                                                                              | Alasan                                   |
| -- | --------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| 1  | Satu class = satu file, nama file = nama class (`PascalCase.ts`)                                       | pencarian mudah, diff git bersih         |
| 2  | Arah dependensi folder: `scenes → systems → entities → types/utils/config`; `entities` tidak boleh import `systems`/`scenes` | anti circular import                     |
| 3  | Tanpa barrel `index.ts` sampai benar-benar diperlukan                                                 | barrel memicu circular import + HMR lambat |
| 4  | Maksimal 3 level folder di bawah `src/game/`; kedalaman terdalam yang diizinkan adalah `entities/enemy/patterns/` dan `entities/enemy/movement/` | lebih dari itu = pembagian tanggung jawab salah |
| 5  | Folder sistem memakai `src/game/systems/`, **bukan** `src/core/`                                       | keputusan desain (lihat plan entities)   |
| 6  | **Setiap penambahan/penghapusan/perpindahan file atau folder wajib langsung memperbarui dokumen ini**   | dokumen ini jadi sumber kebenaran struktur |
| 7  | Semua nilai yang bisa di-tuning (balance, keybind, asset key, nama event, timing, ukuran/warna, tabel wave/spawn) wajib di `config/`; `scenes/`, `entities/`, `systems/` dilarang menyimpan magic number/string untuk nilai tersebut | data-driven, mudah diubah tanpa menyentuh logika |
| 8  | `config/` hanya data murni (`as const`), tanpa logika, object Phaser, atau side effect; boleh import dari `types/` dan config lain yang juga murni data. Pengecualian: `config/language/*.json` berisi data terjemahan murni yang di-import bundler saat build | config tetap deklaratif dan aman diimpor |
| 9  | `types/` adalah lapisan terbawah: vocabulary/interface/enum lintas layer; tidak boleh import `config/`/`systems/`/`entities/`/`scenes/` | mencegah dependensi melingkar |
| 10 | Nilai runtime (hp saat ini, score, combo) **bukan** config | state berubah tiap frame, bukan data desain |
| 11 | Peluru pemain memakai body Arcade Physics; peluru musuh **tanpa body** dan dihitung manual oleh `EnemyBulletManager` | ribuan peluru musuh tetap ringan |
| 12 | Pool diisi (prewarm) saat konstruksi, lalu di-cache sebagai array; hot loop memakai `for` biasa | tidak ada alokasi object/array per frame |
| 13 | Jangan `destroy()` objek pool; pakai `setActive(false)` + `setVisible(false)` (+ `body.enable = false` bila punya body) | objek dipakai ulang tanpa GC pressure |
| 14 | Semua efek berdurasi memakai satu `EffectManager` (delta-driven); pickup ulang me-refresh durasi, bukan menumpuk | satu sumber timer, pause & reset konsisten |
| 15 | Efek yang butuh objek sendiri (laser, shockwave) tetap dikelola `Game`, bukan lewat pool bullet | jelas mana yang pool, mana yang objek tunggal |

---

## 4. Referensi

- Kontrak bullet system & aturan performa: `docs/bullet-system.md`
- Kontrak API enemy untuk skor/power-up (Cow): `docs/enemy-api.md`
- Arsitektur aset & peta migrasi atlas: `docs/asset-system.md`
- Alur aset sampai render (versi sederhana): `docs/asset-system-alur-sederhana.md`
- Daftar tombol debug (F1 + [ ] \ ; + R T Y U F G H J) & isi overlay: `docs/debug-toggles.md`
- Panduan uji konfigurasi wave runtime: `docs/panduan-uji-wave.md`
- Panduan uji musuh statis/debug: `docs/panduan-uji-enemy-static.md`
- Kontrak bahasa (pemakaian `TranslatedText`, konvensi key, aturan restart, larangan teks di gambar): `docs/language.md`
- **Dokumentasi HUD untuk designer (UI-only workflow, HudConfig, language keys): `docs/hud-system.md`**
- Arsitektur save system (layer, key storage, data, validator, API, known gaps): `docs/save-system.md`
- Panduan UI save untuk designer (katalog popup/pesan, replikasi kondisi khusus, peta file): `docs/save-ui-wiring.md`
- Prosedur uji manual save: `docs/testing-save.md`
- Panduan build: `docs/build.md`
- Struktur wrapper desktop: `docs/desktop-app.md`
- Kontrak pengaturan/keybind/volume: `docs/settings-system.md`
- Rencana porting arsitektur (pooling, wave, difficulty, skill, profile): `plans/1#-bullet-hell-porting.md`
