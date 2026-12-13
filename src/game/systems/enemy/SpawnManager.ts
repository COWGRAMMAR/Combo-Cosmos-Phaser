import type { EnemyManager, GruntSpawnParams, MachineGunSpawnParams, MissileCruiserSpawnParams, SharpshooterSpawnParams } from './EnemyManager';

/** Jenis enemy yang bisa dipilih oleh paket spawn. */
export type SpawnEnemyKind = 'grunt' | 'machineGun' | 'sharpshooter' | 'missileCruiser';

/**
 * Satu paket spawn = 1 definisi enemy (1 varian + param).
 * `weight` opsional untuk peluang terpilih (default 1).
 */
export type EnemySpawnPackage =
    | { kind: 'grunt'; params?: GruntSpawnParams; weight?: number }
    | { kind: 'machineGun'; params?: MachineGunSpawnParams; weight?: number }
    | { kind: 'sharpshooter'; params?: SharpshooterSpawnParams; weight?: number }
    | { kind: 'missileCruiser'; params?: MissileCruiserSpawnParams; weight?: number };

/** Konfigurasi satu sesi spawn (1 channel). */
export interface SpawnSessionConfig
{
    /** Lama sesi spawn (detik). Hanya mengatur produksi spawn. */
    durationSec: number;
    /** Batas bawah jeda acak antar spawn (detik). */
    minIntervalSec: number;
    /** Batas atas jeda acak antar spawn (detik). */
    maxIntervalSec: number;
    /** Daftar paket enemy yang bisa dipilih tiap tick. */
    packages: EnemySpawnPackage[];
    /** Dipanggil sekali saat sesi selesai normal (durasi habis). */
    onFinished?: () => void;
}

/**
 * Simulator satu sesi spawn (1 channel).
 * WaveManager dapat menjalankan 2 instance untuk channel Grunt dan Tier 2.
 */
export class SpawnManager
{
    private readonly enemyManager: EnemyManager;

    private config?: SpawnSessionConfig;
    private running: boolean = false;
    private finished: boolean = false;
    private remainingSec: number = 0;
    private spawnAccumulatorMs: number = 0;
    private nextIntervalMs: number = 0;
    private totalWeight: number = 0;

    /** Membuat SpawnManager dengan EnemyManager sebagai eksekutor spawn. */
    constructor(enemyManager: EnemyManager)
    {
        this.enemyManager = enemyManager;
    }

    /** Memulai sesi baru; sesi lama dihentikan. Spawn pertama langsung terjadi. */
    public startSession(config: SpawnSessionConfig): void
    {
        this.stopInternal();

        if (config.packages.length <= 0)
        {
            return;
        }

        const minIntervalSec = Math.max(0, config.minIntervalSec);
        const maxIntervalSec = Math.max(minIntervalSec, config.maxIntervalSec);
        this.config = {
            ...config,
            minIntervalSec,
            maxIntervalSec,
            durationSec: Math.max(0, config.durationSec)
        };

        this.totalWeight = 0;
        for (let i = 0; i < this.config.packages.length; i++)
        {
            const weight = this.config.packages[i].weight ?? 1;
            this.totalWeight += weight > 0 ? weight : 0;
        }

        if (this.totalWeight <= 0)
        {
            this.config = undefined;
            return;
        }

        this.running = true;
        this.finished = false;
        this.remainingSec = this.config.durationSec;
        this.spawnAccumulatorMs = 0;

        this.spawnOne();
        this.nextIntervalMs = this.rollIntervalMs();

        if (this.remainingSec <= 0)
        {
            this.finish();
        }
    }

    /** Memajukan timer sesi/spawn. deltaMs dalam milidetik. */
    public update(deltaMs: number): void
    {
        if (!this.running || !this.config)
        {
            return;
        }

        const stepMs = deltaMs > 0 ? deltaMs : 0;
        this.remainingSec -= stepMs / 1000;
        this.spawnAccumulatorMs += stepMs;

        // Guard interval 0 agar tidak loop tak berujung.
        if (this.nextIntervalMs <= 0)
        {
            this.nextIntervalMs = 1;
        }

        while (this.running && this.spawnAccumulatorMs >= this.nextIntervalMs)
        {
            if (this.remainingSec <= 0)
            {
                break;
            }

            this.spawnAccumulatorMs -= this.nextIntervalMs;
            this.spawnOne();
            this.nextIntervalMs = this.rollIntervalMs();
            if (this.nextIntervalMs <= 0)
            {
                this.nextIntervalMs = 1;
            }
        }

        if (this.remainingSec <= 0 && this.running)
        {
            this.finish();
        }
    }

    /** Menghentikan sesi paksa. Tidak menghapus enemy yang sudah ada. */
    public stopSession(): void
    {
        this.stopInternal();
    }

    /** True jika sesi spawn masih berjalan. */
    public isRunning(): boolean
    {
        return this.running;
    }

    /** True jika sesi spawn selesai normal karena durasi habis. */
    public isFinished(): boolean
    {
        return this.finished;
    }

    /** Sisa durasi sesi (detik). */
    public getRemainingSec(): number
    {
        return this.remainingSec > 0 ? this.remainingSec : 0;
    }

    private stopInternal(): void
    {
        this.running = false;
        this.finished = false;
        this.remainingSec = 0;
        this.spawnAccumulatorMs = 0;
        this.nextIntervalMs = 0;
        this.totalWeight = 0;
        this.config = undefined;
    }

    private finish(): void
    {
        const callback = this.config?.onFinished;
        this.running = false;
        this.finished = true;
        this.remainingSec = 0;
        callback?.();
    }

    private rollIntervalMs(): number
    {
        const config = this.config;
        if (!config)
        {
            return 0;
        }

        const minMs = config.minIntervalSec * 1000;
        const maxMs = config.maxIntervalSec * 1000;
        if (maxMs <= minMs)
        {
            return minMs;
        }

        return minMs + Math.random() * (maxMs - minMs);
    }

    private spawnOne(): void
    {
        const config = this.config;
        if (!config || config.packages.length === 0 || this.totalWeight <= 0)
        {
            return;
        }

        const picked = this.pickPackage(config.packages);
        if (!picked)
        {
            return;
        }

        switch (picked.kind)
        {
            case 'grunt':
                this.enemyManager.spawnGrunt(picked.params);
                break;
            case 'machineGun':
                this.enemyManager.spawnMachineGun(picked.params);
                break;
            case 'sharpshooter':
                this.enemyManager.spawnSharpshooter(picked.params);
                break;
            case 'missileCruiser':
                this.enemyManager.spawnMissileCruiser(picked.params);
                break;
            default:
                break;
        }
    }

    private pickPackage(packages: EnemySpawnPackage[]): EnemySpawnPackage | undefined
    {
        let roll = Math.random() * this.totalWeight;

        for (let i = 0; i < packages.length; i++)
        {
            const pkg = packages[i];
            const weight = pkg.weight ?? 1;
            const safeWeight = weight > 0 ? weight : 0;
            if (safeWeight <= 0)
            {
                continue;
            }

            roll -= safeWeight;
            if (roll <= 0)
            {
                return pkg;
            }
        }

        return packages[packages.length - 1];
    }
}
