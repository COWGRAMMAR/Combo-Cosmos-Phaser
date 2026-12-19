# Kontrak Sistem Pengaturan

Dokumen ini aturan main untuk keybind, volume, dan bahasa di scene Settings.
Kalau kamu menambah action, tombol, atau pengaturan baru, baca ini dulu.

- **Status:** aktif; `SettingsManager` adapter tanpa state; persistensi lewat `profileService` (`cosmos:profile.settings`); key lama mati (tanpa kompatibilitas mundur).

## 1. Di mana datanya

| Hal | Lokasi |
| --- | --- |
| Binding default dan daftar tombol sah | `src/game/config/InputBindings.ts` |
| Kunci storage dan nilai default volume | `src/game/config/SettingsConfig.ts` |
| Nama event | `src/game/config/GameEvents.ts` |
| Storage profil & pengubah settings | `src/game/services/profile/ProfileService.ts` |
| Adapter tanpa state untuk UI | `src/game/systems/SettingsManager.ts` |
| Penerapan volume ke Phaser | `src/game/systems/SoundManager.ts` |
| Normalisasi tombol keyboard | `src/game/utils/normalizeKeyName.ts` |
| Scene pengaturan | `src/game/scenes/Settings.ts` |
| Teks yang dilihat pemain | `src/game/config/language/en.json` dan `id.json` |

`config/` hanya berisi data murni. Fungsi `normalizeKeyName` ada di `utils/`, bukan di `config/`, supaya aturan nomor 8 di `docs/struktur-file.md` tetap terpenuhi.

## 2. Tempat tersimpan

| Hal | Lokasi |
| --- | --- |
| Satu-satunya penyimpan settings | `cosmos:profile`, field `settings` (`language`, `keybinds`, `volumes`) |
| Pembaca/pengubah settings | `ProfileService.updateSettings` / `resetSettings` |
| Adapter untuk pemanggil lama | `SettingsManager`, tanpa state, tanpa `localStorage` |

`SettingsManager` tidak menyimpan apa pun: `getBindings`/`getVolume` membaca `profileService.getSettings()`, sedangkan `setBinding`/`setVolume`/`resetAll` menulis lewat `updateSettings`/`resetSettings` lalu meng-emit event. Akses storage hanya lewat `StorageLayer` di dalam `ProfileService`.

Sebelum profil dibuat, perubahan ditampung di `pendingSettings` dalam `ProfileService` dan dipakai `createProfile(name)`. `LanguageManager` tidak mengakses storage; bahasa diinit dari `profile.settings.language` (pra-profile `'en'`) dan tiap `setLanguage` menitip `updateSettings({ language })`.

Key lama `combo-cosmos.settings.keybinds`, `combo-cosmos.settings.volume`, dan `combo-cosmos.language` tidak dibaca, tidak ditulis, dan tidak dihapus. Key itu dibiarkan mati. Tidak ada kompatibilitas mundur.

## 3. Alur perubahan live

```
Settings.ts
   |
   v
SettingsManager.setBinding / setVolume
   |
   +-- tulis lewat profileService.updateSettings (cosmos:profile.settings)
   |
   +-- emit di game.events
          |
          +-- InputManager di Game dan Settings menjalankan rebind
          |
          +-- listener bahasa memperbarui tombol EN/IND
```

`Boot.ts` memasang `SettingsManager` ke `game.events` sebelum scene lain jalan. `SoundManager` juga dipasang di Boot: dia membaca volume awal dari `SettingsManager` lalu berlangganan `VOLUME_CHANGED` untuk menerapkannya ke `this.sound.volume`. Slider di `Settings.ts` memanggil `SoundManager.apply()` saat drag supaya Master berubah langsung; penyimpanan tetap lewat `SettingsManager.setVolume()`. `InputManager` berlangganan `KEYBINDS_CHANGED` di konstruktor dan melepasnya di `destroy()`. Karena event memakai `game.events`, scene yang sedang di-pause tetap menerima perubahan.

`LANGUAGE_CHANGED` sudah dipakai `TranslatedText`. Scene Settings juga berlangganan event ini untuk mewarnai tombol bahasa.

## 4. Aturan tombol

Tombol yang sah: huruf A sampai Z, angka `0` sampai `9` **dan nama KeyCodes `ZERO` sampai `NINE`** (hasil pemetaan digit), F1 sampai F12, panah, `SPACE`, `ENTER`, `TAB`, `SHIFT`, `CTRL`, dan `ALT`. Gerak default memakai **WASD** (`W` naik, `S` turun, `A` kiri, `D` kanan); panah bukan alias lagi, tetapi tetap nama sah bila dipilih lewat rebind.

