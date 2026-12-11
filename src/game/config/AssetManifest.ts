import { AssetKeys } from './AssetKeys';
import type { AssetKey } from './AssetKeys';
import { PlayerConfig } from './PlayerConfig';
import { EnemyConfig } from './EnemyConfig';

/** Sumber fisik sebuah aset: file statis atau hasil generate runtime. */
export type AssetSource = 'file' | 'generated';

/** Entri aset yang dimuat dari file statis (image/spritesheet). */
export interface AssetFileEntry
{
    readonly key: AssetKey;
    readonly source: 'file';
    readonly path: string;
    /** Frame di dalam tekstur; dipakai saat aset berubah jadi atlas. */
    readonly frame?: string | number;
    /** Ukuran frame untuk spritesheet. */
    readonly frameWidth?: number;
    readonly frameHeight?: number;
}

/** Entri aset placeholder yang digenerate runtime. */
export interface AssetGeneratedEntry
{
    readonly key: AssetKey;
    readonly source: 'generated';
    /** Jumlah frame di dalam tekstur ini (placeholder sekarang selalu 1). */
    readonly frameCount: 1 | 2;
    /** Frame di dalam tekstur; dipakai saat aset berubah jadi atlas. */
    readonly frame?: string | number;
}

/** Satu frame animasi: tekstur asal + frame opsional. */
export interface AssetAnimationFrame
{
    readonly texture: string;
    readonly frame?: string | number;
}

/** Definisi animasi yang didaftarkan AssetManager. */
export interface AssetAnimation
{
    readonly key: string;
    readonly frames: readonly AssetAnimationFrame[];
    readonly frameRate: number;
    readonly repeat: number;
}

/** Bentuk keseluruhan manifest aset. */
export interface AssetManifestShape
{
    readonly boot: readonly AssetFileEntry[];
    readonly main: readonly AssetFileEntry[];
    readonly placeholders: readonly AssetGeneratedEntry[];
    readonly animations: Readonly<Record<string, AssetAnimation>>;
}

const playerFrameWidth = PlayerConfig.visual.frameWidth;
const playerFrameHeight = PlayerConfig.visual.frameHeight;
const playerFramesPerRow = PlayerConfig.visual.framesPerState;
const explosionFrameWidth = EnemyConfig.explosion.frameWidth;
const explosionFrameHeight = EnemyConfig.explosion.frameHeight;
const explosionFrameCount = EnemyConfig.explosion.frameCount;

const playerRow = (rowIndex: number): AssetAnimationFrame[] =>
    Array.from({ length: playerFramesPerRow }, (_, frameIndex) => ({
        texture: AssetKeys.Player,
        frame: rowIndex * playerFramesPerRow + frameIndex
    }));

const explosionFrames = (): AssetAnimationFrame[] =>
    Array.from({ length: explosionFrameCount }, (_, i) => ({ texture: AssetKeys.EnemyExplosion, frame: i }));

const effectFrames = (texture: AssetKey, frameCount: number): AssetAnimationFrame[] =>
    Array.from({ length: frameCount }, (_, i) => ({ texture, frame: i }));

/**
 * Satu-satunya sumber kebenaran aset ber-key.
 * Saat migrasi ke atlas spritesheet, cukup ubah `source`/`path`/`frame`/`frames`
 * di sini; `AssetKeys` dan seluruh konsumen tidak perlu diubah.
 */
