/** Skenario tes Grunt yang bisa dipilih tanpa WaveManager. */
export type EnemyTestScenario =
    | 'single'
    | 'wall'
    | 'stream'
    | 'rain';

/**
 * Konfigurasi harness tes enemy.
 * Skenario tidak dijalankan otomatis saat scene dibuat; tekan slot `R` pada
 * mode stress debug untuk memulai atau mengulang skenario dari awal.
 * Skenario single/wall/stream memunculkan satu pola dasar; rain mengulang
 * jenis pola yang dipilih di `GruntConfig.rain`.
 */
export const EnemyTestConfig = {
    /** Matikan untuk menonaktifkan spawn tes dan tombol mulai/ulang. */
    enabled: true,
    scenario: 'rain' as EnemyTestScenario,
    /** Nama key Phaser untuk slot pertama debug (memulai/ulang skenario). */
    resetKey: 'R',
    /** False membuat slot pertama tidak menjalankan skenario enemy. */
    resetKeyEnabled: true
} as const;
