import { WaveConfig } from '../../config/WaveConfig';
import { GRUNT_SPAWN_PRESETS } from '../../config/enemy/EnemySpawnPresets';
import { GameEvents } from '../../config/GameEvents';
import type { EnemyManager } from './EnemyManager';
import type { EnemySpawnPackage } from './SpawnManager';
import { SpawnManager } from './SpawnManager';

/** State wave runtime. */
export type WaveState = 'intermission' | 'active' | 'wave_clear';

/** Callback opsional untuk menghubungkan WaveManager ke sistem lain tanpa coupling balik. */
export interface WaveManagerCallbacks
{
    /** Dipanggil saat wave aktif dimulai (setelah state masuk active). */
    onWaveStart?: (wave: number) => void;
    /** Dipanggil saat wave clear terdeteksi, sebelum nomor wave dinaikkan/emit event. */
    onWaveClear?: (clearedWave: number, nextWave: number) => void;
    /** Emitter event game (Phaser.Events.EventEmitter) untuk WAVE_CLEARED. */
    events?: { emit: (event: string, ...args: unknown[]) => boolean };
}

/**
 * Mengatur progresi wave tak terhingga.
 * Satu wave = intermission -> active (spawn) -> wave_clear.
 * Wave clear terjadi sekali saat spawn selesai dan tidak ada musuh aktif di arena.
 */
export class WaveManager
{
    private readonly enemyManager: EnemyManager;
    private readonly gruntChannel: SpawnManager;
    private readonly tier2Channel: SpawnManager;
    private readonly callbacks: WaveManagerCallbacks;

    private state: WaveState = 'intermission';
    private wave: number = WaveConfig.startWave;
    private timerMs: number = WaveConfig.intermissionMs;
    private paused: boolean = false;
    private tier2Started: boolean = false;

    /** Membuat WaveManager dengan 2 channel spawn (Grunt dan Tier 2). */
    constructor(enemyManager: EnemyManager, callbacks: WaveManagerCallbacks = {})
    {
        this.enemyManager = enemyManager;
        this.gruntChannel = new SpawnManager(enemyManager);
        this.tier2Channel = new SpawnManager(enemyManager);
        this.callbacks = callbacks;
    }

    /** Memulai wave dari awal (atau nomor tertentu). */
    public start(startWave: number = WaveConfig.startWave): void
    {
        this.stopChannels();
        this.wave = Math.max(1, Math.floor(startWave));
        this.state = 'intermission';
        this.timerMs = WaveConfig.intermissionMs;
        this.paused = false;
        this.tier2Started = false;
    }

    /** Mulai langsung dari wave tertentu tanpa memutar wave sebelumnya (untuk Continue). */
    public startAt(wave: number): void
    {
        this.start(wave);
    }

    /** Memajukan state wave. deltaMs dalam milidetik. */
    public update(deltaMs: number): void
    {
        if (this.paused)
        {
            return;
        }

        const stepMs = deltaMs > 0 ? deltaMs : 0;

        switch (this.state)
        {
            case 'intermission':
                this.updateIntermission(stepMs);
                break;
            case 'active':
                this.updateActive(stepMs);
                break;
            case 'wave_clear':
                this.updateWaveClear(stepMs);
                break;
            default:
                break;
        }
    }

    /** Menghentikan wave dan kedua channel spawn. */
    public stop(): void
    {
        this.stopChannels();
        this.paused = true;
    }

    /** Reset ke kondisi awal (wave 1, intermission). */
    public reset(): void
    {
        this.start(WaveConfig.startWave);
    }

    /** Membekukan progres wave. */
    public pause(): void
    {
        this.paused = true;
    }

    /** Melanjutkan progres wave. */
    public resume(): void
    {
        this.paused = false;
    }

    /** State wave saat ini. */
    public getState(): WaveState
    {
        return this.state;
    }

    /** Nomor wave saat ini/yang akan dimulai. */
    public getWave(): number
    {
        return this.wave;
    }

    /** Alias nomor wave saat ini (1-based). */
    public getCurrentWave(): number
    {
        return this.wave;
    }

    /** Sisa countdown intermission (detik, dibulatkan ke atas). */
    public getCountdownSec(): number
    {
        if (this.state !== 'intermission')
        {
            return 0;
        }

        return Math.max(0, Math.ceil(this.timerMs / 1000));
    }

    /** Apakah wave manager sedang dibekukan. */
    public isPaused(): boolean
    {
        return this.paused;
    }

    private updateIntermission(deltaMs: number): void
    {
        this.timerMs -= deltaMs;

        if (this.timerMs <= 0)
        {
            this.beginActiveWave();
        }
    }

    private updateActive(deltaMs: number): void
    {
        this.gruntChannel.update(deltaMs);

        if (this.tier2Started)
        {
            this.tier2Channel.update(deltaMs);
        }

        const spawnDone = this.gruntChannel.isFinished()
            && (!this.tier2Started || this.tier2Channel.isFinished());
        const arenaClear = this.enemyManager.getActiveEnemyCount() <= 0;

        if (spawnDone && arenaClear)
        {
            // Wave clear: bonus/aksi clear dulu, lalu naikkan wave, baru emit event.
            // Musuh/peluru sisa: spawn channel sudah berhenti saat durasi habis; clear
            // baru terjadi setelah arena kosong, jadi tidak ada musuh aktif tersisa.
            const clearedWave = this.wave;
            const nextWave = clearedWave + 1;

            this.callbacks.onWaveClear?.(clearedWave, nextWave);
            this.wave = nextWave;
            this.state = 'wave_clear';
            this.timerMs = WaveConfig.clearMs;
            this.tier2Started = false;
            this.stopChannels();
            this.callbacks.events?.emit(GameEvents.WAVE_CLEARED, { clearedWave, nextWave });
        }
    }

