# Testing Sistem Save — Combo-Cosmos

Dokumen ini berisi seluruh skenario uji untuk sistem save/persistence (Tahap 1, 2, 3a, 4, 5, 6). Kolom **Status** menunjukkan apakah skenario bisa dijalankan dengan kode sekarang (2026-12-05) atau masih menunggu Tahap 3b / art popup final.

**Hasil eksekusi manual dicatat di `issues/1#-daftar-revisi.md`.** Dokumen ini hanya berisi skenario dan cara memicunya.

## Petunjuk umum

| Topik | Cara |
|---|---|
| Buka storage | DevTools → Application → Local Storage → origin game. Key yang dipakai: `cosmos:profile`, `cosmos:run`, `cosmos:profile:corrupt`, `cosmos:probe`. |
| Reset bersih | Di console: `['cosmos:profile','cosmos:run','cosmos:profile:corrupt','combo-cosmos.language','combo-cosmos.settings.keybinds','combo-cosmos.settings.volume'].forEach(k => localStorage.removeItem(k)); location.reload()` |
| Pasang profil valid | `localStorage.setItem('cosmos:profile', JSON.stringify({version:1,name:'Budi',highScore:120,settings:{language:'en',keybinds:{},volumes:{master:100,music:100,sfx:100}}}))` lalu refresh. `keybinds:{}` sengaja diisi supaya validator mengisi default. |
| Pasang run valid | `localStorage.setItem('cosmos:run', JSON.stringify({version:1,wave:3,score:900,lives:2,inventory:[{id:'shield',stack:1},null,null]}))` lalu refresh. |
| Rusakkan data | `localStorage.setItem('cosmos:profile','{ Rusak')` lalu refresh. |
| Simulasi storage diblokir (Opera GX / Chromium) | Buka console DevTools (Ctrl+Shift+J). Cara paling pasti: penuhi kuota — `let i = 0; for (let size = 1_000_000; size >= 1; size = Math.floor(size / 2)) { while (true) { try { localStorage.setItem('q' + (i++), 'x'.repeat(size)); } catch { break; } } }` lalu verifikasi: `try { localStorage.setItem('cosmos:probe','x'); localStorage.removeItem('cosmos:probe'); console.log('BELUM PENUH'); } catch { console.log('PENUH ✓'); }`. Wajib melihat `PENUH ✓`; kalau masih `BELUM PENUH`, jalankan blok pengisi sekali lagi. Setelah itu refresh supaya probe boot gagal dan `storageProblem` menyala. Alternatif UI: klik ikon gembok di address bar → Cookies dan data situs → Blokir → refresh (WAJIB dikembalikan setelah tes). Firefox saja: `about:config` → `dom.storage.enabled = false`, restart. |
| Bersihkan kuota penuh | `Object.keys(localStorage).filter(k=>k.startsWith('q')).forEach(k=>localStorage.removeItem(k)); location.reload()` |
| Sumber kebenaran angka | `PROFILE_VERSION = 1`, `RUN_VERSION = 1`, `slotCount = 3`, batas stack `atk-speed 3 / shield 2 / laser 2 / nuke 1`, `lives` 1..5 dari config — jangan mengarang angka. |

## A. Boot, probe, dan pembuatan profil