`normalizeKeyName` menerjemahkan nilai `KeyboardEvent.key`:

| Nilai event | Nama Phaser |
| --- | --- |
| `ArrowUp` | `UP` |
| `ArrowDown` | `DOWN` |
| `ArrowLeft` | `LEFT` |
| `ArrowRight` | `RIGHT` |
| spasi | `SPACE` |
| `Control` | `CTRL` |
| `0` sampai `9` | `ZERO` sampai `NINE` |

Digit harus dipetakan ke nama `KeyCodes` Phaser. `addKey('1')` menghasilkan Key dengan keyCode undefined, jadi tombol itu tidak pernah merespons. Karena itu `normalizeKeyName('1')` menghasilkan `ONE`, dan `ZERO`..`NINE` kini ikut terdaftar di `VALID_KEY_NAMES`. Keduanya diterima saat rebind maupun saat memuat binding.

`ESC` dan tombol mouse ditolak. `ESC` dipakai untuk membatalkan rebind dan membuka menu pause. Tombol mouse dipakai untuk klik antarmuka.

**Satu tombol waiting saja.** Klik tombol lain saat ada yang menunggu membatalkan yang lama dan mengembalikan labelnya; klik tombol yang sama juga membatalkan. `ESC` membatalkan. Tombol yang tidak dikenal (`normalizeKeyName` mengembalikan `null`) membatalkan dan tidak mengubah binding, supaya tombol tidak pernah stuck di `Waiting for Input...`.

Action yang bisa di-rebind ada di `REBINDABLE_ACTIONS` (total 10): MoveUp, MoveDown, MoveLeft, MoveRight, Fire, Dash, Slot1, Slot2, Slot3, Discard. `Pause` dan `DiscardModifier` tidak masuk daftar rebind manual, tetapi **boleh ikut ditukar** saat bentrok.

**Satu tombol = satu action.** `ProfileValidator` memangkas kunci lebih dari satu menjadi tombol sah pertama (profil lama dengan dua kunci gerak otomatis jadi satu, tanpa migrasi khusus). Aturan unik ditegakkan di validator, bukan di UI: bila rebind mengambil tombol action lain, kunci lama action yang di-rebind dipindahkan ke action tersebut (swap). Berlaku juga untuk `E` (`DiscardModifier`): rebind Fire ke `E` membuat modifier buang pindah ke `SPACE`. Kalau dua action sama-sama berubah, action yang lebih dulu dalam urutan `InputAction` menang dan yang lain kembali ke kunci default.

## 5. Validasi saat memuat

Data profil bisa ditulis manual atau rusak. Aturan berikut dipakai `ProfileValidator`, baik saat `load()` maupun oleh `updateSettings` (satu aturan yang sama):

| Kasus | Hasil |
| --- | --- |
| JSON bukan objek, atau gagal di-parse | profil dipulihkan, settings pakai default |
| Nama action tidak dikenal | dibuang |
| Nilai action bukan array | action itu pakai nilai dari basis |
| Nama tombol tidak sah | dibuang |
| Semua tombol pada satu action dibuang | action itu pakai nilai dari basis |
| Volume bukan bilangan bulat 0 sampai 100 | tipe itu pakai nilai dari basis |
| Kunci tambahan | diabaikan |

Contoh: menyimpan keybind `fire: ["ESC"]` di `cosmos:profile` lalu me-refresh membuat Fire kembali ke `SPACE`. Ini mencegah binding `ESC` merusak menu pause.

## 6. Reset

Tombol Reset memanggil `resetAll()`, lalu `LanguageManager.setLanguage(defaultLanguage)`, lalu `scene.restart({ caller })`. Reset bahasa ikut tersimpan lewat `updateSettings` (memori + emit `LANGUAGE_CHANGED`), tanpa akses storage langsung.

`resetAll()` memanggil `profileService.resetSettings()` yang mengembalikan sepuluh binding dan volume ke default tanpa menyentuh nama/highscore, lalu memancarkan event untuk tiap perubahan. `SoundManager` berlangganan `VOLUME_CHANGED` dan menerapkan Master ke `this.sound.volume`, jadi Reset langsung mengembalikan volume tanpa refresh. Restart scene membuat keybind, slider, dan indikator bahasa dibaca ulang dari store. Tombol Back tetap kembali ke scene pemanggil lewat data `caller`.

## 7. Indikator bahasa aktif

Tombol EN dan IND berada di kolom kanan. Tombol aktif memakai warna `#22c55e`, tombol lain `#94a3b8`. Status awal dibaca dari `LanguageManager.getLanguage()`. Listener `LANGUAGE_CHANGED` dilepas di `shutdown`, mengikuti aturan di `docs/language.md`.

