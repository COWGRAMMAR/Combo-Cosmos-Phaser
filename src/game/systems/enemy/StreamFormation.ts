import { GruntConfig } from '../../config/GruntConfig';
import { LinearMovement } from '../../entities/enemy/patterns/LinearMovement';
import type { GruntSpawnOverrides } from '../../entities/enemy/Grunt';
import { GruntPool } from './GruntPool';
import type { IGruntFormation } from './IGruntFormation';

/** Parameter satu rangkaian Stream; diambil dari blok config Grunt. */
export interface IStreamConfig
{
    readonly count: number;
    readonly spacing: number;
    readonly streamDelayMs: number;
    readonly spawnX: number;
    readonly moveSpeed: number;
    readonly moveAngleDeg: number;
}

/** Opsi formasi stream; nilai kosong memakai default config. */
export interface StreamFormationOptions extends Partial<IStreamConfig>
{
    gruntOverrides?: GruntSpawnOverrides;
}

/**
 * Formasi garis vertikal: Grunt muncul satu per satu dalam satu kolom,
 * sekali per run. Seluruh unit memakai gerak lurus yang sama, jadi satu
 * instance LinearMovement dipakai bersama (instance ini tidak menyimpan
 * state per unit).
 */
export class StreamFormation implements IGruntFormation
{
    private readonly pool: GruntPool;
    private readonly count: number;
    private readonly spacing: number;
    private readonly streamDelayMs: number;
    private readonly movement: LinearMovement;
    private readonly spawnX: number;
    private readonly gruntOverrides?: GruntSpawnOverrides;

    private spawned: number = 0;
    private spawnRemainingMs: number = 0;

    /** Menyiapkan formasi; opsi bisa menimpa posisi/gerak/jumlah/stat dari config. */
    constructor(pool: GruntPool, config: IStreamConfig | StreamFormationOptions = GruntConfig.stream, spawnX?: number)
    {
        const opts = config as StreamFormationOptions;
        const base = GruntConfig.stream;

        this.pool = pool;
        this.count = opts.count ?? base.count;
        this.spacing = opts.spacing ?? base.spacing;
        this.streamDelayMs = opts.streamDelayMs ?? base.streamDelayMs;
        this.spawnX = spawnX ?? opts.spawnX ?? base.spawnX;
        this.movement = new LinearMovement(opts.moveSpeed ?? base.moveSpeed, opts.moveAngleDeg ?? base.moveAngleDeg);
        this.gruntOverrides = opts.gruntOverrides;
    }

    /** True kalau seluruh unit satu kolom sudah dimunculkan. */
    public get finished(): boolean
    {
        return this.spawned >= this.count;
    }

    /** Memulai kolom baru dan langsung memunculkan unit pertama. */
    public start(): void
    {
        this.spawned = 0;
        this.spawnRemainingMs = 0;

        this.update(0);
    }

    /** Menghitung mundur jeda spawn; tidak mengalokasikan objek per frame. */
    public update(delta: number): void
    {
        if (this.spawned >= this.count)
        {
            return;
        }

        this.spawnRemainingMs -= delta;

        if (this.spawnRemainingMs > 0)
        {
            return;
        }

        this.spawnUnit();
        this.spawned += 1;

        this.spawnRemainingMs = this.streamDelayMs;
    }

    /** Memunculkan satu unit pada kolom vertikal di `spawnX`. */
    private spawnUnit(): void
    {
        const y = -GruntConfig.spawnMargin - this.spawned * this.spacing;

        this.pool.spawn(this.spawnX, y, this.movement, this.gruntOverrides);
    }
}
