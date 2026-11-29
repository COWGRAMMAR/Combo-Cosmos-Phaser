# Rencana rombakan mekanik buang isi slot power-up

**Status:** DRAFT — menunggu revisi desain; **belum ada implementasi**.
**Tanggal:** 2026-11-28 · dicek ulang 2026-11-29 (tetap DRAFT, belum ada ACC)

## Keadaan sekarang

- Inventory memakai **3 slot**, dipakai lewat `1`/`2`/`3`.
- Membuang isi slot: **tahan `E` lalu tekan `1`/`2`/`3`**.
- `E` tadinya tidak bisa di-rebind dari menu; sekarang `DiscardModifier` boleh ikut ditukar saat bentrok, tapi tetap tidak masuk `REBINDABLE_ACTIONS`.
- Sumber kode: `Game.ts:479–506` (`updateSlotKeybinds()`) dan `PowerUpSlotManager.discard()`.
- Dokumen terkait: `docs/bullet-system.md:276`, `docs/debug-toggles.md:111`, `docs/struktur-file.md:136` — entri terakhir masih salah menyebut `Ctrl+1/2/3`.

## Masalah

- Fitur buang baru diketahui user; tidak terlihat di UI/HUD sehingga pemain tidak tahu kombinasinya.
- Dokumentasi tidak konsisten: sebagian menyebut `Ctrl+1/2/3`, sebagian `E+1/2/3`.
- Karena `E` kini boleh berpindah lewat swap keybind, petunjuk statis "tahan E" bisa menjadi salah setelah rebind.

## Arah revisi (BELUM diputuskan)

Daftar opsi untuk didiskusikan — **jangan mengambil salah satu tanpa ACC**:

1. Tetap pakai combo modifier + angka, tapi tambah petunjuk di HUD/menu setting.
2. Tombol buang khusus terpisah (misalnya satu key yang menekan slot terpilih).
3. Klik kanan pada kotak slot di HUD (butuh interaksi pointer pada `PowerUpSlotBox`).
4. Ganti otomatis slot terlama saat inventory penuh, tanpa aksi buang manual.
5. Hapus fitur buang sama sekali.

## Pertanyaan terbuka

- Apakah isi slot yang dibuang hilang permanen atau dikembalikan ke dunia (spawn ulang)?
- Apakah aksi buang perlu konfirmasi agar tidak terkena tidak sengaja?
- Apakah tombol buang boleh di-rebind dari menu setting? Kalau ya, bagaimana relasinya dengan `DiscardModifier` yang sekarang bisa ikut swap?
- Apakah HUD perlu menampilkan petunjuk combo secara permanen, atau hanya saat slot penuh?
- Apakah dokumentasi `docs/struktur-file.md:136` diperbaiki terpisah sebagai bug kecil sebelum revisi besar?

## Checklist

- [ ] Plan ini hanya mendokumentasikan keadaan sekarang + daftar keputusan yang harus di-ACC.
- [ ] Belum ada implementasi, belum ada perubahan `Game.ts` / `PowerUpSlotManager.ts` untuk rombakan ini.
- [ ] Salah satu opsi di atas dipilih dan di-ACC sebelum kode disentuh.
