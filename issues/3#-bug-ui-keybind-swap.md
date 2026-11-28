# Bug — label keybind UI tidak ikut berubah saat swap

**Status:** Perbaikan dikerjakan di `src/game/scenes/Settings.ts` (2026-11-28)
**Lokasi:** `src/game/scenes/Settings.ts`, `createKeybindRow()`, `create()`, `handleShutdown()`

## Gejala

1. Buka Settings, rebind beberapa action ke tombol yang sama (misalnya `Fire` dan `Dash` ke `SHIFT`).
2. Gameplay benar: aturan satu tombol satu action berlaku, bentrok ditukar oleh `ProfileValidator`, dan `SettingsManager` meng-emit perubahan untuk kedua action.
3. UI Settings masih menampilkan label lama — misalnya semua tombol tampak `SHIFT`, atau action partner tetap menampilkan kunci lamanya.
4. Setelah scene di-restart (kalah → menu → buka Settings lagi), label baru tampil dengan benar.

Dampak: pemain mengira rebind gagal atau binding bentrok, padahal data tersimpan dan gameplay sudah memakai kunci hasil swap.

## Root cause

- `SettingsManager.setBinding()` sudah emit `KEYBINDS_CHANGED` untuk **semua** action yang berubah (termasuk partner swap), dan `InputManager` mendengarkannya — jalur inti sudah benar.
- `createKeybindRow()` membuat `keyButton` dan menulis label sekali saat scene dibuat. Scene `Settings` **tidak berlangganan** `GameEvents.KEYBINDS_CHANGED`, jadi tidak ada yang memperbarui label saat event datang.
- Karena itu sinkronisasi hanya terjadi kebetulan lewat `scene.restart()`, yang membangun ulang tombol dari binding terbaru.

## Perilaku yang diharapkan

- Setiap kali `KEYBINDS_CHANGED` diterima, tombol action yang ikut berubah langsung menampilkan kunci barinya — tanpa keluar/masuk menu atau restart scene.
- Tombol yang sedang dalam mode `Waiting for Input...` tidak boleh ditimpa oleh event; labelnya ditulis oleh `finishRebind()` setelah rebind selesai.
- Warna label kembali ke warna normal (`#f8fafc`) saat diperbarui.
- Listener dipasang dan dilepas berpasangan agar tidak menumpuk saat scene restart.

## Perbaikan

- Simpan `keybindButtons: Map<InputAction, GameObjects.Text>` di scene; isi di `createKeybindRow()`.
- Tambah `onKeybindsChanged(payload)`: ambil tombol dari peta; lewati bila tidak ada atau sedang menjadi `listeningButton`; jika tidak, `setText(payload.keys[0] ?? '-')` + `setColor('#f8fafc')`.
- Di `create()`: `keybindButtons.clear()`, `game.events.off(...)` lalu `game.events.on(...)`.
- Di `handleShutdown()`: `game.events.off(...)` sebelum melepas listener lain.
- Tidak ada perubahan pada `SettingsManager`, `InputManager`, `ProfileValidator`, `InputBindings`, `Game.ts`, atau logika swap.

## Checklist verifikasi manual

1. Buka Settings, klik Fire, tekan `SHIFT` → Fire menampilkan `SHIFT`, tombol Dash langsung menampilkan `SPACE` tanpa keluar menu.
2. Klik Dash, tekan `SHIFT` → label Dash dan partner swap-nya berubah seketika, keduanya warna normal.
3. Klik tombol yang sedang waiting, lalu biarkan event swap dari aksi lain datang → label `Waiting...` tidak ditimpa; setelah rebind selesai label baru yang muncul.
4. Keluar dan buka Settings lagi → label sesuai data tersimpan (tidak ada perubahan mendadak).
5. Restart scene beberapa kali → tidak ada listener ganda; satu rebind hanya menghasilkan satu pembaruan label per action.
