import * as Phaser from 'phaser';
import { AnimKeys } from '../../config/AssetManifest';
import { DepthConfig } from '../../config/DepthConfig';
import { Tier2MovementConfig } from '../../config/Tier2MovementConfig';
import type { AssetRef } from '../../types/AssetRef';
import type { EnemyTier } from '../../types/Combat';
import type { EntityConfig } from '../../types/EntityConfig';
import type { ITargetPosition } from '../../types/ITargetPosition';
import type { Tier2EnemyType } from '../../types/Tier2EnemyType';
import { Enemy } from './Enemy';
import { EnemyState } from './EnemyState';
import { AnchoringMovement, type IAnchoringMovementTarget, type AnchoringMovementRuntimeSettings } from './movement/AnchoringMovement';
import type { AnchoringNodeManager } from './movement/AnchoringNodeManager';

/**
 * Kelas dasar enemy Tier 2 yang memakai anchoring node.
 *
 * Base ini mengurus badan, turret child, arah bidik, gerak masuk node,
 * overflow, dan pelepasan node saat mati. Subclass hanya mengurus timer dan
 * pola serangannya.
 */
export abstract class Tier2Enemy extends Enemy implements IAnchoringMovementTarget
{
    /** Jenis Tier 2; dipakai debug dan manager spawn. */
    public readonly kind: Tier2EnemyType;

    protected readonly target: ITargetPosition;
    protected readonly turret: Phaser.GameObjects.Sprite;

    /** Arah terkini ke pemain; rotasi 0 berarti menghadap ke bawah. */
    protected aimDirX: number = 0;
    protected aimDirY: number = 1;

    private readonly nodeManager: AnchoringNodeManager;
    private readonly movement: AnchoringMovement;

    constructor(
        scene: Phaser.Scene,
        x: number,
        y: number,
        bodyAsset: AssetRef,
        turretAsset: AssetRef,
        config: EntityConfig,
        tier: EnemyTier,
        target: ITargetPosition,
        nodeManager: AnchoringNodeManager,
        kind: Tier2EnemyType,
        movementSettings?: AnchoringMovementRuntimeSettings
    )
    {
        super(scene, x, y, bodyAsset, config, tier);

        this.kind = kind;
        this.target = target;
        this.nodeManager = nodeManager;
        this.movement = new AnchoringMovement(nodeManager, movementSettings);

        this.turret = scene.add.sprite(
            x,
            y,
            turretAsset.texture,
            turretAsset.frame
        );

        // Art turret 2x; tampil tetap ukuran 1x agar hitbox/feel tidak berubah.
        this.turret.setScale(0.5);
        this.turret.setDepth(DepthConfig.enemy + 1);
        this.turret.setActive(false);
        this.turret.setVisible(false);

        // Unit harus bisa muncul di atas layar dan keluar lagi saat overflow.
        this.setCollideWorldBounds(false);
    }

    /**
     * Memunculkan unit dari atas layar: pilih X acak, pesan node terdekat,
     * lalu mulai gerak masuk. Serangan langsung aktif selama entry.
     */
    public spawn(maxHP?: number): void
    {
        this.movement.release();

        const range = Tier2MovementConfig.spawnXRange;
        const spawnX = range.min + Math.random() * (range.max - range.min);
        const spawnY = -Tier2MovementConfig.spawnMargin;
        const nodeIndex = this.nodeManager.requestNode(this, spawnX, spawnY);

        this.spawnAt(nodeIndex, spawnX, spawnY, maxHP);
    }

    /** Mengaktifkan ulang unit pada titik spawn dan node yang sudah dipesan. */
    public spawnAt(nodeIndex: number, spawnX: number, spawnY: number, maxHP?: number): void
    {
        this.entityState = EnemyState.Active;
        this.resetAttackState();
        this.resetForPool(spawnX, spawnY, maxHP);

        this.aimDirX = 0;
        this.aimDirY = 1;

        this.movement.begin(this, nodeIndex, spawnX, spawnY);

        this.play(AnimKeys.EnemyUfoIdle, true);
        this.syncTurret();
        this.turret.setRotation(0);
        this.turret.setActive(true);
        this.turret.setVisible(true);
    }

    /** Melepas node dan child turret saat scene dimatikan. */
    public destroy(fromScene?: boolean): void
    {
        this.movement.release();
        this.turret.destroy(fromScene);
        super.destroy(fromScene);
    }

    /** Menonaktifkan badan, turret, dan melepas node tanpa menghancurkannya. */
    public die(): void
    {
        this.movement.release();
        super.die();
        this.turret.setActive(false);
        this.turret.setVisible(false);
    }

    /** Mengganti frame turret sesuai varian jumlah tembakan. */
    protected setTurretFrame(frame: string | number): void
    {
        this.turret.setFrame(frame);
    }

    /** Memindahkan badan dan body Arcade sekaligus saat tiba di node. */
    public snapTo(x: number, y: number): void
    {
        this.setPosition(x, y);

        const body = this.body as Phaser.Physics.Arcade.Body;

        body.reset(x, y);
    }

    /** Menggerakkan unit, menyinkronkan turret, lalu menjalankan serangan. */
    protected updateEntity(_time: number, delta: number): void
    {
        if (!this.active || this.entityState !== EnemyState.Active)
        {
            return;
        }

        this.movement.update(this, delta);
        this.updateAimDirection();
        this.syncTurret();
        this.updateAttack(delta);

        if (this.movement.shouldDespawn(this))
        {
            this.despawn('exited');
        }
    }

    /** Reset timer dan efek serangan milik subclass; dipanggil di awal spawn. */
    protected abstract resetAttackState(): void;

    /** Menjalankan pola serangan subclass; dipanggil tiap fixed-step. */
    protected abstract updateAttack(delta: number): void;

    /** Menempatkan turret tepat di tengah badan. */
    protected syncTurret(): void
    {
        this.turret.setPosition(this.x, this.y);
    }

    /** Menghitung arah ke target dan memutar turret; arah lama dipakai bila target mati. */
    protected updateAimDirection(): void
    {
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

        this.aimDirX = deltaX / distance;
        this.aimDirY = deltaY / distance;

        // Tekstur turret menghadap ke bawah saat rotasi 0.
        this.turret.setRotation(Math.atan2(-this.aimDirX, this.aimDirY));
    }
}
