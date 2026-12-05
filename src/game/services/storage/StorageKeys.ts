/**
 * Nama key localStorage dan nilai tetap yang dipakai sistem save.
 * Data murni tanpa Phaser maupun efek samping.
 */
export const StorageKeys = {
    /** Profil lokal: nama, highscore, dan settings. */
    PROFILE: 'cosmos:profile',
    /** Snapshot run sekali pakai. */
    RUN: 'cosmos:run',
    /** Sufiks key cadangan berisi teks mentah yang gagal dibaca. */
    CORRUPT_SUFFIX: ':corrupt',
    /** Key sementara untuk menguji ketersediaan storage saat boot. */
    PROBE: 'cosmos:probe',
    /** Nilai yang ditulis lalu dicocokkan kembali oleh probe. */
    PROBE_SENTINEL: 'cosmos-probe-sentinel'
} as const;

/**
 * Bentuk nama key cadangan untuk sebuah key, dengan menyisipkan sufiks corrupt.
 * Murni: tidak menyentuh storage dan tidak memeriksa isi.
 */
export function backupKeyFor(key: string): string
{
    return `${key}${StorageKeys.CORRUPT_SUFFIX}`;
}
