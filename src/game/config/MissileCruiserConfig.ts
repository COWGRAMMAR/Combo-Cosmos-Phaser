import { ScreenConfig } from './ScreenConfig';

/**
 * Nilai yang bisa diubah untuk enemy Tipe 2 (Missile Cruiser).
 * Enemy ini statis: posisinya tidak digerakkan oleh pola apa pun.
 * Serangan bergiliran: sesi Aim (mengunci arah) lalu Burst (salvo misil homing).
 */
export const MissileCruiserConfig = {
    /** Tier musuh untuk basis skor, rasio nuke, dan aturan ram. */
    tier: 'elite',
    /** HP awal; lebih besar dari shield.ramDamage supaya tidak mati karena ram. */
    maxHp: 120,
    /** Radius hitbox lingkaran badan; sama dengan varian Tipe 2 lain. */
    bodyRadius: 28,
    /** Posisi statis di play area, di sebelah kiri (simetris dengan Sharpshooter). */
    position: {
        x: ScreenConfig.playArea.centerX - 220,
        y: ScreenConfig.playArea.height * 0.3
    },
    /** Ukuran turret; posisinya tepat di tengah badan. */
    turret: {
        width: 34,
        height: 22
    },
    weapon: {
        /** Durasi sesi diam (aiming) sebelum burst, dalam milidetik. */
        aimDurationMs: 5000,
        /** Durasi sesi menembak (burst), dalam milidetik. */
        burstDurationMs: 300,
        /** Jeda antar salvo misil saat burst, dalam milidetik. */
        salvoIntervalMs: 100,
        /** Jumlah misil yang dilepas dalam satu salvo. */
        missilesPerSalvo: 3,
        /** Total sudut sebaran salvo, dalam derajat. */
        spreadAngleDeg: 60,
        /** Kecepatan awal tiap misil dalam piksel/detik. */
        missileSpeed: 320,
        /** Warna tint misil agar beda dari peluru musuh biasa. */
        missileTint: 0xff3333,
        /** Jarak muzzle dari pusat badan, searah arah tembak. */
        muzzleOffset: 26
    },
    homing: {
        /** Durasi misil tetap penjejak, dalam milidetik. */
        homingDurationMs: 10000,
        /** Kecepatan belok homing dalam radian/detik (~137°/detik). */
        steerRadPerSec: 1.5
    }
} as const;
