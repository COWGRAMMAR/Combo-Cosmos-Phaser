/**
 * Kontrak vocabulary untuk sistem combat.
 * Ditempatkan di lapisan types agar `config`, `entities`, dan `systems`
 * bisa memakai tipe yang sama tanpa saling bergantung ke atas.
 */

/** Tier musuh; menentukan basis skor, rasio damage nuke, dan ketahanan ram. */
export type EnemyTier = 'common' | 'elite' | 'boss';

/** Sumber damage yang tercatat untuk aturan combo dan skor. */
export type DamageSource = 'bullet' | 'laser' | 'ram' | 'nuke';

/**
 * Payload event `enemy-killed`.
 * Sengaja tidak membawa objek entity: skor hanya butuh tier dan source,
 * ledakan hanya butuh posisi, dan objek musuh berasal dari pool yang akan
 * dipakai ulang.
 */
export interface EnemyKilledPayload
{
    /** Posisi X musuh saat HP habis, dalam koordinat play area. */
    readonly x: number;

    /** Posisi Y musuh saat HP habis, dalam koordinat play area. */
    readonly y: number;

    /** Tier musuh yang mati. */
    readonly tier: EnemyTier;

    /** Sumber damage yang membunuh. */
    readonly source: DamageSource;
}

/**
 * Kontrak minimal yang dibutuhkan sistem skor, nuke, dan ram dari sebuah musuh.
 * Dipakai sebagai batasan (bukan base class runtime) agar consumer tidak
 * bergantung ke kelas musuh konkret.
 */
export interface IEnemyDamageable
{
    /** Tier musuh; konstan selama objek hidup. */
    readonly tier: EnemyTier;

    /** HP maksimum; dipakai nuke untuk menghitung damage persentase. */
    readonly maxHp: number;

    /** True bila musuh sudah mati atau sudah despawn dan tidak bisa dilukai lagi. */
    readonly isDead: boolean;

    /**
     * Mengurangi HP musuh sebesar `amount`.
     * Pemanggil tidak melakukan clamp; musuh membatasi HP ke 0 dan memastikan
     * event kematian hanya dipancarkan sekali.
     */
    takeDamage(amount: number, source: DamageSource): void;
}
