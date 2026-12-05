# Handover Sistem Enemy / Wave — Dependency Tahap 3b Save System

Save game sudah selesai sampai logic Tahap 4 dan Tahap 6. Tapi checkpoint belum bisa jalan karena game belum punya nomor wave dan belum jelas kapan sebuah wave dianggap selesai. Teman yang pegang sistem enemy dan wave hanya perlu menyiapkan tiga hal: sumber nomor wave, tanda "wave clear" yang keluar tepat satu kali, dan cara memulai game langsung di wave tertentu. Begitu tiga hal itu ada, sisi save tinggal menyambungnya.

## Ringkasan untuk manusia

| Kebutuhan | Yang harus disiapkan | Kenapa |
| --- | --- | --- |
| Nomor wave yang jelas | `WaveManager` jadi satu-satunya sumber nomor wave, mulai dari 1 (1-based), dengan getter `getCurrentWave()` | Checkpoint butuh angka yang pasti; snapshot menyimpan nomor wave BERIKUTNYA, bukan yang baru saja selesai |
| Tanda wave selesai | `GameEvents.WAVE_CLEARED` tepat satu kali per wave, setelah bonus clear dihitung dan setelah nomor wave dinaikkan, payload `{ clearedWave, nextWave }` | Checkpoint ditulis dari tanda ini; kalau dobel atau terlalu awal, tersimpan skor/bonus yang salah dan run bisa tertimpa dua kali |
| Mulai di wave tertentu | `startAt(wave)` (atau jalur setara) yang langsung menyiapkan wave N tanpa memutar wave 1 sampai N-1 | Tombol "Lanjut" harus masuk di awal wave tersimpan, bukan mengulang permainan dari awal |

## Pertanyaan yang harus diputuskan pemilik wave

1. Musuh yang keluar layar dihitung selesai, atau harus benar-benar dibunuh?
2. Musuh yang belum sempat spawn saat wave dinyatakan selesai — apa yang terjadi?
3. Peluru yang masih tersisa di layar ikut dibersihkan atau dibiarkan?
4. Apakah boss dapat perlakuan khusus, misalnya tidak boleh dianggap selesai sebelum mati?
5. Kapan nomor wave naik: saat wave dinyatakan clear, atau saat wave berikutnya benar-benar mulai?
6. Kalau pemain mati di tengah wave 3, apakah checkpoint tetap di awal wave 3 yang sama?

## Prompt AI — copy/paste untuk agent yang mengerjakan sistem enemy/wave

```text
Kamu mengerjakan sistem enemy/wave di repo Combo-Cosmos-Phaser (Phaser 4 + Vite + TypeScript strict). Sisi save sudah selesai sampai logic Tahap 4 dan Tahap 6, tapi Tahap 3b (checkpoint + "Lanjut") menunggu tiga hal dari sistem wave. Kerjakan hanya bagian wave/enemy.

Konteks dan konvensi wajib:
- Satu class per file, nama file PascalCase, mengikuti struktur src/game/{config,scenes,entities,systems,services,types,utils}.
- Setiap class/interface utama, function, method, constructor, dan getter diberi JSDoc singkat dalam Bahasa Indonesia yang menjelaskan tujuan/perilaku, bukan mengulang nama.
- Kalau ada file baru/folder baru/perpindahan file, WAJIB update docs/struktur-file.md pada perubahan yang sama.
- Dilarang menjalankan git add/commit/push.
- Jangan jalankan `npm run lang:check` di UNC; pakai `node scripts\check-language-keys.mjs`.
- Pemain memakai `lives` (nyawa), bukan HP. Field `wave` di `RunSnapshot` artinya nomor wave BERIKUTNYA yang akan dimainkan.

Tugas:
1. Jadikan `WaveManager` sebagai sumber tunggal nomor wave. Sediakan getter `getCurrentWave()` yang mengembalikan nomor 1-based (wave 1 untuk awal game). Jangan ada nomor wave duplikat di scene atau sistem lain.
2. Tentukan dan implementasikan definisi "wave clear" yang deterministic, lalu emit `GameEvents.WAVE_CLEARED` tepat SATU kali per wave dengan payload `{ clearedWave, nextWave }`. Urutan wajib: hitung bonus clear dulu (kalau ada), lalu naikkan nomor wave, BARU emit event. Dua musuh yang selesai bersamaan tidak boleh memicu event dua kali. Putuskan juga apa yang terjadi pada musuh belum spawn dan peluru tersisa; tulis keputusan itu di JSDoc/komentar singkat.
3. Sediakan `startAt(wave)` / jalur start lain yang langsung menyiapkan wave N tanpa memutar wave 1 sampai N-1. Ini dipakai tombol "Lanjut".
4. Panggil `ScoreSystem.onWaveStart()` di awal tiap wave (atau sediakan hook yang dipanggil `Game`). Method ini sekarang ada tapi belum pernah dipanggil.

Batasan tegas:
- JANGAN menyentuh `src/game/services/run/*`.
- JANGAN menulis key `cosmos:run`.
- JANGAN memanggil `RunService` atau `SaveApi`.
- JANGAN menyimpan posisi musuh, posisi peluru, timer, atau efek ke snapshot.
- JANGAN mengubah kontrak `RunSnapshot`.

Pembagian kerja:
- Tim save yang akan menambah `Game.init(data)`, wiring checkpoint di `Game.ts` lewat `WAVE_CLEARED`, dan membaca score/lives/inventory dari gameplay.
- Kamu cukup menyediakan nomor wave + event wave clear + `startAt`. Jangan mengambil alih wiring save.

Verifikasi yang diminta:
- `node "node_modules\typescript\bin\tsc" --noEmit` exit 0.
- Bukti bahwa event tidak dobel saat dua musuh selesai bersamaan, misalnya lewat log/counter sementara atau tes kecil.
- Bukti bahwa `startAt(3)` benar-benar mulai di wave 3, bukan lewat wave 1 dan 2.
- Laporkan daftar file + baris yang diubah, dan sebutkan apa yang belum kamu tes.
```

## Status saat ini

- `GameEvents.WAVE_CLEARED` sudah didefinisikan di `src/game/config/GameEvents.ts`, tapi belum pernah di-emit.
- `ScoreSystem.onWaveStart()` sudah ada di `src/game/systems/ScoreSystem.ts`, tapi belum dipanggil dari mana pun.
- `Game` belum punya `init(data)`, dan tombol "Lanjut" di `MainMenu` masih membuang snapshot lalu start `Game` baru (sekitar baris 124, aksi Lanjut; ada komentar `shortcut` tahap 3b).

## Referensi

- `plans/save-system/4#-trigger-run.md` — Tahap 3b: trigger checkpoint, kalah, dan tombol Lanjut.
- `plans/save-system/3#-run-service.md` — Tahap 3a: kontrak `RunSnapshot` (`wave` = nomor wave berikutnya, `lives` = nyawa).
