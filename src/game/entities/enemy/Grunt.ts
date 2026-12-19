import * as Phaser from 'phaser';
import { GameEvents } from '../../config/GameEvents';
import { GruntConfig, type GruntAimMode } from '../../config/GruntConfig';
import type { AssetRef } from '../../types/AssetRef';
import type { IEnemyBulletSpawner } from '../../types/IEnemyBulletSpawner';
import type { ITargetPosition } from '../../types/ITargetPosition';
import { Team } from '../../types/Team';
import { Enemy } from './Enemy';
import { EnemyState } from './EnemyState';
import type { IMovementPattern } from './patterns/IMovementPattern';

/** Override opsional saat spawn Grunt; field kosong memakai default config. */
export interface GruntSpawnOverrides
{
    maxHP?: number;
    aimMode?: GruntAimMode;
    fireIntervalMs?: number;
    bulletSpeed?: number;
    muzzleOffsetY?: number;
}

/**
 * Musuh Tipe 1.
 * Pergerakan diserahkan ke IMovementPattern, sedangkan Grunt mengurus HP,
 * timer tembak, despawn, dan pengembalian ke pool.
 */
export class Grunt extends Enemy
{
    private readonly bulletSpawner: IEnemyBulletSpawner;
    private readonly target: ITargetPosition;

    private movement?: IMovementPattern;

    private fireRemainingMs: number = 0;
    private activeAimMode: GruntAimMode = GruntConfig.weapon.aimMode;
    private activeFireIntervalMs: number = GruntConfig.weapon.fireIntervalMs;
    private activeBulletSpeed: number = GruntConfig.weapon.bulletSpeed;
    private activeMuzzleOffsetY: number = GruntConfig.weapon.muzzleOffsetY;

    /** Membuat satu Grunt untuk diisi ke pool; perilaku aktif dimulai lewat spawn(). */
    constructor(
        scene: Phaser.Scene,
        x: number,
        y: number,
        asset: AssetRef,
        bulletSpawner: IEnemyBulletSpawner,
        target: ITargetPosition
    )
    {
        super(scene, x, y, asset, {
            team: Team.Enemy,
            maxHp: GruntConfig.maxHp,
            moveSpeed: GruntConfig.moveSpeed,
            bodyRadius: GruntConfig.bodyRadius
        }, GruntConfig.tier);

        this.bulletSpawner = bulletSpawner;
        this.target = target;

        const body = this.body as Phaser.Physics.Arcade.Body;
        body.setImmovable(true);

        // Grunt harus bisa muncul di atas layar dan dibuang manual saat despawn.
        this.setCollideWorldBounds(false);
    }

    /** Menyiapkan Grunt dari pool dengan pola gerak tertentu. */
    public spawn(x: number, y: number, movement: IMovementPattern, overrides?: GruntSpawnOverrides): void
    {
        this.movement = movement;
        this.entityState = EnemyState.Active;
        this.fireRemainingMs = GruntConfig.weapon.initialFireDelayMs;

        this.activeAimMode = overrides?.aimMode ?? GruntConfig.weapon.aimMode;
        this.activeFireIntervalMs = overrides?.fireIntervalMs ?? GruntConfig.weapon.fireIntervalMs;
        this.activeBulletSpeed = overrides?.bulletSpeed ?? GruntConfig.weapon.bulletSpeed;
        this.activeMuzzleOffsetY = overrides?.muzzleOffsetY ?? GruntConfig.weapon.muzzleOffsetY;

        this.resetForPool(x, y, overrides?.maxHP ?? GruntConfig.maxHp);

        movement.reset();
        movement.update(this, 0);
    }

    /** Menggerakkan Grunt, membuang yang keluar layar, dan menjalankan timer tembak. */
    protected updateEntity(_time: number, delta: number): void
    {
        const movement = this.movement;

        if (!this.active || this.entityState !== EnemyState.Active || !movement)
        {
            return;
        }

        movement.update(this, delta);

        if (this.y > GruntConfig.despawnY)
        {
            this.despawn('exited');
            return;
        }

        // Grunt yang masih di atas play area belum boleh menembak.
        // Batas atas diambil dari world bounds agar sama dengan sumber culling lain.
        if (this.y < this.scene.physics.world.bounds.y)
        {
            return;
        }

        this.fireRemainingMs -= delta;

        if (this.fireRemainingMs > 0)
        {
            return;
        }

        this.fireRemainingMs = this.activeFireIntervalMs;
        this.fire();
    }

    /** Menembak satu peluru ke arah gerak Grunt atau ke posisi target. */
    private fire(): void
    {
        let directionX: number;
        let directionY: number;

        if (this.activeAimMode === 'targeted')
        {
            // Target yang sudah tidak aktif (player mati) tidak perlu ditembaki.
            if (!this.target.active)
            {
                return;
            }

            const deltaX = this.target.x - this.x;
            const deltaY = this.target.y - this.y;
            const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);

            if (distance <= 0)
            {
                return;
            }

            // Arah dikunci saat peluru ditembakkan; peluru tidak homing.
            directionX = deltaX / distance;
            directionY = deltaY / distance;
        }
        else
        {
            const angleRad = this.movement?.angleRad ?? 0;

            directionX = Math.sin(angleRad);
            directionY = Math.cos(angleRad);
        }

        const speed = this.activeBulletSpeed;
        const offset = this.activeMuzzleOffsetY;

        this.bulletSpawner.spawn(
            this.x + directionX * offset,
            this.y + directionY * offset,
            directionX * speed,
            directionY * speed
        );
        this.scene.events.emit(GameEvents.ENEMY_FIRED, 'grunt');
    }
}
