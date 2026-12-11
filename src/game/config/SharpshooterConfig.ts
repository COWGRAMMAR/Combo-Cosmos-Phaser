import { ScreenConfig } from './ScreenConfig';

/**
 * Nilai yang bisa diubah untuk enemy Tipe 2 (Sharpshooter / Sniper).
 * Sama seperti Machine Gun, enemy ini statis: posisinya tidak digerakkan
 * oleh pola apa pun. Tahap ini belum memakai anchoring node.
 */
export const SharpshooterConfig = {
    /** Tier musuh untuk basis skor, rasio nuke, dan aturan ram. */
    tier: 'elite',
    /** HP awal; lebih besar dari shield.ramDamage supaya tidak mati karena ram. */
    maxHp: 100,
    /** Radius hitbox lingkaran badan; sama dengan varian Tipe 2 lain. */
    bodyRadius: 28,
    /** Posisi statis di play area, di samping Machine Gun. */
    position: {
        x: ScreenConfig.playArea.centerX + 220,
        y: ScreenConfig.playArea.height * 0.3
    },
    /** Ukuran turret; posisinya tepat di tengah badan. */
    turret: {
        width: 34,
        height: 22
    },
    weapon: {
        /** Durasi jeda persiapan sebelum voli, sekaligus cooldown voli berikutnya. */
        chargeDurationMs: 2000,
        /** Jumlah peluru yang dilepas dalam satu voli. */
        bulletsPerVolley: 3,
        /** Total sudut sebaran voli, dalam derajat. */
        spreadAngleDeg: 30,
        /** Kecepatan tiap peluru dalam piksel/detik; lebih cepat dari Machine Gun. */
        bulletSpeed: 2000,
        /** Jarak muzzle dari pusat badan, searah arah tembak. */
        muzzleOffset: 26
    },
    /** Garis bidik putus-putus yang tampil selama fase charge. */
    telegraph: {
        /** Warna garis; hangat agar beda dari garis aim debug F1. */
        color: 0xffb347,
        /** Alpha di awal charge. */
        alphaFrom: 0.2,
        /** Alpha tepat sebelum voli dilepas. */
        alphaTo: 0.85,
        /** Ketebalan garis. */
        lineWidth: 1,
        /** Panjang setiap segmen garis yang digambar, dalam piksel. */
        dashLength: 12,
        /** Panjang celah antar segmen, dalam piksel. */
        gapLength: 10
    }
} as const;
