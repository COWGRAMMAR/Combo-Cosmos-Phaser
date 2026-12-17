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
    /** Dipancarkan NukeBuff saat dipakai; memicu PowerUpManager membersihkan layar. */
    NUKE_USED: 'nuke-used',
    /** Dipancarkan PowerUpManager saat nuke mulai; memicu feedback bola api dan ducking. */
    NUKE_STARTED: 'nuke-started',
    /** Dipancarkan PowerUpManager saat nuke mencapai puncak; memicu flash, shake, dan kill. */
    NUKE_IMPACT: 'nuke-impact',
    /** Dipancarkan PowerUpManager saat batch damage nuke dimulai; membuka batch skor. */
    NUKE_BATCH_STARTED: 'nuke-batch-started',
    /** Dipancarkan PowerUpManager saat batch damage nuke selesai; menutup batch skor. */
    NUKE_BATCH_ENDED: 'nuke-batch-ended',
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
    /** Permintaan keluar ke Main Menu (dari Pause/GameOver). Game scene yang handle transisi. */
    EXIT_TO_MAIN_MENU: 'exit-to-main-menu',
    /** Dipancarkan PlayerWeapon saat tembakan pemain dilepaskan. */
    PLAYER_SHOT: 'player-shot',
    /** Dipancarkan Player saat dash berhasil dimulai. */
    PLAYER_DASHED: 'player-dashed',
    /** Dipancarkan Enemy saat menerima damage. */
    ENEMY_DAMAGED: 'enemy-damaged',
    /** Dipancarkan musuh saat menembak, membawa jenis penembak primitif. */
    ENEMY_FIRED: 'enemy-fired',
} as const;
