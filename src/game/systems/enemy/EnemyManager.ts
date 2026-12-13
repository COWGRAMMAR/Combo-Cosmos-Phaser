import * as Phaser from 'phaser';
import { GruntConfig, type GruntAimMode } from '../../config/GruntConfig';
import { ScreenConfig } from '../../config/ScreenConfig';
import { Tier2MovementConfig, type Tier2MovementSettings } from '../../config/Tier2MovementConfig';
import type { GruntSpawnOverrides } from '../../entities/enemy/Grunt';
import type { MachineGunSpawnParams } from '../../entities/enemy/MachineGun';
import type { MissileCruiserSpawnParams } from '../../entities/enemy/MissileCruiser';
import type { SharpshooterSpawnParams } from '../../entities/enemy/Sharpshooter';

export type { MachineGunSpawnParams } from '../../entities/enemy/MachineGun';
export type { MissileCruiserSpawnParams } from '../../entities/enemy/MissileCruiser';
export type { SharpshooterSpawnParams } from '../../entities/enemy/Sharpshooter';
import type { AssetRef } from '../../types/AssetRef';
import type { IEnemyBulletSpawner } from '../../types/IEnemyBulletSpawner';
import type { IHomingMissileSpawner } from '../../types/IHomingMissileSpawner';
import type { ITargetPosition } from '../../types/ITargetPosition';
import type { AnchoringNodeManager } from '../../entities/enemy/movement/AnchoringNodeManager';
import { GruntPool } from './GruntPool';
import type { IGruntFormation } from './IGruntFormation';
import { SingleFormation } from './SingleFormation';
import { StreamFormation } from './StreamFormation';
import { Tier2SpawnManager } from './Tier2SpawnManager';
import { WallFormation } from './WallFormation';

/** Formasi Grunt yang didukung EnemyManager (tanpa rain). */
export type GruntFormationKind = 'single' | 'wall' | 'stream';

/** Parameter spawn Grunt; field kosong memakai default config. */
export interface GruntSpawnParams
{
    maxHP?: number;
    moveSpeed?: number;
    aimMode?: GruntAimMode;
    fireInterval?: number;
    bulletSpeed?: number;
    spawnX?: number;
    formasi?: GruntFormationKind;
    count?: number;
    spacing?: number;
    streamDelayMs?: number;
    moveAngleDeg?: number;
}

/**
 * Facade sistem enemy: spawn Grunt/Tier2, konfigurasi movement Tier2, dan query jumlah enemy aktif.
 */
export class EnemyManager
{
    private readonly gruntPool: GruntPool;
    private readonly tier2: Tier2SpawnManager;

    private activeGruntFormation?: IGruntFormation;

    private readonly movementSettings: Tier2MovementSettings = {
        selection: Tier2MovementConfig.selection,
        tier2PoolSizePerType: Tier2MovementConfig.tier2PoolSizePerType,
        entrySpeed: Tier2MovementConfig.entrySpeed,
        overflowSpeed: Tier2MovementConfig.overflowSpeed
    };

    /** Membuat manager enemy beserta pool Grunt dan Tier2. */
    constructor(
        scene: Phaser.Scene,
        bulletSpawner: IEnemyBulletSpawner & IHomingMissileSpawner,
        target: ITargetPosition,
        enemyGroup: Phaser.GameObjects.Group,
        gruntAsset: AssetRef
    )
    {
        this.gruntPool = new GruntPool(scene, bulletSpawner, target, gruntAsset);
        this.tier2 = new Tier2SpawnManager(scene, bulletSpawner, target, enemyGroup, this.movementSettings);
    }

    /** Memunculkan Grunt dengan formasi single/wall/stream. */
    public spawnGrunt(params: GruntSpawnParams = {}): void
    {
        const formation = params.formasi ?? 'single';
        const spawnX = this.resolveGruntSpawnX(formation, params);
        const gruntOverrides: GruntSpawnOverrides = {
            maxHP: params.maxHP,
            aimMode: params.aimMode,
            fireIntervalMs: params.fireInterval,
            bulletSpeed: params.bulletSpeed
        };

        if (formation === 'wall')
        {
            const wall = new WallFormation(this.gruntPool, {
                spawnX,
                count: params.count,
                spacing: params.spacing,
                moveSpeed: params.moveSpeed,
                moveAngleDeg: params.moveAngleDeg,
                gruntOverrides
            });
            wall.start();
            this.activeGruntFormation = wall.finished ? undefined : wall;
            return;
        }

        if (formation === 'stream')
        {
            const stream = new StreamFormation(this.gruntPool, {
                spawnX,
                count: params.count ?? GruntConfig.stream.count,
                spacing: params.spacing ?? GruntConfig.stream.spacing,
                streamDelayMs: params.streamDelayMs ?? GruntConfig.stream.streamDelayMs,
                moveSpeed: params.moveSpeed ?? GruntConfig.stream.moveSpeed,
                moveAngleDeg: params.moveAngleDeg ?? GruntConfig.stream.moveAngleDeg,
                gruntOverrides
            });
            stream.start();
            this.activeGruntFormation = stream.finished ? undefined : stream;
            return;
        }

        const single = new SingleFormation(this.gruntPool, {
            spawnX,
            moveSpeed: params.moveSpeed,
            moveAngleDeg: params.moveAngleDeg,
            gruntOverrides
        });
        single.start();
        this.activeGruntFormation = undefined;
    }

