import * as Phaser from 'phaser';
import { DepthConfig } from '../../config/DepthConfig';
import { GameEvents } from '../../config/GameEvents';
import { SharpshooterConfig } from '../../config/SharpshooterConfig';
import { Team } from '../../types/Team';
import type { AssetRef } from '../../types/AssetRef';
import type { IEnemyBulletSpawner } from '../../types/IEnemyBulletSpawner';
import type { ITargetPosition } from '../../types/ITargetPosition';
import type { AnchoringMovementRuntimeSettings } from './movement/AnchoringMovement';
import { Tier2Enemy } from './Tier2Enemy';
import type { AnchoringNodeManager } from './movement/AnchoringNodeManager';

/** Override opsional saat spawn Sharpshooter; field kosong memakai default config. */
export interface SharpshooterSpawnParams
{
    maxHP?: number;
    chargeDurationMs?: number;
    bulletsPerVolley?: number;
    spreadAngleDeg?: number;
    bulletSpeed?: number;
}

/**
 * Musuh Tipe 2 (Sharpshooter) dengan gerak anchoring.
 * Arah bidik terus mengikuti player, termasuk saat charge dan saat terbang
 * menuju node. Setelah jeda persiapan, unit melepas satu voli peluru menyebar
 * berkecepatan tinggi lalu kembali ke fase charge. Selama charge, garis bidik
 * putus-putus ditarik dari muzzle ke player.
 */
export class Sharpshooter extends Tier2Enemy
{
    private readonly bulletSpawner: IEnemyBulletSpawner;
    private readonly telegraph: Phaser.GameObjects.Graphics;

    private chargeRemainingMs: number = 0;

    private activeChargeDurationMs: number = SharpshooterConfig.weapon.chargeDurationMs;
    private activeBulletsPerVolley: number = SharpshooterConfig.weapon.bulletsPerVolley;
    private activeSpreadAngleDeg: number = SharpshooterConfig.weapon.spreadAngleDeg;
    private activeBulletSpeed: number = SharpshooterConfig.weapon.bulletSpeed;

    /** Menyiapkan sharpshooter dan turret child-nya; aktif dimulai lewat spawn(). */
    constructor(
        scene: Phaser.Scene,
        x: number,
        y: number,
        bodyAsset: AssetRef,
        turretAsset: AssetRef,
        bulletSpawner: IEnemyBulletSpawner,
        target: ITargetPosition,
        nodeManager: AnchoringNodeManager,
        movementSettings?: AnchoringMovementRuntimeSettings
    )
    {
        super(scene, x, y, bodyAsset, turretAsset, {
            team: Team.Enemy,
            maxHp: SharpshooterConfig.maxHp,
            moveSpeed: 0,
            bodyRadius: SharpshooterConfig.bodyRadius
        }, SharpshooterConfig.tier, target, nodeManager, 'sharpshooter', movementSettings);

        this.bulletSpawner = bulletSpawner;

        this.telegraph = scene.add.graphics();
        this.telegraph.setDepth(DepthConfig.enemy + 1);
        this.telegraph.setVisible(false);
    }

    /** Memunculkan unit dengan override opsional. */
    public spawnUnit(params?: SharpshooterSpawnParams): void
    {
        const weapon = SharpshooterConfig.weapon;
        this.activeChargeDurationMs = params?.chargeDurationMs ?? weapon.chargeDurationMs;
        this.activeBulletsPerVolley = params?.bulletsPerVolley ?? weapon.bulletsPerVolley;
        this.activeSpreadAngleDeg = params?.spreadAngleDeg ?? weapon.spreadAngleDeg;
        this.activeBulletSpeed = params?.bulletSpeed ?? weapon.bulletSpeed;
        this.setTurretFrame(this.activeBulletsPerVolley >= 3 ? 1 : 0);
        this.spawn(params?.maxHP ?? SharpshooterConfig.maxHp);
    }

    /** Melepas entity, garis bidik, dan child turret saat scene dimatikan. */
    public destroy(fromScene?: boolean): void
    {
        this.clearTelegraph();
        this.telegraph.destroy(fromScene);
        super.destroy(fromScene);
    }

    /** Menonaktifkan badan dan turret tanpa menghancurkannya. */
    public die(): void
    {
        super.die();
        this.clearTelegraph();
    }

    /** Memulai ulang fase charge dari awal tanpa garis bidik sisa. */
    protected resetAttackState(): void
    {
        this.chargeRemainingMs = this.activeChargeDurationMs;
        this.clearTelegraph();
    }

    /** Menjalankan Charge/Voli; aim tetap mengikuti pemain. */
    protected updateAttack(delta: number): void
    {
        const duration = this.activeChargeDurationMs;
        this.chargeRemainingMs -= delta;

        if (this.chargeRemainingMs > 0)
        {
            const progress = Math.max(0, Math.min(1, 1 - this.chargeRemainingMs / duration));
            this.drawTelegraph(progress);
            return;
        }

        this.chargeRemainingMs = duration;
        this.clearTelegraph();
        this.fireVolley();
    }

    /** Menggambar garis bidik putus-putus dari muzzle ke player selama charge. */
    private drawTelegraph(progress: number): void
    {
        const telegraph = SharpshooterConfig.telegraph;
        const muzzleOffset = SharpshooterConfig.weapon.muzzleOffset;
        const startX = this.x + this.aimDirX * muzzleOffset;
        const startY = this.y + this.aimDirY * muzzleOffset;

        this.telegraph.clear();
        this.telegraph.setVisible(true);

        if (!this.target.active)
        {
            return;
        }

        const deltaX = this.target.x - startX;
        const deltaY = this.target.y - startY;
        const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);

        if (distance <= 0)
        {
            return;
        }

        const alpha = telegraph.alphaFrom + (telegraph.alphaTo - telegraph.alphaFrom) * progress;
        this.telegraph.lineStyle(telegraph.lineWidth, telegraph.color, alpha);

        const segment = telegraph.dashLength + telegraph.gapLength;

        for (let travelled = 0; travelled < distance; travelled += segment)
        {
            const end = Math.min(travelled + telegraph.dashLength, distance);

            this.telegraph.lineBetween(
                startX + this.aimDirX * travelled,
                startY + this.aimDirY * travelled,
                startX + this.aimDirX * end,
                startY + this.aimDirY * end
            );
        }
    }

    /** Menyembunyikan garis bidik saat voli dilepas atau entity dinonaktifkan. */
    private clearTelegraph(): void
    {
        this.telegraph.clear();
        this.telegraph.setVisible(false);
    }

    /** Melepaskan satu voli peluru menyebar mengikuti arah pemain terkini. */
    private fireVolley(): void
    {
        if (!this.target.active)
        {
            return;
        }

        const weapon = SharpshooterConfig.weapon;
        const count = this.activeBulletsPerVolley;
        const baseAngle = Math.atan2(this.aimDirX, this.aimDirY);
        const stepRad = count > 1
            ? (this.activeSpreadAngleDeg * Math.PI / 180) / (count - 1)
            : 0;

        for (let i = 0; i < count; i++)
        {
            const angle = baseAngle + (i - (count - 1) / 2) * stepRad;
            const directionX = Math.sin(angle);
            const directionY = Math.cos(angle);

            this.bulletSpawner.spawn(
                this.x + directionX * weapon.muzzleOffset,
                this.y + directionY * weapon.muzzleOffset,
                directionX * this.activeBulletSpeed,
                directionY * this.activeBulletSpeed
            );
        }

        if (count > 0)
        {
            this.scene.events.emit(GameEvents.ENEMY_FIRED, 'sharpshooter');
        }
    }
}