| ID | Skenario | Cara memicu | Behavior yang diharapkan | Status |
|---|---|---|---|---|
| B01 | Belum ada profil sama sekali | Reset bersih lalu refresh | `cosmos:probe` ditulis dan dihapus saat probe; popup nama muncul di Boot; `Preloader` belum jalan; belum ada `cosmos:profile` sampai nama disubmit | Ya |
| B02 | Nama kosong ditekan Enter | Di popup nama, langsung Enter | Popup tetap, pesan "Name must be 1-16 characters" (atau terjemahan ID) muncul, game tidak lanjut | Ya |
| B03 | Nama hanya spasi | Ketik `"   "` lalu Enter | Sama seperti B02 — trim membuatnya kosong, ditolak | Ya |
| B04 | Nama lebih dari 16 karakter | Ketik 20 karakter | Input berhenti di karakter ke-16; Enter menerima nama 16 karakter (bukan 20) | Ya |
| B05 | Nama dengan spasi di tepi | Ketik `"  Budi  "` lalu Enter | Tersimpan sebagai `"Budi"` (trim) | Ya |
| B06 | Nama unicode / emoji | Ketik `Budi 🚀` lalu Enter; lalu uji nama yang hanya emoji; lalu `日本語` / `عربي` | Sebagian emoji (mis. surrogate pair) bisa tidak masuk ke input karena `Popup` hanya menerima key printable `length === 1`, tapi bukan jaminan semua; emoji ditolak validator. Contoh: `Budi 🚀` bisa tersisa `Budi` lalu diterima. Nama yang hanya berisi emoji (atau sisa input) gagal validasi (`save.popup.name.invalid`); unicode non-latin 日本語/عربي diterima; batas tetap ≤16 karakter | Ya |
| B07 | Nama valid pertama kali | Ketik `"Budi"` lalu Enter | `cosmos:profile` berisi `version:1`, `name:"Budi"`, `highScore:0`, settings default; lanjut ke Preloader → MainMenu | Ya |
| B08 | Refresh setelah profil ada | Refresh biasa | Popup nama tidak muncul lagi; nama, highscore, dan settings tetap | Ya |
| B09 | Profil JSON rusak | `cosmos:profile = '{ Rusak'`, refresh | Teks mentah disalin ke `cosmos:profile:corrupt`; `cosmos:run` dihapus; banner "data lama rusak" + popup nama muncul | Ya |
| B10 | Profil object tapi versi asing | Pasang profil dengan `version:999`, refresh | Diperlakukan seperti rusak: backup ditulis, run dihapus, banner + popup nama (catatan: ini masih asumsi plan, bukan keputusan eksplisit) | Ya |
| B11 | Nama di storage terlalu panjang | Pasang profil `name` 20 karakter, version 1, refresh | Nama diperbaiki menjadi `"Player"`, `console.warn`, profil ditulis ulang, TANPA banner "dipulihkan", popup nama tidak muncul | Ya |
| B12 | Beberapa field settings rusak | Pasang profil dengan `highScore:-5`, `volumes.master:999`, `language:'xx'` | Field rusak diganti default, field sah dipertahankan, `console.warn`, tanpa banner; profil ditulis ulang | Ya |
| B13 | Key bahasa lama | Buat `combo-cosmos.language`, buat profil baru, refresh | Key lama tidak dibaca, tidak ditulis, tidak dihapus — dibiarkan mati; bahasa dari `profile.settings.language` | Ya |

## B. Highscore

| ID | Skenario | Cara memicu | Behavior yang diharapkan | Status |
|---|---|---|---|---|
| H01 | Skor kalah menang | main → skor akhir < rekor, mati | `cosmos:profile.highScore` tidak berubah; layar GameOver menampilkan rekor lama | Ya |
| H02 | Skor memecahkan rekor | skor akhir > rekor, mati | Highscore ditulis ke `cosmos:profile` SEBELUM `cosmos:run` dihapus; GameOver menampilkan angka baru | Ya |
| H03 | Skor sama dengan rekor | skor akhir == rekor, mati | Tidak ada tulisan baru, `commitHighScore` mengembalikan false | Ya |
| H04 | Skor tidak valid | Kirim data GameOver dengan `score: NaN` atau negatif | `commitHighScore` menolak; tidak ada perubahan highscore | Ya |
| H05 | Rekor persisted | Dapat rekor, refresh, cek GameOver/Profil | Rekor tetap terbaca dari `cosmos:profile` | Ya |
| H06 | Urutan kalah dengan run ada | Pasang run valid, lalu bermain sampai mati | Setelah GameOver: `cosmos:profile` berisi skor terbaru dan `cosmos:run` sudah tidak ada | Ya |
| H07 | Kalah tanpa profil | Hapus `cosmos:profile` saat game jalan, lalu mati | `commitHighScore` gagal, tidak crash, GameOver tetap tampil dengan best 0 | Ya |

## C. Snapshot run dan validator

