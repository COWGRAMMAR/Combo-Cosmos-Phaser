import { GruntConfig } from '../../config/GruntConfig';
import { LinearMovement } from '../../entities/enemy/patterns/LinearMovement';
import type { GruntSpawnOverrides } from '../../entities/enemy/Grunt';
import { GruntPool } from './GruntPool';
import type { IGruntFormation } from './IGruntFormation';

/** Opsi formasi wall; nilai kosong memakai default config. */
export interface WallFormationOptions
{
    spawnX?: number;
    count?: number;
    spacing?: number;
    moveSpeed?: number;
    moveAngleDeg?: number;
    gruntOverrides?: GruntSpawnOverrides;
}

/**
 * Formasi dinding horizontal: satu baris Grunt muncul bersamaan, sekali per run.
 * Seluruh unit memakai gerak lurus yang sama, jadi satu instance LinearMovement
 * dipakai bersama (instance ini tidak menyimpan state per unit).
 */
export class WallFormation implements IGruntFormation
{
    private readonly pool: GruntPool;
    private readonly movement: LinearMovement;
    private readonly centerX: number;
    private readonly count: number;
    private readonly spacing: number;
    private readonly gruntOverrides?: GruntSpawnOverrides;

    private spawned: boolean = false;

    /** Menyiapkan formasi; opsi bisa menimpa posisi/gerak/jumlah/stat dari config. */
    constructor(pool: GruntPool, options: number | WallFormationOptions = GruntConfig.wall.centerX)
    {
        const opts: WallFormationOptions = typeof options === 'number'
            ? { spawnX: options }
            : options;

        this.pool = pool;
        this.centerX = opts.spawnX ?? GruntConfig.wall.centerX;
        this.count = opts.count ?? GruntConfig.wall.count;
        this.spacing = opts.spacing ?? GruntConfig.wall.spacing;
        this.movement = new LinearMovement(
            opts.moveSpeed ?? GruntConfig.wall.moveSpeed,
            opts.moveAngleDeg ?? GruntConfig.wall.moveAngleDeg
        );
        this.gruntOverrides = opts.gruntOverrides;
    }

    /** True kalau baris sudah dimunculkan. */
    public get finished(): boolean
    {
        return this.spawned;
    }

    /** Memunculkan baris sekali; tidak ada spawn lanjutan. */
    public start(): void
    {
        this.spawned = false;

        this.spawnRow();
        this.spawned = true;
    }

    /** Baris tunggal tidak punya spawn lanjutan, jadi tidak ada yang dihitung per frame. */
    public update(_delta: number): void {}

    /** Memunculkan satu baris Grunt yang terpusat di `centerX`. */
    private spawnRow(): void
    {
        const count = this.count;
        const spacing = this.spacing;
        const startX = this.centerX - ((count - 1) * spacing) / 2;
        const y = -GruntConfig.spawnMargin;

        for (let i = 0; i < count; i++)
        {
            this.pool.spawn(startX + i * spacing, y, this.movement, this.gruntOverrides);
        }
    }
}
