import * as Phaser from 'phaser';
import { AssetKeys } from '../../config/AssetKeys';
import { Tier2MovementConfig } from '../../config/Tier2MovementConfig';
import { MachineGun } from '../../entities/enemy/MachineGun';
import { MissileCruiser } from '../../entities/enemy/MissileCruiser';
import { Sharpshooter } from '../../entities/enemy/Sharpshooter';
import type { Tier2Enemy } from '../../entities/enemy/Tier2Enemy';
import { AnchoringNodeManager } from '../../entities/enemy/movement/AnchoringNodeManager';
import type { IEnemyBulletSpawner } from '../../types/IEnemyBulletSpawner';
import type { IHomingMissileSpawner } from '../../types/IHomingMissileSpawner';
import type { ITargetPosition } from '../../types/ITargetPosition';
import type { Tier2EnemyType } from '../../types/Tier2EnemyType';
import { AssetManager } from '../AssetManager';

/**
 * Pemilik seluruh unit Tier 2: pool per jenis, node anchoring bersama, dan
 * daftar unit aktif untuk debug.
 *
 * Semua instance dibuat sekali saat konstruksi dan didaftarkan ke group
 * `enemies`; spawn hanya mengaktifkan instance yang sedang idle.
 */
export class Tier2SpawnManager
{
    private readonly nodes: AnchoringNodeManager;

    private readonly machineGuns: Tier2Enemy[] = [];
    private readonly sharpshooters: Tier2Enemy[] = [];
    private readonly missileCruisers: Tier2Enemy[] = [];

    /** Cache unit aktif agar debug tidak memanggil getChildren() tiap frame. */
    private readonly activeUnits: Tier2Enemy[] = [];

    /** Membuat pool per jenis, node manager, dan mendaftarkan semuanya ke group musuh. */
    constructor(
        scene: Phaser.Scene,
        spawner: IEnemyBulletSpawner & IHomingMissileSpawner,
        target: ITargetPosition,
        group: Phaser.GameObjects.Group
    )
    {
        this.nodes = new AnchoringNodeManager();

        const poolSize = Tier2MovementConfig.tier2PoolSizePerType;

        for (let i = 0; i < poolSize; i++)
        {
            const machineGun = new MachineGun(
                scene,
                0,
                0,
                AssetManager.resolve(AssetKeys.MachineGunBody),
                AssetManager.resolve(AssetKeys.MachineGunTurret),
                spawner,
                target,
                this.nodes
            );

            this.primeUnit(machineGun, group);
            this.machineGuns.push(machineGun);

            const sharpshooter = new Sharpshooter(
                scene,
                0,
                0,
                AssetManager.resolve(AssetKeys.SharpshooterBody),
                AssetManager.resolve(AssetKeys.SharpshooterTurret),
                spawner,
                target,
                this.nodes
            );

            this.primeUnit(sharpshooter, group);
            this.sharpshooters.push(sharpshooter);

            const missileCruiser = new MissileCruiser(
                scene,
                0,
                0,
                AssetManager.resolve(AssetKeys.MissileCruiserBody),
                AssetManager.resolve(AssetKeys.MissileCruiserTurret),
                spawner,
                target,
                this.nodes
            );

            this.primeUnit(missileCruiser, group);
            this.missileCruisers.push(missileCruiser);
        }
    }

    /**
     * Memunculkan satu unit dari pool jenis tersebut.
     * Mengembalikan false kalau semua instance jenis itu sedang aktif.
     */
    public spawn(kind: Tier2EnemyType): boolean
    {
        const pool = this.getPool(kind);

        for (let i = 0; i < pool.length; i++)
        {
            const unit = pool[i];

            if (unit.active)
            {
                continue;
            }

            unit.spawn();

            // Jaga-jaga kalau unit yang baru mati belum sempat dirapikan dari daftar.
            if (this.activeUnits.indexOf(unit) < 0)
            {
                this.activeUnits.push(unit);
            }

            return true;
        }

        return false;
    }

    /** Mengosongkan semua unit, daftar aktif, dan seluruh node. */
    public reset(): void
    {
        this.deactivatePool(this.machineGuns);
        this.deactivatePool(this.sharpshooters);
        this.deactivatePool(this.missileCruisers);

        this.activeUnits.length = 0;
        this.nodes.reset();
    }

    /** Memajukan timeout node dan merapikan daftar unit aktif di tempat. */
    public update(deltaMs: number): void
    {
        this.nodes.update(deltaMs);

        let write = 0;

        for (let i = 0; i < this.activeUnits.length; i++)
        {
            const unit = this.activeUnits[i];

            if (!unit.active)
            {
                continue;
            }

            this.activeUnits[write] = unit;
            write++;
        }

        this.activeUnits.length = write;
    }

    /** Daftar unit yang sedang aktif; array yang sama dipakai ulang tiap frame. */
    public getActiveUnits(): readonly Tier2Enemy[]
    {
        return this.activeUnits;
    }

    /** Node manager bersama untuk semua unit Tier 2. */
    public getNodeManager(): AnchoringNodeManager
    {
        return this.nodes;
    }

    /** Menghancurkan seluruh instance beserta turret; dipakai saat scene shutdown. */
    public destroy(): void
    {
        this.destroyPool(this.machineGuns);
        this.destroyPool(this.sharpshooters);
        this.destroyPool(this.missileCruisers);

        this.activeUnits.length = 0;
        this.nodes.reset();
    }

    /** Menonaktifkan instance baru dan mendaftarkannya ke group musuh sekali saja. */
    private primeUnit(unit: Tier2Enemy, group: Phaser.GameObjects.Group): void
    {
        unit.setActive(false);
        unit.setVisible(false);

        const body = unit.body as Phaser.Physics.Arcade.Body;
        body.enable = false;

        group.add(unit, false);
    }

    private deactivatePool(pool: Tier2Enemy[]): void
    {
        for (let i = 0; i < pool.length; i++)
        {
            pool[i].die();
        }
    }

    private destroyPool(pool: Tier2Enemy[]): void
    {
        for (let i = 0; i < pool.length; i++)
        {
            pool[i].destroy();
        }
    }

    private getPool(kind: Tier2EnemyType): Tier2Enemy[]
    {
        if (kind === 'machineGun')
        {
            return this.machineGuns;
        }

        if (kind === 'sharpshooter')
        {
            return this.sharpshooters;
        }

        return this.missileCruisers;
    }
}
