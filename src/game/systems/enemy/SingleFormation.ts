import { GruntConfig } from '../../config/GruntConfig';
import { LinearMovement } from '../../entities/enemy/patterns/LinearMovement';
import type { GruntSpawnOverrides } from '../../entities/enemy/Grunt';
import { GruntPool } from './GruntPool';
import type { IGruntFormation } from './IGruntFormation';

/** Opsi formasi single; nilai kosong memakai default config. */
export interface SingleFormationOptions
{
    spawnX?: number;
    moveSpeed?: number;
    moveAngleDeg?: number;
    gruntOverrides?: GruntSpawnOverrides;
}

/**
 * Pola dasar satu unit: satu Grunt muncul di `single.spawnX` lalu meluncur
 * ke bawah. Pola ini juga dipakai ulang oleh RainFormation.
 */
export class SingleFormation implements IGruntFormation
{
    private readonly pool: GruntPool;
    private readonly movement: LinearMovement;
    private readonly spawnX: number;
    private readonly gruntOverrides?: GruntSpawnOverrides;

    private spawned: boolean = false;

    /** Menyiapkan pola; opsi bisa menimpa posisi/gerak/stat dari config. */
    constructor(pool: GruntPool, options: number | SingleFormationOptions = GruntConfig.single.spawnX)
    {
        const opts: SingleFormationOptions = typeof options === 'number'
            ? { spawnX: options }
            : options;

        this.pool = pool;
        this.spawnX = opts.spawnX ?? GruntConfig.single.spawnX;
        this.movement = new LinearMovement(
            opts.moveSpeed ?? GruntConfig.single.moveSpeed,
            opts.moveAngleDeg ?? GruntConfig.single.moveAngleDeg
        );
        this.gruntOverrides = opts.gruntOverrides;
    }

    /** True kalau unit sudah dimunculkan. */
    public get finished(): boolean
    {
        return this.spawned;
    }

    /** Memunculkan satu unit sekali; tidak ada spawn lanjutan. */
    public start(): void
    {
        this.spawned = false;

        this.pool.spawn(this.spawnX, -GruntConfig.spawnMargin, this.movement, this.gruntOverrides);
        this.spawned = true;
    }

    /** Pola satu unit tidak punya spawn lanjutan, jadi tidak ada yang dihitung per frame. */
    public update(_delta: number): void {}
}
