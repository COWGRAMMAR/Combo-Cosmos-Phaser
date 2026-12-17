import * as Phaser from 'phaser';
import type { AudioKey } from '../config/AssetKeys';
import { AudioConfig } from '../config/AudioConfig';
import { GameEvents } from '../config/GameEvents';
import type { VolumeType } from '../config/SettingsConfig';
import { SettingsManager, type VolumeChangedPayload } from './SettingsManager';

/** Sound instance Phaser yang mengekspos kontrol volume (WebAudio/HTML5/NoAudio). */
type ManagedSound = Phaser.Sound.BaseSound & {
    volume: number;
    setVolume(value: number): unknown;
};

let cachedManager: SoundManager | undefined;

/**
 * Pusat kendali audio game: mengelola volume master/music/sfx, pemutaran BGM,
 * loop SFX, throttling anti-clipping, ducking (pause/nuke), dan unlock autoplay.
 */
export class SoundManager
{
    private game?: Phaser.Game;
    private sound?: Phaser.Sound.BaseSoundManager;

    private masterPct: number = 100;
    private musicVolume: number = 1;
    private sfxVolume: number = 1;

    private pauseDuckRatio: number = 1;
    private nukeDuckRatio: number = 1;

    private desiredMusicKey: AudioKey | null = null;
    private currentMusicKey: AudioKey | null = null;
    private currentMusic: ManagedSound | null = null;
    private unlockListenerBound: boolean = false;

    private readonly activeLoops = new Map<AudioKey, ManagedSound>();
    private readonly lastSfxTime = new Map<AudioKey, number>();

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

    /** Menyimpan sound manager game dan menerapkan seluruh volume awal dari store. */
    public attach(game: Phaser.Game, sound: Phaser.Sound.BaseSoundManager): void
    {
        this.game = game;
        this.sound = sound;

        const settings = SettingsManager.getInstance();
        this.apply('master', settings.getVolume('master'));
        this.apply('music', settings.getVolume('music'));
        this.apply('sfx', settings.getVolume('sfx'));

        game.events.off(GameEvents.VOLUME_CHANGED, this.handleVolumeChanged, this);
        game.events.on(GameEvents.VOLUME_CHANGED, this.handleVolumeChanged, this);
    }

    /** Menerapkan satu channel volume ke Phaser secara real-time, dipakai juga untuk pratinjau slider. */
    public apply(type: VolumeType, pct: number): void
    {
        const clamped = Math.max(0, Math.min(100, Math.round(pct)));
        const normalized = clamped / 100;

        if (type === 'master')
        {
            this.masterPct = clamped;
            if (this.sound)
            {
                this.sound.volume = normalized;
            }
            return;
        }

        if (type === 'music')
        {
            this.musicVolume = normalized;
            this.updateCurrentMusicVolume();
            return;
        }

        this.sfxVolume = normalized;
        this.updateActiveLoopsVolume();
    }

    /** Memutar BGM secara loop; mengabaikan pemanggilan ulang jika track yang sama sudah berjalan. */
    public playMusic(key: AudioKey): void
    {
        this.desiredMusicKey = key;

        if (!this.sound || !this.game)
        {
            return;
        }

        if (this.currentMusicKey === key && this.currentMusic)
        {
            if (this.currentMusic.isPaused)
            {
                this.currentMusic.resume();
            }
            else if (!this.currentMusic.isPlaying && !this.sound.locked)
            {
                this.currentMusic.play();
            }
            this.updateCurrentMusicVolume();
            return;
        }

        this.stopCurrentMusicInstance();

        if (!this.game.cache.audio.exists(key))
        {
            return;
        }

        if (this.sound.locked)
        {
            this.ensureUnlockListener();
            return;
        }

        this.startMusicInstance(key);
    }

    /** Menghentikan BGM yang sedang aktif beserta target musik tertunda. */
    public stopMusic(): void
    {
        this.desiredMusicKey = null;
        this.stopCurrentMusicInstance();
    }

    /** Mengatur pengali ducking BGM saat game pause/resume (1 = normal). */
    public setPauseDuck(ratio: number): void
    {
        this.pauseDuckRatio = Math.max(0, Math.min(1, ratio));
        this.updateCurrentMusicVolume();
    }

    /** Mengatur pengali ducking BGM saat efek nuke aktif (1 = normal). */
    public setNukeDuck(ratio: number): void
    {
        this.nukeDuckRatio = Math.max(0, Math.min(1, ratio));
        this.updateCurrentMusicVolume();
    }

    /** Memutar SFX satu kali dengan throttle anti-clipping dan skala volume SFX. */
    public playSfx(key: AudioKey): void
    {
        if (!this.sound || !this.game || !this.game.cache.audio.exists(key))
        {
            return;
        }

        if (this.masterPct <= 0 || this.sfxVolume <= 0)
        {
            return;
        }

        const throttleMs = AudioConfig.sfxThrottleMs[key] ?? 0;

        if (throttleMs > 0)
        {
            const now = performance.now();
            const last = this.lastSfxTime.get(key) ?? -Infinity;

            if (now - last < throttleMs)
            {
                return;
            }

            this.lastSfxTime.set(key, now);
        }

        this.sound.play(key, { volume: this.computeSfxVolume(key) });
    }

