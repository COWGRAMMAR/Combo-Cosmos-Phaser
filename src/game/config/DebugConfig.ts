import { PowerUpType } from '../types/PowerUpType';

/**
 * Konfigurasi seluruh alat debug: saklar global, tombol, jumlah stress,
 * dan styling visual overlay. Semua nilai debug ada di sini, bukan di
 * file implementasi (DebugTools, DebugOverlay).
 */
export const DebugConfig = {
    /** Nilai awal mode debug saat scene Game dibuat; F1 membaliknya saat runtime. */
    enabled: true,

    /** Tombol keyboard untuk tiap aksi debug. */
    keys: {
        /** F1: nyalakan/matikan seluruh debug, termasuk overlay statistik. */
        masterToggle: 'F1',

        /** F2: hujan peluru musuh dalam jumlah ringan. */
        stressLight: 'F2',

        /** F3: hujan peluru musuh dalam jumlah berat. */
        stressHeavy: 'F3',

        /** F4: putar jumlah jalur tembak pemain. */
        cycleLanes: 'F4',

        /** EIGHT: ganti bahasa aktif; memakai key Phaser sehingga mati saat pause. */
        toggleLanguage: 'EIGHT',

        /** R: ulangi skenario tes Grunt bila opsi reset tidak dioverride. */
        resetEnemyTest: 'R',

        /** Pemetaan tombol Z..N ke jenis power-up, sesuai urutan tombol. */
        powerUps: [
            { type: PowerUpType.Lane, key: 'Z' },
            { type: PowerUpType.AtkSpeed, key: 'X' },
            { type: PowerUpType.Shield, key: 'C' },
            { type: PowerUpType.Laser, key: 'V' },
            { type: PowerUpType.Nuke, key: 'B' },
            { type: PowerUpType.Life, key: 'N' }
        ]
    },

    /** Tombol overlay skor; semua aksi hanya berjalan saat debug aktif dan overlay tampil. */
    score: {
        /** L: tampilkan/sembunyikan overlay skor. */
        toggle: 'L',

        /** Q: simulasi kill common. */
        killCommon: 'Q',

        /** T: simulasi kill elite. */
        killElite: 'T',

        /** Y: simulasi kill boss. */
        killBoss: 'Y',

        /** U: simulasi kill laser. */
        killLaser: 'U',

        /** I: simulasi kill ram. */
        killRam: 'I',

        /** O: simulasi graze. */
        graze: 'O',

        /** P: simulasi player kena hit. */
        hit: 'P',

        /** H: batch nuke 10 kill. */
        nuke10: 'H',

        /** J: batch nuke 60 kill. */
        nuke60: 'J',

        /** K: reset skor. */
        reset: 'K'
    },

    /** Jumlah peluru yang dijatuhkan saat tombol stress ditekan. */
    stress: {
        /** Jumlah ringan (F2) untuk uji baseline performa. */
        light: 1000,

        /** Jumlah berat (F3) untuk menguji batas pool dan penurunan FPS. */
        heavy: 3000
    },

    /** Styling layer gambar debug. */
    graphics: {
        /** Selisih depth layer debug di atas depth item power-up. */
        depthOffset: 1,

        /** Ketebalan garis untuk kotak zona, ring player, dan arah gerak. */
        lineWidth: 1,

        /** Pengaturan titik prediksi jalur item. */
        path: {
            /** Durasi prediksi jalur yang digambar, dalam milidetik. */
            durationMs: 3000,

            /** Jarak antar titik prediksi, dalam milidetik. */
            stepMs: 100,

            /** Radius tiap titik prediksi, dalam piksel. */
            dotRadius: 2,

            /** Alpha tiap titik prediksi. */
            alpha: 0.35
        },

        /** Pengaturan kotak zona spawn. */
        spawnZone: {
            /** Warna garis kotak dan titik pusat zona (hex). */
            color: 0x00e5ff,

            /** Alpha garis kotak dan garis arah gerak item. */
            alpha: 0.5,

            /** Radius titik penanda pusat zona, dalam piksel. */
            centerRadius: 3
        },

        /** Pengaturan ring jarak minimum spawn di sekitar pemain. */
        playerRing: {
            /** Warna ring (hex). */
            color: 0xff4081,

            /** Alpha ring. */
            alpha: 0.5
        },

        /** Pengaturan garis arah gerak pola straight. */
        direction: {
            /** Panjang garis arah, dalam piksel. */
            length: 40,

            /** Alpha garis arah. */
            alpha: 0.5
        }
    }
} as const;
