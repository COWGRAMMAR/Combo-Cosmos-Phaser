import { EnemyTestConfig } from './EnemyTestConfig';
import { PowerUpType } from '../types/PowerUpType';
import type { DebugMode } from './DebugMode';

/**
 * Konfigurasi seluruh alat debug: saklar global, tombol, mode bertingkat,
 * jumlah stress, label legend, dan styling visual overlay. Semua nilai debug
 * ada di sini, bukan di file implementasi (DebugTools, DebugOverlay).
 */
export const DebugConfig = {
    /** Nilai awal mode debug saat scene Game dibuat; F1 menyalakannya saat runtime. */
    enabled: false,

    /** Tombol keyboard untuk tiap aksi debug. */
    keys: {
        /** F1: nyalakan/matikan seluruh debug; saat mati mode dan panel ikut di-reset. */
        masterToggle: 'F1',

        /** Tombol masuk/keluar sub-mode; menggantikan tombol 1/2/3 yang dipakai slot gameplay. */
        modes: {
            /** `[`: mode stress bullet + enemy. */
            stress: 'OPEN_BRACKET',
            /** `]`: mode power-up. */
            powerup: 'CLOSED_BRACKET',
            /** `\`: mode skor, menggantikan tombol L. */
            score: 'BACK_SLASH',
            /** `;`: mode panel ke-4 berisi stat umum, tanpa unit test. */
            panel: 'SEMICOLON'
        },

        /** Delapan slot unit test bersama; artinya ditentukan mode aktif. */
        unitTest: [
            EnemyTestConfig.resetKeyEnabled ? EnemyTestConfig.resetKey : 'R',
            'T', 'Y', 'U', 'F', 'G', 'H', 'J'
        ],

        /** Urutan power-up untuk slot mode power-up. */
        powerUps: [
            PowerUpType.Lane,
            PowerUpType.AtkSpeed,
            PowerUpType.Shield,
            PowerUpType.Laser,
            PowerUpType.Nuke,
            PowerUpType.Life
        ]
    },

    /** Label mode yang ditampilkan di header panel. */
    modeLabels: {
        none: 'NONE',
        stress: 'STRESS',
        powerup: 'POWERUP',
        score: 'SCORE',
        panel: 'PANEL'
    } as Record<DebugMode, string>,

    /** Label delapan slot unit test untuk tiap mode; mode panel tidak punya unit test. */
    unitTestLabels: {
        stress: ['START ENEMY', 'STRESS 1000', 'STRESS 3000', 'CYCLE LANES', 'KILL PLAYER', '-', '-', '-'],
        powerup: ['LANE', 'ATK SPEED', 'SHIELD', 'LASER', 'NUKE', 'LIFE', '-', '-'],
        score: ['KILL COMMON', 'KILL ELITE', 'KILL BOSS', 'KILL LASER', 'KILL RAM', 'GRAZE', 'NUKE x10', 'NUKE x60'],
        panel: []
    },

    /** Jumlah peluru yang dijatuhkan saat tombol stress ditekan. */
    stress: {
        /** Jumlah ringan (slot T) untuk uji baseline performa. */
        light: 1000,

        /** Jumlah berat (slot Y) untuk menguji batas pool dan penurunan FPS. */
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