## 8. Batasan

Master volume berlaku secara global lewat `this.sound.volume`. Music dan SFX volume juga sudah diterapkan oleh `SoundManager`: Music mengatur BGM (`main-menu-theme`, `in-game-theme`) beserta rasio ducking pause/nuke, sedangkan SFX mengatur seluruh efek suara gameplay/UI termasuk loop `deploy-laser` secara real-time.

Resolusi deferred / rencana jangka panjang: menu tidak menyediakan pengaturan resolusi; scale saat ini memakai `Scale.RESIZE`.

## 9. Menambah action atau bahasa

### Menambah action yang bisa di-rebind

1. Tambah nilai di `InputAction` jika belum ada.
2. Tambah binding default di `DEFAULT_INPUT_BINDINGS`.
3. Tambah action ke `REBINDABLE_ACTIONS`.
4. Tambah key `settings.keybind.<action>` di `en.json` dan `id.json`.
5. Jalankan `npm run lang:check`.
6. Tambah baris di `docs/struktur-file.md` kalau ada file baru.

### Menambah tombol yang sah

Tambah nama tombol ke `VALID_KEY_NAMES`. Kalau nilai `KeyboardEvent.key` berbeda dari nama Phaser, tambah pasangannya ke `SPECIAL_KEY_MAP`.

### Menambah bahasa

Ikuti bagian 7 di `docs/language.md`. Tombol di Settings perlu ditambah secara manual dan memakai pola `refreshLanguageButtons`.

## 10. Verifikasi manual

1. Buka Settings dari Pause, ubah Fire ke `F`, kembali ke game, tekan `F`.
2. Refresh halaman, buka Settings lagi, pastikan Fire masih `F`.
3. Geser Master ke 40 persen, refresh, pastikan slider dan volume masih 40.
4. Klik IND, pastikan IND hijau dan EN abu. Refresh: sebelum profil dibuat, bahasa kembali ke Inggris (`'en'`) karena settings tertunda tidak dipersistenkan; setelah profil dibuat, pilihan bahasa tersimpan di profil.
5. Klik Reset, pastikan Fire kembali ke `SPACE`, volume kembali ke 100, dan bahasa kembali ke Inggris.
6. Tulis keybind `fire: ["ESC"]` ke field `settings.keybinds` di `cosmos:profile` lewat console, refresh, pastikan Fire kembali ke `SPACE` dan pause masih berfungsi.
7. Saat game berjalan, tekan ESC untuk pause, klik Settings, lalu klik Kembali. Pastikan menu Pause muncul lagi dan game belum berjalan. Klik sekali lagi untuk resume.
8. Rebind Slot1 ke angka `1`, jalankan game, tekan `1`, pastikan slot terpakai.
9. Klik Fire sampai waiting, lalu klik Dash: Fire kembali ke `SPACE`, Dash menampilkan `Waiting for Input...`; tidak ada dua tombol hijau bersamaan.
10. Saat Dash waiting, tekan `Backspace`: Dash kembali ke `SHIFT`, tidak ada tombol yang masih waiting, dan tombol tetap bisa diklik lagi.
11. Klik tombol yang sama dua kali: setelah klik kedua tombol kembali ke label siap, bukan `Waiting...`, dan binding tidak berubah.
12. Klik Slot1, tekan digit `1`: label berubah menjadi `ONE` (bukan kembali ke label lama); jalankan game, tekan `1`, pastikan slot terpakai.
13. Gerak default: tekan `W`/`S`/`A`/`D` di game, pemain naik/turun/kiri/kanan; panah tidak menggerakkan pemain lagi.
14. Rebind Fire ke `E`: Fire menampilkan `E`, `DiscardModifier` otomatis memakai `SPACE`; tahan `SPACE` lalu tekan `1`, isi slot ke-1 terbuang.
15. Profil lama yang menyimpan dua kunci gerak (misalnya `["UP","W"]`) dibaca saat load menjadi `["UP"]` saja. Tombol pertama yang tersimpan dipakai, tanpa migrasi khusus; perbaikan dicatat di console.
16. Rebind Fire ke `SHIFT` lalu perhatikan tombol Dash: labelnya langsung berubah menjadi `SPACE` tanpa keluar/masuk menu atau restart scene.

## 11. Perintah validasi

| Perintah | Fungsi |
| --- | --- |
| `npx tsc --noEmit` | cek tipe TypeScript |
| `npm run build` | build produksi |
| `npm run lang:check` | samakan key antar file bahasa |
