import type * as Phaser from 'phaser';
import { GameEvents } from '../config/GameEvents';
import type { VolumeType } from '../config/SettingsConfig';
import { SettingsManager, type VolumeChangedPayload } from './SettingsManager';

let cachedManager: SoundManager | undefined;

/**
 * Satu tempat yang menerapkan volume tersimpan ke sound manager Phaser.
 * Menyimpan data bukan tanggung jawab kelas ini; itu ada di SettingsManager.
 */
export class SoundManager
{
    private sound?: Phaser.Sound.BaseSoundManager;

    private constructor()
    {
    }

    /** Mengambil instance tunggal, membuatnya kalau belum ada. */
    public static getInstance(): SoundManager
    {
        if (cachedManager === undefined)
        {
            cachedManager = new SoundManager();
        }

        return cachedManager;
    }

    /** Menyimpan sound manager game dan menerapkan volume awal dari store. */
    public attach(game: Phaser.Game, sound: Phaser.Sound.BaseSoundManager): void
    {
        this.sound = sound;
        this.apply('master', SettingsManager.getInstance().getVolume('master'));
        game.events.on(GameEvents.VOLUME_CHANGED, this.handleVolumeChanged, this);
    }

    /** Menerapkan satu volume ke Phaser, dipakai juga untuk pratinjau slider. */
    public apply(type: VolumeType, pct: number): void
    {
        // shortcut: hanya Master yang punya efek global; music/sfx menunggu suara yang diputar terpisah.
        if (type === 'master' && this.sound)
        {
            this.sound.volume = pct / 100;
        }
    }

    /** Menerapkan ulang volume setiap store mengumumkan perubahan. */
    private handleVolumeChanged(payload: VolumeChangedPayload): void
    {
        this.apply(payload.type, payload.pct);
    }
}
