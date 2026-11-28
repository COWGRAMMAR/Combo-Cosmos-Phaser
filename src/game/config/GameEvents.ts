export const GameEvents = {
    ENEMY_KILLED: 'enemy-killed',
    /** Dipancarkan saat musuh hilang karena kontak badan pemain, bukan karena damage. */
    ENEMY_DESTROYED: 'enemy-destroyed',
    /** Dipancarkan saat musuh keluar canvas tanpa mati. */
    ENEMY_EXITED: 'enemy-exited',
    PLAYER_DIED: 'player-died',
    PLAYER_DAMAGED: 'player-damaged',
    /** Dipancarkan saat peluru musuh benar-benar mengenai pemain. */
    PLAYER_HIT: 'player-hit',
    /** Dipancarkan sebelum nuke memberi damage massal, sebagai batas awal batch skor. */
    BOMB_STARTED: 'bomb-started',
    /** Dipancarkan setelah bom membersihkan layar. */
    BOMB_USED: 'bomb-used',
    SCORE_CHANGED: 'score-changed',
    COMBO_CHANGED: 'combo-changed',
    GAME_OVER: 'game-over',
    /** Permintaan resume dari overlay pause. */
    PAUSE_RESUME: 'pause-resume',
    /** Dipancarkan saat pemain menyentuh item power-up. */
    POWER_UP_COLLECTED: 'power-up-collected',
    /** Dipancarkan saat pemain menggunakan power-up dari slot. */
    POWER_UP_USED: 'power-up-used',
    /** Dipancarkan saat pemain graze peluru musuh. */
    GRAZE: 'graze',
    /** Dipancarkan saat wave bersih (semua musuh wave selesai). */
    WAVE_CLEARED: 'wave-cleared',
    /** Dipancarkan setelah bahasa aktif divalidasi dan disimpan; pembawa data kode bahasa baru. */
    LANGUAGE_CHANGED: 'language-changed',
    /** Dipancarkan setelah binding action disimpan; pembawa action dan daftar tombol baru. */
    KEYBINDS_CHANGED: 'keybinds-changed',
    /** Dipancarkan setelah volume disimpan; pembawa tipe volume dan persentase baru. */
    VOLUME_CHANGED: 'volume-changed',
} as const;
