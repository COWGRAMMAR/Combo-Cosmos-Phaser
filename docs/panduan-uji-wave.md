# Panduan Uji Konfigurasi Wave

Dokumen ini untuk menguji alur wave runtime yang dipakai game (`WaveManager`) dan tuning datanya.

## File yang relevan

- `src/game/config/WaveConfig.ts` — durasi, interval, cap wave, jarak intermission/clear, mulai Tier 2, spread Tier 2.
- `src/game/config/enemy/EnemySpawnPresets.ts` — paket spawn Grunt (bobot formasi/aim/speed).
- `src/game/systems/enemy/WaveManager.ts` — state machine wave (`intermission -> active -> wave_clear`).
- `src/game/systems/enemy/SpawnManager.ts` — interval acak dan pemilihan paket berbobot.
- `src/game/scenes/Game.ts` — wiring wave, overlay, pause, checkpoint run.

## Cara menjalankan

1. Jalankan game: `npm run dev` lalu buka `http://localhost:8080`.
2. Mulai dari Main Menu (`Start` / `Lanjut`).
3. Amati overlay wave di tengah-atas area play.

## Alur yang diharapkan

1. **Wave 1 mulai dengan intermission** (default 5 detik) + countdown.
2. Masuk **ACTIVE**: channel Grunt mulai spawn (interval awal default 2–4 detik).
3. Saat durasi wave habis, spawn berhenti; wave belum clear kalau masih ada musuh aktif.
4. **WAVE CLEAR** muncul saat spawn selesai dan arena bersih (default 3 detik).
5. Lanjut otomatis ke intermission wave berikutnya.
6. **Tier 2 mulai muncul di wave 3** (sesuai `WaveConfig.tier2StartWave`).
7. Progresi sulit naik sampai cap (`WaveConfig.capWave`, default 15), lalu stabil di nilai cap.

## Tuning cepat

Ubah nilai di `src/game/config/WaveConfig.ts`:

- Lebih cepat/ramai: kecilkan `gruntIntervalSec` / `tier2IntervalSec`.
- Wave lebih panjang: naikkan `durationSec`.
- Uji Tier 2 lebih awal: set `tier2StartWave` ke `1`.
- Uji cap lebih cepat: kecilkan `capWave` (mis. `3`).
- Intermission/clear lebih singkat untuk test cepat: kecilkan `intermissionMs` / `clearMs`.

Ubah bobot Grunt di `src/game/config/enemy/EnemySpawnPresets.ts` (field `weight`).

Setelah ubah config, reload halaman (Vite hot reload biasanya cukup).

## Checklist verifikasi

- [ ] Countdown intermission berjalan dan pause saat game dipause.
- [ ] Spawn Grunt muncul saat state `ACTIVE`.
- [ ] Tier 2 tidak muncul sebelum `tier2StartWave`.
- [ ] Wave tidak clear sebelum semua musuh aktif habis.
- [ ] Setelah clear, wave naik ke nomor berikutnya.
- [ ] Saat pause, progres wave/spawn/countdown tidak jalan.
- [ ] Setelah Game Over, wave tidak lanjut saat delay game-over.
- [ ] Continue (`Lanjut`) mulai dari wave tersimpan (checkpoint wave clear).

## Catatan

- Untuk test statis musuh tanpa wave, pakai `docs/panduan-uji-enemy-static.md`.
- Tombol debug mati saat game di-pause (Phaser `JustDown`).