| ID | Skenario | Cara memicu | Behavior yang diharapkan | Status |
|---|---|---|---|---|
| R01 | Snapshot valid | Pasang run valid, refresh | Menu utama menampilkan popup Lanjut / Mulai baru | Ya |
| R02 | Run JSON rusak | `cosmos:run = '{ Rusak'`, refresh | Run dibuang, `console.warn`, popup Lanjut tidak muncul | Ya |
| R03 | Versi run asing | `version:999` di `cosmos:run`, refresh | Run dibuang total, tanpa migrasi | Ya |
| R04 | Wave invalid | `wave:0` atau `wave:1.5` | Run ditolak dan dibuang | Ya |
| R05 | Skor invalid | `score:-1` atau `score:1.5` | Run ditolak dan dibuang | Ya |
| R06 | Nyawa di luar 1..5 | `lives:0` atau `lives:6` | Run ditolak dan dibuang (ingat: nyawa, bukan HP) | Ya |
| R07 | Jumlah slot salah | Inventory 2 atau 4 elemen | Run ditolak dan dibuang; harus tepat 3 | Ya |
| R08 | ID AutoPickup di slot | `id:'lane'` atau `id:'life'` | Run ditolak — whitelist hanya `atk-speed`, `shield`, `laser`, `nuke` | Ya |
| R09 | Stack di luar batas | `stack:0`; `nuke:2`; `shield:3`; `laser:3`; `atk-speed:4` | Semua ditolak dan dibuang | Ya |
| R10 | Field asing di snapshot | Tambah `foo:'bar'` di run | Diabaikan, run tetap valid (field asing dibuang saat validasi) | Ya |
| R11 | Slot kosong dipertahankan | Inventory `[{id:'laser',stack:1},null,null]` | Diterima; posisi null tetap urut, tidak di-compact | Ya |
| R12 | Profil hilang/rusak tapi run valid | Hapus/rusakkan `cosmos:profile`, biarkan run valid, refresh | Boot membuang `cosmos:run` walaupun valid | Ya |
| R13 | Tidak ada run sama sekali | Hapus `cosmos:run`, refresh | Tidak ada popup Lanjut; Start langsung masuk Game | Ya |

## D. Alur menu Start / Lanjut / Mulai baru

| ID | Skenario | Cara memicu | Behavior yang diharapkan | Status |
|---|---|---|---|---|
| M01 | Start tanpa run | Tidak ada `cosmos:run`, klik Start Game | Langsung masuk `Game`; tidak ada popup; tidak ada run baru yang dibuat | Ya |
| M02 | Start dengan run valid | Ada run, klik Start Game | Popup Lanjut / Mulai baru muncul, Start tidak langsung masuk game | Ya |
| M03 | Pilih Lanjut | Klik "Continue/Lanjut" | `cosmos:run` dihapus SEBELUM gameplay; Game masuk wave 1 (shortcut sementara), refresh berikutnya tidak ada popup lagi | Ya (sebagian: restore wave belum) |
| M04 | Pilih Mulai baru | Klik "Start New/Mulai baru" | `cosmos:run` dihapus; Game mulai dari awal | Ya |
| M05 | Run rusak saat menu terbuka | Ubah `cosmos:run` jadi rusak setelah menu tampil, klik Start | Tidak ada popup Lanjut (validasi ulang), langsung masuk Game | Ya |
| M06 | Klik tombol di luar popup | Klik area gelap / background saat popup tampil | Tidak ada aksi; popup hanya merespons tombol yang tersedia | Ya |

## E. Storage bermasalah

| ID | Skenario | Cara memicu | Behavior yang diharapkan | Status |
|---|---|---|---|---|
| S01 | localStorage diblokir sejak boot | Simulasi storage diblokir (lihat Petunjuk umum), refresh | Probe gagal → flag `storageProblem` menyala; game tetap bisa dilanjut (profil ada di memori); baris warning storage tampil di MainMenu | Ya |
| S02 | Probe gagal + belum ada profil | Simulasi storage diblokir (lihat Petunjuk umum) + reset profil | Popup nama tetap muncul; submit nama tetap membuat profil di memori dan masuk game walau write gagal | Ya |
| S03 | Warning hanya sekali | Storage bermasalah, MainMenu → Game → GameOver → MainMenu berkali-kali | Baris warning hanya muncul sekali per sesi | Ya |
| S04 | Storage mati saat write highscore | Penuhi kuota, dapat rekor baru | `commitHighScore` gagal write, flag tetap menyala; GameOver tidak crash. Catatan: `commitHighScore` mengembalikan `true` saat rekor tercapai walau write gagal — yang diperiksa adalah `storageProblem` dan isi `cosmos:profile` (highScore di storage tetap nilai lama) | Ya |
| S05 | Saran backup muncul | Storage bermasalah + rekor baru saat kalah | GameOver menampilkan satu baris saran + tombol Backup (bukan popup pemblokir) | Ya |
| S06 | Saran backup tidak muncul | Storage normal, atau skor bukan rekor | Tidak ada baris saran | Ya |
| S07 | Saran backup sekali per sesi | Dapat rekor baru dua kali dalam sesi yang sama dengan storage bermasalah | Saran hanya tampil sekali | Ya |
| S08 | Klik tombol Backup di GameOver | Saat saran tampil, klik tombolnya | File terunduh dan pemain TIDAK kembali ke MainMenu (event tidak ikut memicu klik layar) | Ya |
| S09 | Flag sticky | Storage gagal sekali lalu kuota dibebaskan dalam sesi yang sama | `storageProblem` tetap true sampai refresh | Ya |

