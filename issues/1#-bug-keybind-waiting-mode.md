# Bug — mode "Waiting for Input" keybind bisa aktif di lebih dari satu tombol

**Status:** Perbaikan dikerjakan di `src/game/scenes/Settings.ts` dan `src/game/config/InputBindings.ts` (2026-11-28)
**Lokasi:** `src/game/scenes/Settings.ts`, method `startListening()` (~185–230), `stopListening()` (~233–249), `finishRebind()` (~252–265); `src/game/config/InputBindings.ts`, `VALID_KEY_NAMES` (~24–36)

## Gejala

Langkah repro:

1. Buka scene Settings dari Pause atau MainMenu.
2. Klik tombol keybind Fire → label berubah menjadi `Waiting for Input...` (warna hijau).
3. Tanpa menekan tombol keyboard, klik tombol keybind Dash.
4. Fire **tetap** menampilkan `Waiting for Input...`, Dash juga menampilkan `Waiting for Input...`.
5. Tekan tombol apa pun (misal `F`) → Dash berubah ke `F`, tetapi Fire tidak berubah lagi selamanya sampai scene di-restart.

Kasus kedua:

1. Klik salah satu tombol keybind sampai berada di mode waiting.
2. Tekan tombol di luar daftar sah, misalnya `Backspace`.
3. Tombol tetap berada di `Waiting for Input...` dan tidak merespons tombol berikutnya — handler sudah dilepas sehingga tombol menjadi stuck.

Kasus ketiga:

1. Klik tombol keybind mana pun (misalnya Slot1) sampai berada di mode waiting.
2. Tekan digit `1`.
3. Tombol kembali ke label lama / tidak berubah, bukan menjadi `ONE`. Rebind ke tombol angka selalu gagal, termasuk Slot1/2/3.

Dampak: pemain mengira dua action sedang menunggu input, tombol yang stuck tidak bisa diklik untuk rebind baru tanpa restart scene, dan tombol angka tidak bisa dipakai sama sekali.

## Root cause

- `startListening()` memanggil `stopListening()` sebelum memulai waiting, tetapi `stopListening()` hanya melepas `rebindKeyHandler` dari `this.input.keyboard`. Ia **tidak menyimpan dan tidak mengembalikan** label tombol yang sedang menunggu. Jadi tombol pertama dibiarkan dengan teks `Waiting for Input...` dan warna hijau walaupun handler-nya sudah hilang.
- Tidak ada state yang menyatakan tombol mana yang sedang menunggu. Karena itu scene tidak bisa membedakan "klik tombol lain" dari "klik tombol yang sama", dan tidak bisa membatalkan waiting dengan benar.
- `finishRebind()` memanggil `normalizeKeyName(newKey)` lalu hanya melakukan sesuatu bila hasilnya tidak `null`. Kalau hasilnya `null` (tombol tak dikenal/ESC-ish), method kembali diam-diam tanpa mengubah label. Pemanggil `onKey` tetap memanggil `stopListening()`, yang melepas handler tanpa restore — tombol stuck di `Waiting...`.
- Root cause kedua ada di `InputBindings.ts`: `SPECIAL_KEY_MAP` memetakan digit (`'1'` → `'ONE'`, `'2'` → `'TWO'`, dst), tetapi `VALID_KEY_NAMES` hanya memuat `'0'..'9'` dan tidak memuat `'ZERO'..'NINE'`. Jadi `normalizeKeyName('1')` menghasilkan `'ONE'` lalu ditolak oleh `VALID_KEY_NAMES.includes('ONE')` → `null`, dan rebind digit gagal diam-diam.

## Perilaku yang diharapkan

- Maksimal **satu** tombol boleh berada di mode waiting dalam satu scene.
- Klik tombol lain → tombol lama kembali ke label awal (`ready`, warna normal), tombol baru yang masuk waiting.
- Klik tombol yang sedang waiting → pembatalan, tombol kembali ke label awal.
- `ESC` → pembatalan, tombol kembali ke label awal, binding tidak berubah.
- Tombol yang tidak dikenal (`normalizeKeyName` mengembalikan `null`) → pembatalan, tombol kembali ke label awal, binding tidak berubah.
- Tombol yang sah → binding tersimpan, label diganti nama Phaser baru, warna normal, state waiting dibersihkan.
- Digit sah: menekan `1` menghasilkan `ONE`, `2` → `TWO`, dst. Rebind Slot1 ke `1` harus menampilkan `ONE`; di game, tekan `1` untuk memakai slot.

## Perbaikan

- Tambah state di scene: `listeningButton: GameObjects.Text | null` dan `listeningOriginalLabel: string`, bersama `rebindKeyHandler` yang sudah ada.
- `startListening()`:
  - kalau tombol yang diklik sama dengan `listeningButton`, panggil `stopListening(true)` lalu return;
  - selain itu, batalkan state lama lebih dulu (`stopListening(true)`), baru simpan tombol dan label aslinya, lalu tampilkan `Waiting...`;
  - handler `onKey`: `event.repeat` diabaikan; `ESC` → `stopListening(true)`; `finishRebind()` yang gagal → `stopListening(true)`; yang berhasil → `stopListening(false)` agar label baru tidak ditimpa.
- `stopListening(restore: boolean = true)`: lepas handler, kembalikan label + warna bila `restore`, lalu selalu kosongkan `listeningButton` dan `listeningOriginalLabel`.
- `finishRebind()` mengembalikan `boolean`: `false` bila tombol tak dikenal (tanpa menyentuh tombol), `true` bila binding berhasil disimpan dan label diperbarui.
- `handleShutdown()` tetap memanggil `stopListening()` dengan default `restore = true`, jadi tidak perlu diubah.
- `VALID_KEY_NAMES` di `InputBindings.ts` ditambah `'ZERO'..'NINE'` di dekat deretan digit, dengan komentar bahwa nama KeyCodes hasil `SPECIAL_KEY_MAP` juga sah. `SPECIAL_KEY_MAP` dan `normalizeKeyName` tidak diubah.

## Checklist verifikasi manual

1. Klik Fire → waiting; klik Dash → Fire kembali ke `SPACE`, Dash berubah ke `Waiting for Input...`; tidak ada dua tombol hijau bersamaan.
2. Tekan `F` saat Dash waiting → Dash berubah ke `F`, warna normal, tidak ada tombol yang masih waiting.
3. Klik tombol yang sedang waiting dua kali → setelah klik kedua tombol kembali ke label siap, bukan `Waiting...`, dan binding tidak berubah.
4. Saat salah satu tombol waiting, tekan `ESC` → tombol kembali ke label awal, binding tidak berubah.
5. Saat tombol waiting, tekan `Backspace` (atau tombol lain di luar whitelist) → tombol kembali ke label awal, tidak stuck.
6. Ulangi rebind setelah pembatalan → tombol merespons normal, tidak perlu restart scene.
7. Klik Slot1, tekan digit `1` → label Slot1 menjadi `ONE`; jalankan game, tekan `1`, slot terpakai. Ulangi untuk `2` → `TWO` dan `3` → `THREE`.
