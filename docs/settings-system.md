# Kontrak Sistem Pengaturan

Dokumen ini aturan main untuk keybind, volume, dan bahasa di scene Settings.
Kalau kamu menambah action, tombol, atau pengaturan baru, baca ini dulu.

## 1. Di mana datanya

| Hal | Lokasi |
| --- | --- |
| Binding default dan daftar tombol sah | `src/game/config/InputBindings.ts` |
| Kunci storage dan nilai default volume | `src/game/config/SettingsConfig.ts` |
| Nama event | `src/game/config/GameEvents.ts` |
| Pembaca dan penulis storage | `src/game/systems/SettingsManager.ts` |
| Penerapan volume ke Phaser | `src/game/systems/SoundManager.ts` |
| Normalisasi tombol keyboard | `src/game/utils/normalizeKeyName.ts` |
| Scene pengaturan | `src/game/scenes/Settings.ts` |
| Teks yang dilihat pemain | `src/game/config/language/en.json` dan `id.json` |

`config/` hanya berisi data murni. Fungsi `normalizeKeyName` ada di `utils/`, bukan di `config/`, supaya aturan nomor 8 di `docs/struktur-file.md` tetap terpenuhi.

## 2. Kunci localStorage

| Kunci | Isi |
| --- | --- |
| `combo-cosmos.settings.keybinds` | objek `action` ke array nama tombol, untuk sembilan action yang bisa di-rebind |
| `combo-cosmos.settings.volume` | objek `master`, `music`, `sfx` dengan nilai bulat 0 sampai 100 |
| `combo-cosmos.language` | kode bahasa `en` atau `id`, dikelola `LanguageManager` |

`SettingsManager` membaca kedua kunci pengaturan sekali saat singleton dibuat. Perubahan berikutnya ditulis segera. Akses storage dibungkus `try/catch`, jadi mode privat atau data rusak tidak menghentikan game.

## 3. Alur perubahan live

```
Settings.ts
   |
   v
SettingsManager.setBinding / setVolume
   |
   +-- tulis localStorage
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

Tombol yang sah: huruf A sampai Z, angka 0 sampai 9, F1 sampai F12, panah, `SPACE`, `ENTER`, `TAB`, `SHIFT`, `CTRL`, dan `ALT`.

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

Digit harus dipetakan ke nama `KeyCodes` Phaser. `addKey('1')` menghasilkan Key dengan keyCode undefined, jadi tombol itu tidak pernah merespons.

`ESC` dan tombol mouse ditolak. `ESC` dipakai untuk membatalkan rebind dan membuka menu pause. Tombol mouse dipakai untuk klik antarmuka.

Action yang bisa di-rebind ada di `REBINDABLE_ACTIONS`: MoveUp, MoveDown, MoveLeft, MoveRight, Fire, Dash, Slot1, Slot2, Slot3. `Pause` dan `DiscardModifier` tidak termasuk.

## 5. Validasi saat memuat

Data localStorage bisa ditulis manual atau rusak. Aturan berikut dipakai `SettingsManager`:

| Kasus | Hasil |
| --- | --- |
| JSON bukan objek, atau gagal di-parse | seluruh nilai pakai default |
| Nama action tidak dikenal | dibuang |
| Nilai action bukan array | action itu pakai default |
| Nama tombol tidak sah | dibuang |
| Semua tombol pada satu action dibuang | action itu pakai default |
| Volume bukan bilangan bulat 0 sampai 100 | tipe itu pakai 100 |
| Kunci tambahan | diabaikan |

Contoh: menyimpan `{"fire":["ESC"]}` lalu me-refresh membuat Fire kembali ke `SPACE`. Ini mencegah binding `ESC` merusak menu pause.

## 6. Reset

Tombol Reset memanggil `resetAll()`, lalu `LanguageManager.setLanguage(defaultLanguage)`, lalu `scene.restart({ caller })`.

`resetAll()` mengembalikan sembilan binding ke default, volume ke 100, menghapus dua kunci storage, dan memancarkan event untuk tiap perubahan. `SoundManager` berlangganan `VOLUME_CHANGED` dan menerapkan Master ke `this.sound.volume`, jadi Reset langsung mengembalikan volume tanpa refresh. Restart scene membuat keybind, slider, dan indikator bahasa dibaca ulang dari store. Tombol Back tetap kembali ke scene pemanggil lewat data `caller`.

## 7. Indikator bahasa aktif

Tombol EN dan IND berada di kolom kanan. Tombol aktif memakai warna `#22c55e`, tombol lain `#94a3b8`. Status awal dibaca dari `LanguageManager.getLanguage()`. Listener `LANGUAGE_CHANGED` dilepas di `shutdown`, mengikuti aturan di `docs/language.md`.

## 8. Batasan

Master volume berlaku karena `this.sound.volume` adalah volume global Phaser. Music dan SFX belum bisa diterapkan karena game belum memutar suara music atau SFX terpisah. Nilainya tetap tersimpan dan tampil di slider.

## 9. Menambah action atau bahasa

### Menambah action yang bisa di-rebind

1. Tambah nilai di `InputAction` jika belum ada.
2. Tambah binding default di `DEFAULT_INPUT_BINDINGS`.
3. Tambah action ke `REBINDABLE_ACTIONS`.
4. Tambah key `settings.keybind.<action>` di `en.json` dan `id.json`.
5. Jalankan `bun run lang:check`.
6. Tambah baris di `docs/struktur-file.md` kalau ada file baru.

### Menambah tombol yang sah

Tambah nama tombol ke `VALID_KEY_NAMES`. Kalau nilai `KeyboardEvent.key` berbeda dari nama Phaser, tambah pasangannya ke `SPECIAL_KEY_MAP`.

### Menambah bahasa

Ikuti bagian 7 di `docs/language.md`. Tombol di Settings perlu ditambah secara manual dan memakai pola `refreshLanguageButtons`.

## 10. Verifikasi manual

1. Buka Settings dari Pause, ubah Fire ke `F`, kembali ke game, tekan `F`.
2. Refresh halaman, buka Settings lagi, pastikan Fire masih `F`.
3. Geser Master ke 40 persen, refresh, pastikan slider dan volume masih 40.
4. Klik IND, pastikan IND hijau dan EN abu. Refresh, pastikan tetap.
5. Klik Reset, pastikan Fire kembali ke `SPACE`, volume kembali ke 100, dan bahasa kembali ke Inggris.
6. Tulis `{"fire":["ESC"]}` ke `combo-cosmos.settings.keybinds` lewat console, refresh, pastikan Fire kembali ke `SPACE` dan pause masih berfungsi.
7. Saat game berjalan, tekan ESC untuk pause, klik Settings, lalu klik Kembali. Pastikan menu Pause muncul lagi dan game belum berjalan. Klik sekali lagi untuk resume.
8. Rebind Slot1 ke angka `1`, jalankan game, tekan `1`, pastikan slot terpakai.

## 11. Perintah validasi

| Perintah | Fungsi |
| --- | --- |
| `bun x tsc --noEmit` | cek tipe TypeScript |
| `bun run build` | build produksi |
| `bun run lang:check` | samakan key antar file bahasa |