### Langkah replikasi manual (berurut)

Prasyarat: profil sudah ada, DevTools terbuka. Skrip pengisi kuota dan skrip reset rekor ada di **Petunjuk umum**. Tombol debug berasal dari `DebugConfig` (`src/game/debug/DebugConfig.ts`): `F1` master, `\` mode skor, `[` mode stress, `R` = KILL COMMON (skor kecil), `Y` = KILL BOSS (500), `J` = NUKE x60, `F` = KILL PLAYER (slot 5 mode stress). `DebugConfig.enabled = false`, jadi **F1 wajib ditekan dulu**.

**S01 — storage diblokir sejak boot**

1. Pastikan `cosmos:profile` ada; refresh sekali bila perlu.
2. Jalankan blok pengisi kuota → harus mencetak `PENUH ✓`.
3. Refresh halaman.
4. Ekspektasi: profil tetap terbaca (popup nama tidak muncul), `MainMenu` menampilkan baris warning storage.
5. Verifikasi manual: `try{localStorage.setItem('t','1');localStorage.removeItem('t');console.log('masih bisa')}catch{console.log('storage mati')}` → `storage mati`.

**S03 — warning hanya sekali per sesi**

1. Lanjut dari kondisi S01.
2. Klik Start (tanpa run) → masuk `Game`.
3. `F1` → `[` → `F` (mati) → `GameOver`.
4. Klik layar → kembali ke `MainMenu`.
5. Ekspektasi: baris warning **tidak** muncul lagi.

**S05 — saran backup + tombol di GameOver**

1. Bersihkan kuota (`q*`) lalu refresh supaya penulisan bisa jalan.
2. Reset rekor: `const p = JSON.parse(localStorage.getItem('cosmos:profile')); p.highScore = 0; localStorage.setItem('cosmos:profile', JSON.stringify(p)); location.reload();`
3. Masuk game, lalu `F1` → `\` → `J` (skor besar, sekali tekan cukup; `R` untuk skor kecil) → `\`.
4. Jalankan blok pengisi kuota sampai `PENUH ✓`. Window kehilangan fokus → game auto-pause; klik canvas untuk lanjut.
5. `[` → `F` (mati).
6. Ekspektasi: `GameOver` menampilkan satu baris saran backup + tombol Backup Profil (bukan popup pemblokir), dan tidak crash.

**S07 — saran backup hanya sekali per sesi**

1. Lanjut dari kondisi S05 (saran sudah tampil sekali; jangan refresh, jangan bersihkan kuota).
2. Klik layar → `MainMenu` → Start → main lagi.
3. Naikkan skor melewati rekor di memori: `F1` → `\` → `J` (sekali tekan sudah besar; `R` untuk skor kecil) → `\`.
4. `[` → `F` (mati).
5. Ekspektasi: `GameOver` kedua **tanpa** baris saran dan tanpa tombol Backup.

**S08 — klik tombol Backup di GameOver**

1. Mulai sesi baru: bersihkan kuota, reset rekor seperti S05 langkah 2, refresh.
2. Masuk game → `F1` → `\` → `J` (skor besar, sekali tekan cukup; `R` untuk skor kecil) → `\`.
3. Isi kuota sampai `PENUH ✓`, klik canvas untuk resume.
4. `[` → `F` (mati) → saran tampil.
5. Klik tombol Backup Profil.
6. Ekspektasi: file `cosmos-profile-backup.json` terunduh, layar **tidak** kembali ke `MainMenu` (klik tombol tidak memicu klik layar).

**S04 — write highscore gagal**

1. Lanjut dari kondisi S08 (kuota masih penuh).
2. Ekspektasi internal: `commitHighScore` mengembalikan `true` karena rekor tercapai, walau write gagal.
3. Verifikasi yang bisa diamati: `storageProblem` menyala (warning/saran muncul) dan `JSON.parse(localStorage.getItem('cosmos:profile')).highScore` masih nilai lama, sedangkan angka "Terbaik" di layar memakai nilai memori yang baru.
4. GameOver tidak crash.

**X13 — import gagal write, run tidak terhapus**

1. Bersihkan kuota (`q*`) lalu refresh.
2. Pasang run valid: `localStorage.setItem('cosmos:run', JSON.stringify({version:1,wave:3,score:900,lives:2,inventory:[{id:'shield',stack:1},null,null]}))` lalu refresh.
3. Isi kuota sampai `PENUH ✓`.
4. `MainMenu` → Backup Profil → Import → pilih file backup valid.
5. Klik Import pada popup konfirmasi.
6. Ekspektasi: pesan `save.import.failed` muncul, `cosmos:profile` tetap profil lama, dan `localStorage.getItem('cosmos:run')` **masih ada**.
7. Bersihkan kuota → refresh → profil lama tetap aktif.

## F. Export / Import backup profil

| ID | Skenario | Cara memicu | Behavior yang diharapkan | Status |
|---|---|---|---|---|
| X01 | Export normal | MainMenu → Backup → Export | File `cosmos-profile-backup.json` terunduh; isi: `marker:"cosmos backup"`, `version:1`, `name`, `highScore`, `settings`; TIDAK ada `run` | Ya |
| X02 | Export saat storage diblokir | Storage mati, MainMenu → Backup → Export | Export tetap berhasil karena sumbernya profil di memori | Ya |
| X03 | Export lalu import identik | Export, hapus profil, import file itu lagi | Nama, highscore, dan settings kembali identik | Ya |
| X04 | Import valid menimpa profil | Siapkan file backup dengan nama/highScore berbeda, import | Konfirmasi menampilkan data file vs profil aktif; setelah konfirmasi profil penuh ditimpa dan MainMenu restart dengan data baru | Ya |
| X05 | Import menghapus run | Pasang run valid lalu import file valid | Setelah import sukses `cosmos:run` hilang | Ya |
| X06 | Import file acak | Pilih file teks biasa / JSON rusak | Satu pesan "File backup tidak valid"; profil lama utuh | Ya |
| X07 | Import marker salah | File JSON tanpa `marker:"cosmos backup"` | Pesan sama; profil lama utuh | Ya |
| X08 | Import versi salah | File dengan `version:999` | Pesan sama; profil lama utuh | Ya |
| X09 | Import nama tidak valid | File dengan nama 20 karakter atau kosong | Pesan sama — validator melakukan repair, jadi ditolak total | Ya |
| X10 | Import highScore tidak valid | File dengan `highScore:-1` atau `NaN`/string | Pesan sama; profil lama utuh | Ya |
| X11 | Import settings rusak | File dengan `volumes.master:999` atau keybind tidak dikenal | Pesan sama; profil lama utuh | Ya |
| X12 | Import field asing | File valid + field tambahan `foo:1` | Diterima; field asing dibuang, profil tersimpan bersih | Ya |
| X13 | Import gagal write | Penuhi kuota lalu import file valid | Pesan gagal, profil di storage tetap lama, `cosmos:run` TIDAK dihapus | Ya |
| X14 | Batal konfirmasi import | Saat popup konfirmasi, klik Batal | Tidak ada perubahan profil maupun run | Ya |
| X15 | Import file bukan objek | File berisi `[]` atau `"teks"` | Pesan sama; profil lama utuh | Ya |

## G. Settings, bahasa, dan integrasi profil

| ID | Skenario | Cara memicu | Behavior yang diharapkan | Status |
|---|---|---|---|---|
| L01 | Rebind keybind | Settings → klik tombol keybind → tekan tombol lain | Binding baru tersimpan di `cosmos:profile.settings.keybinds` dan tetap setelah refresh | Ya |
| L02 | Reset settings | Settings → Reset | Seluruh settings kembali default; nama dan highscore tidak berubah | Ya |
| L03 | Ganti bahasa | Settings → IND | Semua `TranslatedText` berubah ke ID; `settings.language:'id'` tersimpan; refresh tetap ID | Ya |
| L04 | Setting sebelum profil ada | Hapus profil, ubah setting, lalu buat profil | Pending settings ikut terbawa ke profil baru | Ya |
| L05 | Key bahasa lama | Cek localStorage setelah ganti bahasa | `combo-cosmos.language` tidak pernah dibuat/ditulis | Ya |
| L06 | Volume master | Geser slider Master lalu lepas | `settings.volumes.master` tertulis sekali saat dilepas dan langsung berlaku pada `sound.volume` | Ya |

## H. Masih menunggu Tahap 3b (JANGAN diharapkan lolos sekarang)

| ID | Skenario | Cara memicu | Behavior yang diharapkan (final) | Status |
|---|---|---|---|---|
| P01 | Checkpoint saat wave clear | Selesaikan satu wave | Snapshot ditulis SETELAH bonus clear dihitung dan nomor wave naik; isi: wave berikutnya, score, lives, inventory 3 slot | Belum (3b) |
| P02 | Guard anti-double | Beberapa event wave clear untuk wave yang sama | Checkpoint hanya ditulis sekali per wave | Belum (3b) |
| P03 | Tidak ada save tengah wave | Pause, visibilitychange, keluar di tengah wave | Tidak ada penulisan `cosmos:run` | Belum (3b) |
| P04 | Lanjut restore penuh | Simpan checkpoint, refresh, pilih Lanjut | Mulai dari AWAL wave tersimpan dengan score/lives/inventory yang benar; combo dan efek bertimer mulai awal | Belum (3b) |
| P05 | Run sekali pakai | Lanjut lalu refresh sebelum clear wave berikutnya | Tidak ada run lagi; Start langsung masuk run baru | Belum (3b) |
| P06 | Kalah urutan penuh | Kalah setelah checkpoint ada | Highscore ditulis dulu, baru run dihapus — dua write terpisah | Sebagian (urutan GameOver sudah, checkpoint belum) |

## I. Definisi selesai

| Aspek | Kriteria |
|---|---|
| Logic Tahap 4 & 6 | Semua baris berstatus "Ya" lolos; tidak ada error di console selain `console.warn` yang memang disengaja |
| Tahap 3b | Semua baris P01–P06 lolos setelah `WaveManager` dan `Game.init(data)` tersedia |
| UI final | Skenario B–X dan K dijalankan ulang memakai art popup final, bukan komponen `Popup` yang sekarang. Komponen resmi `Popup` sudah dipakai semua scene; skenario dijalankan ulang setelah art final selesai. |
| Build | `node "node_modules\typescript\bin\tsc" --noEmit` exit 0 dan `node scripts\check-language-keys.mjs` OK |

## J. Konfirmasi keluar dari Pause

ID memakai prefix `K` (belum terpakai di seksi lain).

| ID | Skenario | Cara memicu | Behavior yang diharapkan | Status |
|---|---|---|---|---|
| K01 | Popup konfirmasi muncul | Di Pause, klik "Kembali ke Menu Utama" | Popup `pause.confirm.title` muncul; menu pause (judul + hint + 2 tombol) tersembunyi | Ya |
| K02 | Batal | Di popup, klik Batal (`pause.confirm.cancel`) | Popup hilang; menu pause muncul lagi; game tetap paused | Ya |
| K03 | ESC = Batal | Tekan ESC saat popup terbuka | Sama seperti Batal: popup hilang, game tidak resume | Ya |
| K04 | Keluar | Klik `pause.confirm.exit` (danger) | Langsung pindah ke `MainMenu` tanpa kedip menu pause; `Game`/`Hud`/`Pause` berhenti | Ya |
| K05 | Klik scrim | Klik area gelap di luar panel popup | Tidak terjadi apa-apa: tidak resume, tidak memicu tombol di belakang | Ya |
| K06 | Settings menutup celah klik | Buka Settings dari Pause, lalu klik tepat di koordinat "Kembali ke Menu Utama" | Popup konfirmasi TIDAK terbuka (Settings masih di atas) | Ya |
| K07 | Buka-tutup berulang | Buka-tutup popup konfirmasi 3x berturut | Tetap konsisten; tidak ada listener menumpuk | Ya |
| K08 | Ganti bahasa saat popup terbuka | EN↔ID saat popup konfirmasi tampil | Judul/body/tombol ikut berubah | Ya |
| K09 | Exit tidak commit skor | Klik Keluar setelah skor tinggi, cek `cosmos:profile` | Highscore tidak berubah; skor tinggi hanya tersimpan bila game berakhir lewat `GameOver` | Ya (keputusan produk) |
