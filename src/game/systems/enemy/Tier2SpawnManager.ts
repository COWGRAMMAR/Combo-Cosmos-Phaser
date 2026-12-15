import * as Phaser from 'phaser';
import { AssetKeys } from '../../config/AssetKeys';
import { Tier2MovementConfig, type Tier2MovementSettings } from '../../config/Tier2MovementConfig';
import { MachineGun, type MachineGunSpawnParams } from '../../entities/enemy/MachineGun';
import { MissileCruiser, type MissileCruiserSpawnParams } from '../../entities/enemy/MissileCruiser';
import { Sharpshooter, type SharpshooterSpawnParams } from '../../entities/enemy/Sharpshooter';
import type { Tier2Enemy } from '../../entities/enemy/Tier2Enemy';
import { AnchoringNodeManager } from '../../entities/enemy/movement/AnchoringNodeManager';
import type { AnchoringMovementRuntimeSettings } from '../../entities/enemy/movement/AnchoringMovement';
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
    private readonly scene: Phaser.Scene;
    private readonly spawner: IEnemyBulletSpawner & IHomingMissileSpawner;
    private readonly target: ITargetPosition;
    private readonly group: Phaser.GameObjects.Group;

    private nodes: AnchoringNodeManager;
    private readonly movementSettings: AnchoringMovementRuntimeSettings;

    private machineGuns: MachineGun[] = [];
    private sharpshooters: Sharpshooter[] = [];
    private missileCruisers: MissileCruiser[] = [];

    /** Cache unit aktif agar debug tidak memanggil getChildren() tiap frame. */
    private readonly activeUnits: Tier2Enemy[] = [];

    /** Membuat pool per jenis, node manager, dan mendaftarkan semuanya ke group musuh. */
    constructor(
        scene: Phaser.Scene,
        spawner: IEnemyBulletSpawner & IHomingMissileSpawner,
        target: ITargetPosition,
        group: Phaser.GameObjects.Group,
        movementSettings?: Tier2MovementSettings
    )
    {
        this.scene = scene;
        this.spawner = spawner;
        this.target = target;
        this.group = group;

        const initial = movementSettings ?? {
            selection: Tier2MovementConfig.selection,
            tier2PoolSizePerType: Tier2MovementConfig.tier2PoolSizePerType,
            entrySpeed: Tier2MovementConfig.entrySpeed,
            overflowSpeed: Tier2MovementConfig.overflowSpeed
        };

        this.nodes = new AnchoringNodeManager(initial.selection);
        this.movementSettings = {
            entrySpeed: initial.entrySpeed,
            overflowSpeed: initial.overflowSpeed
        };

        this.buildPools(initial.tier2PoolSizePerType);
    }

    /**
     * Memunculkan satu unit dari pool jenis tersebut.
     * Mengembalikan false kalau semua instance jenis itu sedang aktif.
     */
    public spawn(kind: Tier2EnemyType): boolean
    {
        if (kind === 'machineGun')
        {
            return this.spawnMachineGun();
        }

        if (kind === 'sharpshooter')
        {
            return this.spawnSharpshooter();
        }

        return this.spawnMissileCruiser();
    }

    /** Memunculkan satu MachineGun dengan override opsional. */
    public spawnMachineGun(params?: MachineGunSpawnParams): boolean
    {
        const unit = this.getFirstIdle(this.machineGuns) as MachineGun | null;
        if (!unit) return false;
        unit.spawnUnit(params);
        this.trackActive(unit);
        return true;
    }

    /** Memunculkan satu Sharpshooter dengan override opsional. */
    public spawnSharpshooter(params?: SharpshooterSpawnParams): boolean
    {
        const unit = this.getFirstIdle(this.sharpshooters) as Sharpshooter | null;
        if (!unit) return false;
        unit.spawnUnit(params);
        this.trackActive(unit);
        return true;
    }

    /** Memunculkan satu MissileCruiser dengan override opsional. */
    public spawnMissileCruiser(params?: MissileCruiserSpawnParams): boolean
    {
        const unit = this.getFirstIdle(this.missileCruisers) as MissileCruiser | null;
        if (!unit) return false;
        unit.spawnUnit(params);
        this.trackActive(unit);
        return true;
    }

    /** Menerapkan konfigurasi movement; pool size hanya efektif saat recreate/init. */
    public configureMovement(settings: Tier2MovementSettings, recreatePools: boolean): void
    {
        this.movementSettings.entrySpeed = settings.entrySpeed;
        this.movementSettings.overflowSpeed = settings.overflowSpeed;
        this.nodes.setSelection(settings.selection);

        if (recreatePools)
        {
            this.recreatePools(settings.tier2PoolSizePerType);
        }
    }

    /** Jumlah total unit Tier 2 yang sedang aktif. */
    public getActiveCount(): number
    {
        let count = 0;
        for (let i = 0; i < this.activeUnits.length; i++)
        {
            if (this.activeUnits[i].active)
            {
                count++;
            }
        }
        return count;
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

    private buildPools(poolSize: number): void
    {
        for (let i = 0; i < poolSize; i++)
        {
            const machineGun = new MachineGun(
                this.scene,
                0,
                0,
                AssetManager.resolve(AssetKeys.MachineGunBody),
                AssetManager.resolve(AssetKeys.MachineGunTurret),
                this.spawner,
                this.target,
                this.nodes,
                this.movementSettings
            );
            this.primeUnit(machineGun);
            this.machineGuns.push(machineGun);

            const sharpshooter = new Sharpshooter(
                this.scene,
                0,
                0,
                AssetManager.resolve(AssetKeys.SharpshooterBody),
                AssetManager.resolve(AssetKeys.SharpshooterTurret),
                this.spawner,
                this.target,
                this.nodes,
                this.movementSettings
            );
            this.primeUnit(sharpshooter);
            this.sharpshooters.push(sharpshooter);

            const missileCruiser = new MissileCruiser(
                this.scene,
                0,
                0,
                AssetManager.resolve(AssetKeys.MissileCruiserBody),
                AssetManager.resolve(AssetKeys.MissileCruiserTurret),
                this.spawner,
                this.target,
                this.nodes,
                this.movementSettings
            );
            this.primeUnit(missileCruiser);
            this.missileCruisers.push(missileCruiser);
        }
    }

    /** Membangun ulang pool saat ukuran pool berubah (hanya init/reset). */
    private recreatePools(poolSize: number): void
    {
        this.reset();
        this.destroyPool(this.machineGuns);
        this.destroyPool(this.sharpshooters);
        this.destroyPool(this.missileCruisers);
        this.machineGuns = [];
        this.sharpshooters = [];
        this.missileCruisers = [];
        this.buildPools(poolSize);
    }

    private getFirstIdle(pool: Tier2Enemy[]): Tier2Enemy | null
    {
        for (let i = 0; i < pool.length; i++)
        {
            const unit = pool[i];
            if (!unit.active)
            {
                return unit;
            }
        }
        return null;
    }

    private trackActive(unit: Tier2Enemy): void
    {
        // Jaga-jaga kalau unit yang baru mati belum sempat dirapikan dari daftar.
        if (this.activeUnits.indexOf(unit) < 0)
        {
            this.activeUnits.push(unit);
        }
    }

    /** Menonaktifkan instance baru dan mendaftarkannya ke group musuh sekali saja. */
    private primeUnit(unit: Tier2Enemy): void
    {
        unit.setActive(false);
        unit.setVisible(false);

        const body = unit.body as Phaser.Physics.Arcade.Body;
        body.enable = false;

        this.group.add(unit, false);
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
            const unit = pool[i];
            if (this.group.children)
            {
                this.group.remove(unit, false, false);
            }
            unit.destroy();
        }
    }
}