    /**
     * Menentukan X spawn Grunt. Jika spawnX diisi, nilai user dipakai.
     * Jika tidak, pilih acak dalam play area; wall dijaga agar tidak terpotong.
     */
    private resolveGruntSpawnX(formation: GruntFormationKind, params: GruntSpawnParams): number
    {
        if (params.spawnX !== undefined)
        {
            return params.spawnX;
        }

        const playWidth = ScreenConfig.playArea.width;
        const margin = GruntConfig.bodyRadius;

        if (formation === 'wall')
        {
            const count = params.count ?? GruntConfig.wall.count;
            const spacing = params.spacing ?? GruntConfig.wall.spacing;
            const halfWidth = ((count - 1) * spacing) / 2;
            const minX = margin + halfWidth;
            const maxX = playWidth - margin - halfWidth;

            if (maxX <= minX)
            {
                return ScreenConfig.playArea.centerX;
            }

            return minX + Math.random() * (maxX - minX);
        }

        const minX = margin;
        const maxX = playWidth - margin;
        return minX + Math.random() * (maxX - minX);
    }

    /** Memunculkan MachineGun dengan override opsional. */
    public spawnMachineGun(params?: MachineGunSpawnParams): boolean
    {
        return this.tier2.spawnMachineGun(params);
    }

    /** Memunculkan Sharpshooter dengan override opsional. */
    public spawnSharpshooter(params?: SharpshooterSpawnParams): boolean
    {
        return this.tier2.spawnSharpshooter(params);
    }

    /** Memunculkan MissileCruiser dengan override opsional. */
    public spawnMissileCruiser(params?: MissileCruiserSpawnParams): boolean
    {
        return this.tier2.spawnMissileCruiser(params);
    }

    /**
     * Mengubah pengaturan movement Tier2.
     * `tier2PoolSizePerType` hanya aman saat init/sebelum run (membuat ulang pool).
     */
    public configureTier2Movement(settings: Partial<Tier2MovementSettings>): void
    {
        const next: Tier2MovementSettings = {
            selection: settings.selection ?? this.movementSettings.selection,
            tier2PoolSizePerType: settings.tier2PoolSizePerType ?? this.movementSettings.tier2PoolSizePerType,
            entrySpeed: settings.entrySpeed ?? this.movementSettings.entrySpeed,
            overflowSpeed: settings.overflowSpeed ?? this.movementSettings.overflowSpeed
        };

        const recreatePools = next.tier2PoolSizePerType !== this.movementSettings.tier2PoolSizePerType;

        this.movementSettings.selection = next.selection;
        this.movementSettings.tier2PoolSizePerType = next.tier2PoolSizePerType;
        this.movementSettings.entrySpeed = next.entrySpeed;
        this.movementSettings.overflowSpeed = next.overflowSpeed;

        this.tier2.configureMovement(next, recreatePools);
    }

    /** Mengembalikan jumlah total musuh aktif (Grunt + semua Tier2). */
    public getActiveEnemyCount(): number
    {
        return this.gruntPool.activeCount + this.tier2.getActiveCount();
    }

    /** Memajukan formasi Grunt terjadwal dan update Tier2. */
    public update(deltaMs: number): void
    {
        const formation = this.activeGruntFormation;
        if (formation && !formation.finished)
        {
            formation.update(deltaMs);
        }
        else if (formation && formation.finished)
        {
            this.activeGruntFormation = undefined;
        }

        this.tier2.update(deltaMs);
    }

    /** Mengosongkan semua enemy dan state formasi aktif. */
    public reset(): void
    {
        this.activeGruntFormation = undefined;
        this.gruntPool.reset();
        this.tier2.reset();
    }

    /** Mengosongkan hanya formasi Grunt aktif tanpa mereset pool. */
    public clearGruntFormation(): void
    {
        this.activeGruntFormation = undefined;
    }

    /** Mereset hanya Tier2 (dipakai debug). */
    public resetTier2(): void
    {
        this.tier2.reset();
    }

    /** Menghancurkan resource enemy yang dimiliki manager. */
    public destroy(): void
    {
        this.activeGruntFormation = undefined;
        this.tier2.destroy();
        // GruntPool tidak punya destroy eksplisit; group dimiliki scene.
    }

    /** Group pool Grunt untuk overlap/laser/nuke. */
    public get gruntGroup(): Phaser.GameObjects.Group
    {
        return this.gruntPool.poolGroup;
    }

    /** Jumlah Grunt aktif. */
    public get gruntActiveCount(): number
    {
        return this.gruntPool.activeCount;
    }

    /** Jumlah overflow spawn Grunt. */
    public get gruntOverflowCount(): number
    {
        return this.gruntPool.overflowCount;
    }

    /** Daftar unit Tier2 aktif untuk debug. */
    public getTier2ActiveUnits(): readonly import('../../entities/enemy/Tier2Enemy').Tier2Enemy[]
    {
        return this.tier2.getActiveUnits();
    }

    /** Node manager Tier2 untuk debug. */
    public getTier2NodeManager(): AnchoringNodeManager
    {
        return this.tier2.getNodeManager();
    }

    /** Akses manager Tier2 untuk kebutuhan debug lanjutan. */
    public getTier2Manager(): Tier2SpawnManager
    {
        return this.tier2;
    }

    /** Akses pool Grunt untuk kebutuhan debug lanjutan. */
    public getGruntPool(): GruntPool
    {
        return this.gruntPool;
    }
}
