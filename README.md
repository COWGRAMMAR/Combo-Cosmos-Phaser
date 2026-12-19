<div align="center">

# Combo Cosmos

**Combo Cosmos**. Gim desktop *vertical bullet hell shooter* berbasis TypeScript dan Phaser 4 yang dibungkus dengan C# WPF dan Microsoft Edge WebView2

[![status-active](https://img.shields.io/badge/status-active-brightgreen?style=for-the-badge)](https://github.com/COWGRAMMAR/Combo-Cosmos-Phaser)
[![TypeScript-5.7](https://img.shields.io/badge/TypeScript-5.7.2-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Phaser-4](https://img.shields.io/badge/Phaser-4.0.0-8B5CF6?style=for-the-badge)](https://phaser.io/)
[![.NET-11](https://img.shields.io/badge/.NET-11.0-512BD4?style=for-the-badge&logo=dotnet&logoColor=white)](https://dotnet.microsoft.com/)
[![license-MIT](https://img.shields.io/badge/license-MIT-green?style=for-the-badge)](LICENSE)
[![made%20in-Indonesia](https://img.shields.io/badge/made%20in-Indonesia-red?style=for-the-badge)](https://github.com/COWGRAMMAR/Combo-Cosmos-Phaser)

[![build-guide](https://img.shields.io/badge/build-guide-blue?style=flat-square)](docs/build.md)
[![desktop-wrapper](https://img.shields.io/badge/desktop-WPF%20%2B%20WebView2-0078D4?style=flat-square)](docs/desktop-app.md)
[![PRs-welcome](https://img.shields.io/badge/PRs-welcome-brightgreen?style=flat-square)](CONTRIBUTING.md)

</div>

---

## 🔭 Gambaran Umum

Combo Cosmos adalah gim *vertical bullet hell shooter* bertempo cepat yang terinspirasi dari gim klasik seperti *1945 Air Force* dan seri *Touhou Project*. Tugas utamamu sederhana tapi menantang: bermanuver melewati hujan peluru musuh, hancurkan gelombang serangan yang terus meningkat, kumpulkan *power-up*, dan cetak skor setinggi mungkin. Gim ini dapat dimainkan langsung melalui peramban web maupun sebagai aplikasi desktop Windows mandiri tanpa perlu koneksi ke peladen (*server*) eksternal.

| Layer | Teknologi | Versi | Peran |
|-------|-----------|-------|-------|
| Bahasa Inti | TypeScript | 5.7.2 | Logika permainan, sistem gelombang, skor, dan penyimpanan progres |
| Mesin Gim | Phaser 4 | 4.0.0 | Rendering WebGL/Canvas, *Arcade Physics*, *scene*, *sprite*, dan animasi |
| Bundler | Vite + Terser | 6.3.1 | Kompilasi dan optimasi modul web menjadi berkas produksi statis |
| Desktop Wrapper | C# WPF (.NET) | 11.0 | Jendela aplikasi desktop *native* Windows |
| Web Runtime | Microsoft Edge WebView2 | 1.0.4370.26 | Perender web lokal dengan pemetaan *virtual host* (`combo.local`) |

## ✨ Fitur

| Fitur | Deskripsi |
|-------|-----------|
| 🎮 Kontrol & Pertempuran | Gerakan pesawat 8 arah yang responsif, *dash* dengan jeda kebal sesaat, sistem nyawa, gelombang kejut (*shockwave*) penghapus peluru saat tertembak, serta *upgrade* tembakan hingga 5 jalur |
| 🌊 Gelombang Musuh Bertingkat | Musuh datang terus-menerus dalam gelombang (*wave*) yang makin sulit, mulai dari pasukan dasar (*Grunt*: *single*, *wall*, *stream*, *rain*) sampai musuh elite (*Machine Gun*, *Sharpshooter*, dan *Missile Cruiser*) |
| 🎒 Power-Up & Inventaris Slot | Item pendukung jatuh dengan pola gerak bervariasi. Terdiri dari efek langsung (*Lane* & *Life*) dan item yang bisa disimpan di 3 slot (*AtkSpeed*, *Shield*, *Laser*, dan *Nuke*) |
| 🔥 Skor, Combo & Graze | Pengali skor berjenjang (x1.0 hingga x4.0) dari eliminasi beruntun, ditambah bonus *graze* setiap kali berhasil menyerempet peluru musuh tanpa terkena serangan |
| 💾 Save & Backup Profil | Simpan progres otomatis (*checkpoint*) setiap selesai *wave*, catat *high score*, serta fitur ekspor/impor profil dalam format JSON agar data tetap aman |
| 🌐 HUD, Pengaturan & Dwibahasa | Panel informasi lengkap di sisi layar, bebas atur ulang tombol kontrol (*keybind*) dan volume audio, serta pilihan bahasa Inggris dan Indonesia secara langsung |

## 📥 Unduhan

Untuk mulai bermain tanpa repot melakukan *setup* lingkungan pengembangan, gunakan versi aplikasi siap pakai (*tinggal klik*) jika sudah tersedia pada halaman **Releases** repositori. Jika berkas rilis belum diterbitkan, bangun langsung dari sumber menggunakan panduan di bawah.

## 🚀 Mulai Cepat

Klon repositori dari branch `main`:

```bash
git clone [https://github.com/COWGRAMMAR/Combo-Cosmos-Phaser.git](https://github.com/COWGRAMMAR/Combo-Cosmos-Phaser.git)
cd Combo-Cosmos-Phaser
git switch main
```

### Versi Web (Development)

Pasang dependensi lalu jalankan server pengembangan Vite:

```bash
npm install
npm run dev
```

Untuk menghasilkan berkas produksi statis:

```bash
npm run build
```

### Versi Desktop (Windows WPF + WebView2)

Pastikan **.NET SDK 11.0** dan **Microsoft Edge WebView2 Runtime** sudah terpasang, kemudian bangun hasil web dan jalankan proyek desktop:

```bash
npm run build
dotnet run --project desktop/ComboCosmos.csproj
```

## 🧰 Struktur Direktori Utama

| Jalur | Tujuan |
|-------|--------|
| `src/game/systems/` | Logika inti permainan (musuh, proyektil, *power-up*, *wave*, skor, dan *save*) |
| `src/game/utils/` | Utilitas umum termasuk implementasi `ShuffleBag` |
| `desktop/` | Proyek pembungkus desktop C# WPF dan integrasi Microsoft Edge WebView2 |
| `docs/` | Dokumentasi teknis arsitektur, sistem peluru, *build*, dan struktur berkas |

## 📚 Dokumentasi

Lihat [docs/struktur-file.md](docs/struktur-file.md) untuk pemetaan lengkap struktur berkas proyek, serta [docs/build.md](docs/build.md) dan [docs/desktop-app.md](docs/desktop-app.md) untuk panduan teknis lanjutan.

## 🤝 Kontribusi

Kontribusi sangat terbuka. Silakan baca [CONTRIBUTING.md](CONTRIBUTING.md) sebelum mengirim *pull request*.

## 📄 Lisensi

Didistribusikan di bawah Lisensi MIT. Lihat [LICENSE](LICENSE) untuk informasi selengkapnya.

<div align="center">

⭐ Berikan bintang repositori ini jika berguna

Dibuat dengan ❤️ di Indonesia

</div>
