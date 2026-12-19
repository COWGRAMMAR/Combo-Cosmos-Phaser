import { AudioKeys, type AudioKey } from './AssetKeys';

/** Kategori channel volume untuk pemisahan slider Music dan SFX. */
export type AudioChannel = 'music' | 'sfx';

/**
 * Data murni konfigurasi audio: pemetaan channel, keseimbangan volume dasar,
 * jeda anti-clipping (throttle) per SFX, dan rasio ducking BGM saat pause.
 */
export const AudioConfig = {
    /** Pengelompokan tiap aset ke channel music atau sfx. */
    channel: {
        [AudioKeys.PlayerShoot]: 'sfx',
        [AudioKeys.PlayerHit]: 'sfx',
        [AudioKeys.PlayerDeath]: 'sfx',
        [AudioKeys.PlayerDash]: 'sfx',
        [AudioKeys.EnemyHit]: 'sfx',
        [AudioKeys.EnemyExplode]: 'sfx',
        [AudioKeys.EnemyShoot]: 'sfx',
        [AudioKeys.Enemy2MachineGunShoot]: 'sfx',
        [AudioKeys.Enemy2MissileCruiserShoot]: 'sfx',
        [AudioKeys.Enemy2SharpshooterShoot]: 'sfx',
        [AudioKeys.PowerUpPickup]: 'sfx',
        [AudioKeys.DeployAtkSpeed]: 'sfx',
        [AudioKeys.DeployHeal]: 'sfx',
        [AudioKeys.DeployLane]: 'sfx',
        [AudioKeys.DeployLaser]: 'sfx',
        [AudioKeys.DeployNuke]: 'sfx',
        [AudioKeys.DeployShield]: 'sfx',
        [AudioKeys.ButtonHover]: 'sfx',
        [AudioKeys.ButtonClick]: 'sfx',
        [AudioKeys.GameOver]: 'sfx',
        [AudioKeys.InGameTheme]: 'music',
        [AudioKeys.MainMenuTheme]: 'music'
    } satisfies Record<AudioKey, AudioChannel>,

    /** Volume dasar relatif per key (0..1) untuk keseimbangan mixing. */
    baseVolume: {
        [AudioKeys.PlayerShoot]: 0.35,
        [AudioKeys.PlayerHit]: 0.85,
        [AudioKeys.PlayerDeath]: 0.9,
        [AudioKeys.PlayerDash]: 0.7,
        [AudioKeys.EnemyHit]: 0.35,
        [AudioKeys.EnemyExplode]: 0.55,
        [AudioKeys.EnemyShoot]: 0.4,
        [AudioKeys.Enemy2MachineGunShoot]: 0.45,
        [AudioKeys.Enemy2MissileCruiserShoot]: 0.55,
        [AudioKeys.Enemy2SharpshooterShoot]: 0.65,
        [AudioKeys.PowerUpPickup]: 0.75,
        [AudioKeys.DeployAtkSpeed]: 0.8,
        [AudioKeys.DeployHeal]: 0.8,
        [AudioKeys.DeployLane]: 0.8,
        [AudioKeys.DeployLaser]: 0.65,
        [AudioKeys.DeployNuke]: 0.9,
        [AudioKeys.DeployShield]: 0.8,
        [AudioKeys.ButtonHover]: 0.45,
        [AudioKeys.ButtonClick]: 0.7,
        [AudioKeys.GameOver]: 0.85,
        [AudioKeys.InGameTheme]: 0.55,
        [AudioKeys.MainMenuTheme]: 0.6
    } satisfies Record<AudioKey, number>,

    /** Jeda minimum antar pemutaran (ms) untuk SFX berfrekuensi tinggi agar tidak clipping. */
    sfxThrottleMs: {
        [AudioKeys.PlayerShoot]: 45,
        [AudioKeys.EnemyHit]: 50,
        [AudioKeys.EnemyExplode]: 60,
        [AudioKeys.EnemyShoot]: 70,
        [AudioKeys.Enemy2MachineGunShoot]: 60,
        [AudioKeys.Enemy2MissileCruiserShoot]: 80,
        [AudioKeys.Enemy2SharpshooterShoot]: 80,
        [AudioKeys.ButtonHover]: 40
    } as Partial<Record<AudioKey, number>>,

    /** Rasio volume BGM saat game dalam status Pause. */
    pauseDuckRatio: 0.35
} as const;