    private updateWaveClear(deltaMs: number): void
    {
        this.timerMs -= deltaMs;

        if (this.timerMs <= 0)
        {
            this.state = 'intermission';
            this.timerMs = WaveConfig.intermissionMs;
            this.tier2Started = false;
        }
    }

    private beginActiveWave(): void
    {
        this.state = 'active';
        this.timerMs = 0;
        this.tier2Started = false;
        this.callbacks.onWaveStart?.(this.wave);

        const durationSec = this.lerpByWave(this.wave, WaveConfig.durationSec.start, WaveConfig.durationSec.cap);
        const gruntMin = this.lerpByWave(this.wave, WaveConfig.gruntIntervalSec.startMin, WaveConfig.gruntIntervalSec.capMin);
        const gruntMax = this.lerpByWave(this.wave, WaveConfig.gruntIntervalSec.startMax, WaveConfig.gruntIntervalSec.capMax);

        this.gruntChannel.startSession({
            durationSec,
            minIntervalSec: gruntMin,
            maxIntervalSec: gruntMax,
            packages: GRUNT_SPAWN_PRESETS as EnemySpawnPackage[]
        });

        if (this.wave >= WaveConfig.tier2StartWave)
        {
            const t2Min = this.lerpByTier2Wave(this.wave, WaveConfig.tier2IntervalSec.startMin, WaveConfig.tier2IntervalSec.capMin);
            const t2Max = this.lerpByTier2Wave(this.wave, WaveConfig.tier2IntervalSec.startMax, WaveConfig.tier2IntervalSec.capMax);

            this.tier2Channel.startSession({
                durationSec,
                minIntervalSec: t2Min,
                maxIntervalSec: t2Max,
                packages: this.buildTier2Packages(this.wave)
            });
            this.tier2Started = true;
        }
        else
        {
            this.tier2Channel.stopSession();
        }
    }

    private buildTier2Packages(wave: number): EnemySpawnPackage[]
    {
        const t = this.getTier2Progress(wave);
        const mg = WaveConfig.tier2Spread.machineGun;
        const ss = WaveConfig.tier2Spread.sharpshooter;
        const mc = WaveConfig.tier2Spread.missileCruiser;

        return [
            {
                kind: 'machineGun',
                weight: this.lerp(mg.start.spread1, mg.cap.spread1, t),
                params: { bulletsPerWave: 1, burstDurationMs: 900 }
            },
            {
                kind: 'machineGun',
                weight: this.lerp(mg.start.spread3, mg.cap.spread3, t),
                params: { bulletsPerWave: 3, burstDurationMs: 900 }
            },
            {
                kind: 'machineGun',
                weight: this.lerp(mg.start.spread5, mg.cap.spread5, t),
                params: { bulletsPerWave: 5, burstDurationMs: 900 }
            },
            {
                kind: 'sharpshooter',
                weight: this.lerp(ss.start.spread1, ss.cap.spread1, t),
                params: { bulletsPerVolley: 1 }
            },
            {
                kind: 'sharpshooter',
                weight: this.lerp(ss.start.spread3, ss.cap.spread3, t),
                params: { bulletsPerVolley: 3 }
            },
            {
                kind: 'missileCruiser',
                weight: this.lerp(mc.start.spread1, mc.cap.spread1, t),
                params: { missilesPerSalvo: 1, burstDurationMs: 250 }
            },
            {
                kind: 'missileCruiser',
                weight: this.lerp(mc.start.spread3, mc.cap.spread3, t),
                params: { missilesPerSalvo: 3, burstDurationMs: 250 }
            },
            {
                kind: 'missileCruiser',
                weight: this.lerp(mc.start.spread5, mc.cap.spread5, t),
                params: { missilesPerSalvo: 5, burstDurationMs: 250 }
            }
        ];
    }

    private lerpByWave(wave: number, start: number, cap: number): number
    {
        const t = this.getWaveProgress(wave);
        return this.lerp(start, cap, t);
    }

    private lerpByTier2Wave(wave: number, start: number, cap: number): number
    {
        const t = this.getTier2Progress(wave);
        return this.lerp(start, cap, t);
    }

    private getWaveProgress(wave: number): number
    {
        const capWave = WaveConfig.capWave;
        if (capWave <= 1)
        {
            return 1;
        }

        const clampedWave = Math.max(1, Math.min(wave, capWave));
        return (clampedWave - 1) / (capWave - 1);
    }

    private getTier2Progress(wave: number): number
    {
        const startWave = WaveConfig.tier2StartWave;
        const capWave = WaveConfig.capWave;
        if (capWave <= startWave)
        {
            return 1;
        }

        const clampedWave = Math.max(startWave, Math.min(wave, capWave));
        return (clampedWave - startWave) / (capWave - startWave);
    }

    private lerp(start: number, end: number, t: number): number
    {
        return start + (end - start) * t;
    }

    private stopChannels(): void
    {
        this.gruntChannel.stopSession();
        this.tier2Channel.stopSession();
    }
}
