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
    /** Placeholder badan lingkaran machine gun (enemy Tipe 2), lebih besar dari Enemy. */
    MachineGunBody: 'machine-gun-body',
    /** Placeholder turret kotak machine gun (enemy Tipe 2). */
    MachineGunTurret: 'machine-gun-turret',
    /** Placeholder badan lingkaran sharpshooter (enemy Tipe 2), dibedakan oleh warna biru. */
    SharpshooterBody: 'sharpshooter-body',
    /** Placeholder turret kotak sharpshooter; lebih terang agar indikator charge terlihat. */
    SharpshooterTurret: 'sharpshooter-turret',
    /** Placeholder badan lingkaran missile cruiser (enemy Tipe 2), berwarna hijau. */
    MissileCruiserBody: 'missile-cruiser-body',
    /** Placeholder turret kotak missile cruiser; lebih terang, berwarna hijau. */
    MissileCruiserTurret: 'missile-cruiser-turret',
    /** Placeholder misil penjejak berbentuk segitiga menghadap kanan. */
    Missile: 'missile',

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
} as const;

/** Gabungan seluruh nilai kunci aset yang sah. */
export type AssetKey = (typeof AssetKeys)[keyof typeof AssetKeys];