export const AssetManifest = {
    /** Dimuat di scene Boot (aset minimal untuk Preloader). */
    boot: [
        { key: AssetKeys.Background, source: 'file', path: 'assets/bg.png' }
    ],
    /** Dimuat di scene Preloader. */
    main: [
        { key: AssetKeys.Logo, source: 'file', path: 'assets/logo-upscaled.png' },
        { key: AssetKeys.IngameBackground, source: 'file', path: 'assets/bg-ingame.png' },
        { key: AssetKeys.FireballNuke, source: 'file', path: 'assets/fireball-nuke.png' },
        { key: AssetKeys.Player, source: 'file', path: 'assets/spaceship-player.png', frameWidth: playerFrameWidth, frameHeight: playerFrameHeight },
        { key: AssetKeys.Enemy, source: 'file', path: 'assets/enemy-spaceship.png' },
        { key: AssetKeys.EnemyExplosion, source: 'file', path: 'assets/enemy-explode.png', frameWidth: explosionFrameWidth, frameHeight: explosionFrameHeight },
        { key: AssetKeys.UiIngameLeft, source: 'file', path: 'assets/ui-ingame-left.png' },
        { key: AssetKeys.UiIngameRight, source: 'file', path: 'assets/ui-ingame-right.png' },
        { key: AssetKeys.DashFrame, source: 'file', path: 'assets/dash-frame.png' },
        { key: AssetKeys.DashBar, source: 'file', path: 'assets/dash-bar.png' },
        { key: AssetKeys.LifeSlot, source: 'file', path: 'assets/life-slot.png' },
        { key: AssetKeys.LifeBar, source: 'file', path: 'assets/life-bar.png' },
        { key: AssetKeys.ItemSlot, source: 'file', path: 'assets/item-slot.png' },
        { key: AssetKeys.PowerUpIconAtkSpeed, source: 'file', path: 'assets/powerup-icon-atk-speed.png' },
        { key: AssetKeys.PowerUpIconShield, source: 'file', path: 'assets/powerup-icon-shield.png' },
        { key: AssetKeys.PowerUpIconLane, source: 'file', path: 'assets/powerup-icon-lane.png' },
        { key: AssetKeys.PowerUpIconLaser, source: 'file', path: 'assets/powerup-icon-laser.png' },
        { key: AssetKeys.PowerUpIconNuke, source: 'file', path: 'assets/powerup-icon-nuke.png' },
        { key: AssetKeys.PowerUpIconLife, source: 'file', path: 'assets/powerup-icon-life.png' },
        { key: AssetKeys.PowerUpEffectAtkSpeed, source: 'file', path: 'assets/powerup-effect-atk-speed.png', frameWidth: PlayerConfig.visual.effectFrameWidth, frameHeight: PlayerConfig.visual.effectFrameHeight },
        { key: AssetKeys.PowerUpEffectLane, source: 'file', path: 'assets/powerup-effect-lane.png', frameWidth: PlayerConfig.visual.effectFrameWidth, frameHeight: PlayerConfig.visual.effectFrameHeight },
        { key: AssetKeys.PowerUpEffectLife, source: 'file', path: 'assets/powerup-effect-life.png', frameWidth: PlayerConfig.visual.effectFrameWidth, frameHeight: PlayerConfig.visual.effectFrameHeight },
        { key: AssetKeys.PowerUpEffectShield, source: 'file', path: 'assets/powerup-effect-shield.png', frameWidth: PlayerConfig.visual.effectFrameWidth, frameHeight: PlayerConfig.visual.effectFrameHeight }
    ],
    /** Digenerate saat Preloader.create() sebagai placeholder sementara. */
    placeholders: [
        { key: AssetKeys.MachineGunBody, source: 'generated', frameCount: 1 },
        { key: AssetKeys.MachineGunTurret, source: 'generated', frameCount: 1 },
        { key: AssetKeys.SharpshooterBody, source: 'generated', frameCount: 1 },
        { key: AssetKeys.SharpshooterTurret, source: 'generated', frameCount: 1 },
        { key: AssetKeys.MissileCruiserBody, source: 'generated', frameCount: 1 },
        { key: AssetKeys.MissileCruiserTurret, source: 'generated', frameCount: 1 },
        { key: AssetKeys.Missile, source: 'generated', frameCount: 1 },
        { key: AssetKeys.PlayerBullet, source: 'generated', frameCount: 1 },
        { key: AssetKeys.EnemyBullet, source: 'generated', frameCount: 1 }
    ],
    /** Animasi global yang didaftarkan sekali di Preloader. */
    animations: {
        playerIdle: {
            key: 'player-idle',
            frames: playerRow(0),
            frameRate: PlayerConfig.visual.frameRate,
            repeat: -1
        },
        playerLane1: {
            key: 'player-lane-1',
            frames: playerRow(0),
            frameRate: PlayerConfig.visual.frameRate,
            repeat: -1
        },
        playerLane2: {
            key: 'player-lane-2',
            frames: playerRow(1),
            frameRate: PlayerConfig.visual.frameRate,
            repeat: -1
        },
        playerLane3: {
            key: 'player-lane-3',
            frames: playerRow(2),
            frameRate: PlayerConfig.visual.frameRate,
            repeat: -1
        },
        playerLane4: {
            key: 'player-lane-4',
            frames: playerRow(3),
            frameRate: PlayerConfig.visual.frameRate,
            repeat: -1
        },
        playerLane5: {
            key: 'player-lane-5',
            frames: playerRow(4),
            frameRate: PlayerConfig.visual.frameRate,
            repeat: -1
        },
        enemyExplode: {
            key: 'enemy-explode',
            frames: explosionFrames(),
            frameRate: Math.max(1, Math.round((explosionFrameCount * 1000) / EnemyConfig.explosion.durationMs)),
            repeat: 0
        },
        powerupEffectAtkSpeed: {
            key: 'powerup-effect-atk-speed',
            frames: effectFrames(AssetKeys.PowerUpEffectAtkSpeed, PlayerConfig.visual.effectFrames.atkSpeed),
            frameRate: PlayerConfig.visual.effectFrameRate,
            repeat: -1
        },
        powerupEffectLane: {
            key: 'powerup-effect-lane',
            frames: effectFrames(AssetKeys.PowerUpEffectLane, PlayerConfig.visual.effectFrames.lane),
            frameRate: PlayerConfig.visual.effectFrameRate,
            repeat: -1
        },
        powerupEffectLife: {
            key: 'powerup-effect-life',
            frames: effectFrames(AssetKeys.PowerUpEffectLife, PlayerConfig.visual.effectFrames.life),
            frameRate: PlayerConfig.visual.effectFrameRate,
            repeat: -1
        },
        powerupEffectShield: {
            key: 'powerup-effect-shield',
            frames: effectFrames(AssetKeys.PowerUpEffectShield, PlayerConfig.visual.effectFrames.shield),
            frameRate: PlayerConfig.visual.effectFrameRate,
            repeat: -1
        }
    }
} satisfies AssetManifestShape;

/** Kunci animasi yang dipakai entity. */
export const AnimKeys = {
    PlayerIdle: AssetManifest.animations.playerIdle.key,
    PlayerLane1: AssetManifest.animations.playerLane1.key,
    PlayerLane2: AssetManifest.animations.playerLane2.key,
    PlayerLane3: AssetManifest.animations.playerLane3.key,
    PlayerLane4: AssetManifest.animations.playerLane4.key,
    PlayerLane5: AssetManifest.animations.playerLane5.key,
    EnemyExplode: AssetManifest.animations.enemyExplode.key,
    PowerUpEffectAtkSpeed: AssetManifest.animations.powerupEffectAtkSpeed.key,
    PowerUpEffectLane: AssetManifest.animations.powerupEffectLane.key,
    PowerUpEffectLife: AssetManifest.animations.powerupEffectLife.key,
    PowerUpEffectShield: AssetManifest.animations.powerupEffectShield.key
} as const;
