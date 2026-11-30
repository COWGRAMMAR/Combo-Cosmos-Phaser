import { ScreenConfig } from './ScreenConfig';

/**
 * Nilai yang bisa diubah untuk enemy Tipe 2 (Machine Gun).
 * Enemy ini statis: posisinya tidak digerakkan oleh pola apa pun.
 */
export const MachineGunConfig = {
    /** Tier musuh untuk basis skor, rasio nuke, dan aturan ram. */
    tier: 'elite',
    /** HP awal; lebih besar dari shield.ramDamage supaya tidak mati karena ram. */
    maxHp: 120,
    /** Radius hitbox lingkaran badan. */
    bodyRadius: 28,
    /** Posisi statis di play area, sedikit di atas titik tengah. */
    position: {
        x: ScreenConfig.playArea.centerX,
        y: ScreenConfig.playArea.height * 0.3
    },
    /** Ukuran turret kotak; posisinya tepat di tengah badan. */
    turret: {
        width: 34,
        height: 22
    },
    weapon: {
        /** Durasi sesi diam (aiming) sebelum burst, dalam milidetik. */
        aimDurationMs: 2000,
        /** Durasi sesi menembak, dalam milidetik. */
        burstDurationMs: 10000,
        /** Jeda antar gelombang peluru saat burst, dalam milidetik. */
        fireIntervalMs: 200,
        /** Jumlah peluru per gelombang. */
        bulletsPerWave: 5,
        /** Total sudut sebaran gelombang, dalam derajat. */
        spreadAngleDeg: 50,
        /** Kecepatan tiap peluru dalam piksel/detik. */
        bulletSpeed: 220,
        /** Jarak muzzle dari pusat badan, searah arah tembak. */
        muzzleOffset: 26
    }
} as const;
