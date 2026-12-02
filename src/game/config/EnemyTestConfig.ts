/** Skenario tes Grunt yang bisa dipilih tanpa WaveManager. */
export type EnemyTestScenario =
    | 'single'
    | 'wall'
    | 'stream'
    | 'rain';

/**
 * Pusat konfigurasi harness tes enemy.
 * Tiap jenis enemy bisa dinyalakan atau dimatikan sendiri, jadi beberapa jenis
 * boleh muncul bersamaan. Ubah nilai di sini lalu tekan tombol reset untuk
 * menjalankan ulang keadaan dari awal.
 */
export const EnemyTestConfig = {
    /** Matikan untuk menonaktifkan semua spawn tes dan tombol reset. */
    enabled: true,
    enemies: {
        /** Grunt (Tipe 1); `scenario` memakai pola dari GruntConfig. */
        grunt: {
            enabled: false,
            scenario: 'single' as EnemyTestScenario
        },
        /** Machine gun (Tipe 2); spawn lewat hotkey 4, bukan auto-spawn. */
        machineGun: {
            enabled: false
        },
        /** Sharpshooter (Tipe 2); spawn lewat hotkey 5, bukan auto-spawn. */
        sharpshooter: {
            enabled: false
        },
        /** Missile Cruiser (Tipe 2); spawn lewat hotkey 6, bukan auto-spawn. */
        missileCruiser: {
            enabled: false
        }
    },
    /** Jumlah instance yang di-prewarm untuk tiap jenis Tier 2. */
    tier2PoolSizePerType: 8,
    /** Nama key Phaser untuk memunculkan ulang semua enemy yang aktif. */
    resetKey: 'R',
    /** False membuat skenario tetap berjalan sekali, tetapi tombol reset tidak didaftarkan. */
    resetKeyEnabled: true
} as const;
