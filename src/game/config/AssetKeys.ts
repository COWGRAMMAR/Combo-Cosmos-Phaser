/** Kunci tekstur yang dipakai di seluruh game. */
export const AssetKeys = {
    Player: 'player',
    Enemy: 'enemy',
    PlayerBullet: 'player-bullet',
    EnemyBullet: 'enemy-bullet',
    Background: 'background',
    IngameBackground: 'bg-ingame',
    FireballNuke: 'fireball-nuke',
    Logo: 'logo',
    /** Frame kedua placeholder player; dihapus saat migrasi atlas. */
    PlayerIdleAlt: 'player-idle-alt',
    /** Ledakan musuh (spritesheet). */
    EnemyExplosion: 'enemy-explosion',
    /** Badan UFO Tier 2 (2 frame, dipakai semua tipe). */
    EnemyUfo: 'enemy-ufo',
    /** Turret machine gun Tier 2 (3 frame: 1/3/5 tembakan). */
    WeaponMachineGun: 'weapon-machinegun',
    /** Turret sharpshooter Tier 2 (2 frame: 1/3 tembakan). */
    WeaponSharpshooter: 'weapon-sharpshooter',
    /** Turret missile cruiser Tier 2 (3 frame: 1/3/5 misil). */
    WeaponMissileCruiser: 'weapon-missilecruiser',
    /** Peluru misil khusus missile cruiser. */
    EnemyBulletMissile: 'enemy-bullet-missile',

    /** Ikon power-up. */
    PowerUpIconAtkSpeed: 'powerup-icon-atk-speed',
    PowerUpIconShield: 'powerup-icon-shield',
    PowerUpIconLane: 'powerup-icon-lane',
    PowerUpIconLaser: 'powerup-icon-laser',
    PowerUpIconNuke: 'powerup-icon-nuke',
    PowerUpIconLife: 'powerup-icon-life',

    /** Panel HUD kiri/kanan. */
    UiIngameLeft: 'ui-ingame-left',
    UiIngameRight: 'ui-ingame-right',
    /** Frame/bar dash pada HUD kiri. */
    DashFrame: 'dash-frame',
    DashBar: 'dash-bar',
    /** Slot/bar nyawa pada HUD kiri. */
    LifeSlot: 'life-slot',
    LifeBar: 'life-bar',
    /** Strip slot item pada HUD kanan. */
    ItemSlot: 'item-slot',

    /** Efek power-up yang mengikuti player. */
    PowerUpEffectAtkSpeed: 'powerup-effect-atk-speed',
    PowerUpEffectLane: 'powerup-effect-lane',
    PowerUpEffectLife: 'powerup-effect-life',
    PowerUpEffectShield: 'powerup-effect-shield',

    UiSettings: 'ui-settings',
    UiContinue: 'ui-continue',
    UiExportImport: 'ui-export-import',
    UiGameOver: 'ui-gameover',
    UiPause: 'ui-pause',
    UiReturn: 'ui-return',
} as const;

/** Gabungan seluruh nilai kunci aset yang sah. */
export type AssetKey = (typeof AssetKeys)[keyof typeof AssetKeys];

/** Kunci audio yang dipakai di seluruh game. */
export const AudioKeys = {
    PlayerShoot: 'player-shoot',
    PlayerHit: 'player-hit',
    PlayerDeath: 'player-death',
    PlayerDash: 'player-dash',
    EnemyHit: 'enemy-hit',
    EnemyExplode: 'enemy-explode',
    EnemyShoot: 'enemy-shoot',
    Enemy2MachineGunShoot: 'enemy2-machinegun-shoot',
    Enemy2MissileCruiserShoot: 'enemy2-missilecruiser-shoot',
    Enemy2SharpshooterShoot: 'enemy2-sharpshooter-shoot',
    PowerUpPickup: 'powerup-pickup',
    DeployAtkSpeed: 'deploy-atkspeed',
    DeployHeal: 'deploy-heal',
    DeployLane: 'deploy-lane',
    DeployLaser: 'deploy-laser',
    DeployNuke: 'deploy-nuke',
    DeployShield: 'deploy-shield',
    ButtonHover: 'button-hover',
    ButtonClick: 'button-click',
    GameOver: 'game-over',
    InGameTheme: 'in-game-theme',
    MainMenuTheme: 'main-menu-theme'
} as const;

/** Gabungan seluruh nilai kunci audio yang sah. */
export type AudioKey = (typeof AudioKeys)[keyof typeof AudioKeys];