    /** Menghentikan seluruh instance suara dengan key tertentu (mis. jingle GameOver). */
    public stopSfx(key: AudioKey): void
    {
        if (!this.sound)
        {
            return;
        }

        this.stopLoopSfx(key);
        this.sound.stopByKey(key);
    }

    /** Memulai SFX loop (mis. beam laser); menggantikan loop lama dengan key yang sama bila ada. */
    public startLoopSfx(key: AudioKey): void
    {
        if (!this.sound || !this.game || !this.game.cache.audio.exists(key))
        {
            return;
        }

        this.stopLoopSfx(key);

        const sound = this.sound.add(key, {
            loop: true,
            volume: this.computeSfxVolume(key)
        }) as ManagedSound;

        sound.play();
        this.activeLoops.set(key, sound);
    }

    /** Menghentikan dan melepas SFX loop tertentu. */
    public stopLoopSfx(key: AudioKey): void
    {
        const sound = this.activeLoops.get(key);

        if (!sound)
        {
            return;
        }

        this.activeLoops.delete(key);
        sound.stop();
        sound.destroy();
    }

    /** Menjeda SFX loop tertentu bila sedang berjalan. */
    public pauseLoopSfx(key: AudioKey): void
    {
        const sound = this.activeLoops.get(key);

        if (sound && sound.isPlaying)
        {
            sound.pause();
        }
    }

    /** Melanjutkan SFX loop tertentu bila sedang dijeda. */
    public resumeLoopSfx(key: AudioKey): void
    {
        const sound = this.activeLoops.get(key);

        if (sound && sound.isPaused)
        {
            sound.setVolume(this.computeSfxVolume(key));
            sound.resume();
        }
    }

    /** Menghentikan dan membersihkan seluruh SFX loop aktif (mis. saat keluar dari Game). */
    public stopAllLoopSfx(): void
    {
        for (const sound of this.activeLoops.values())
        {
            sound.stop();
            sound.destroy();
        }

        this.activeLoops.clear();
    }

    /** Membuat dan memutar instance BGM baru. */
    private startMusicInstance(key: AudioKey): void
    {
        if (!this.sound || !this.game || !this.game.cache.audio.exists(key))
        {
            return;
        }

        const music = this.sound.add(key, {
            loop: true,
            volume: this.computeMusicVolume(key)
        }) as ManagedSound;

        music.play();
        this.currentMusic = music;
        this.currentMusicKey = key;
    }

    /** Menghentikan instance BGM saat ini tanpa menghapus desiredMusicKey. */
    private stopCurrentMusicInstance(): void
    {
        if (this.currentMusic)
        {
            this.currentMusic.stop();
            this.currentMusic.destroy();
            this.currentMusic = null;
        }

        this.currentMusicKey = null;
    }

    /** Memastikan BGM tertunda langsung menyala begitu audio context terbuka dari lock browser. */
    private ensureUnlockListener(): void
    {
        if (!this.sound || this.unlockListenerBound)
        {
            return;
        }

        this.unlockListenerBound = true;
        this.sound.once(Phaser.Sound.Events.UNLOCKED, () => {
            this.unlockListenerBound = false;

            if (this.desiredMusicKey && this.currentMusicKey !== this.desiredMusicKey)
            {
                this.startMusicInstance(this.desiredMusicKey);
            }
        });
    }

    /** Menghitung volume akhir BGM berdasarkan baseVolume, slider music, dan ducking. */
    private computeMusicVolume(key: AudioKey): number
    {
        return AudioConfig.baseVolume[key] * this.musicVolume * this.pauseDuckRatio * this.nukeDuckRatio;
    }

    /** Menghitung volume akhir SFX berdasarkan baseVolume dan slider sfx. */
    private computeSfxVolume(key: AudioKey): number
    {
        return AudioConfig.baseVolume[key] * this.sfxVolume;
    }

    /** Memperbarui volume BGM aktif setiap slider music atau ducking berubah. */
    private updateCurrentMusicVolume(): void
    {
        if (!this.currentMusic || !this.currentMusicKey)
        {
            return;
        }

        this.currentMusic.setVolume(this.computeMusicVolume(this.currentMusicKey));
    }

    /** Memperbarui volume seluruh SFX loop aktif saat slider sfx digeser. */
    private updateActiveLoopsVolume(): void
    {
        for (const [key, sound] of this.activeLoops)
        {
            sound.setVolume(this.computeSfxVolume(key));
        }
    }

    /** Menerapkan ulang volume setiap store mengumumkan perubahan. */
    private handleVolumeChanged(payload: VolumeChangedPayload): void
    {
        this.apply(payload.type, payload.pct);
    }
}
