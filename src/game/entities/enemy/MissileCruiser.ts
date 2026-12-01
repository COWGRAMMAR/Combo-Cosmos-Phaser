import * as Phaser from 'phaser';
import { DepthConfig } from '../../config/DepthConfig';
import { MissileCruiserConfig } from '../../config/MissileCruiserConfig';
import { Team } from '../../types/Team';
import type { AssetRef } from '../../types/AssetRef';
import type { IHomingMissileSpawner } from '../../types/IHomingMissileSpawner';
import type { ITargetPosition } from '../../types/ITargetPosition';
import { Enemy } from './Enemy';
import { EnemyState } from './EnemyState';

/**
 * Musuh Tipe 2 (Missile Cruiser) yang diam di satu titik.
 * Badan lingkaran memakai sprite ini; turret kotak menjadi child yang
 * mengikuti posisi badan dan berputar mengarah ke pemain.
 * Serangan bergiliran: sesi Aim (mengunci arah) lalu Burst (salvo misil homing).
 */
export class MissileCruiser extends Enemy
{
    private readonly missileSpawner: IHomingMissileSpawner;
    private readonly target: ITargetPosition;
    private readonly turret: Phaser.GameObjects.Sprite;

    private isAiming: boolean = true;
    private aimRemainingMs: number = 0;
    private burstRemainingMs: number = 0;
    private salvoRemainingMs: number = 0;

    /** Arah terkini ke pemain; rotasi 0 berarti menghadap ke bawah. Dipakai Aim maupun Burst. */
    private aimDirX: number = 0;
    private aimDirY: number = 1;

    /** Menyiapkan missile cruiser dan turret child-nya; aktif dimulai lewat spawn(). */
    constructor(
        scene: Phaser.Scene,
        x: number,
        y: number,
        bodyAsset: AssetRef,
        turretAsset: AssetRef,
        missileSpawner: IHomingMissileSpawner,
        target: ITargetPosition
    )
    {
        super(scene, x, y, bodyAsset, {
            team: Team.Enemy,
            maxHp: MissileCruiserConfig.maxHp,
            moveSpeed: 0,
            bodyRadius: MissileCruiserConfig.bodyRadius
        }, MissileCruiserConfig.tier);

        this.missileSpawner = missileSpawner;
        this.target = target;

        this.turret = scene.add.sprite(
            x,
            y,
            turretAsset.texture,
            turretAsset.frame
        );

        this.turret.setDepth(DepthConfig.enemy + 1);
        this.turret.setActive(false);
        this.turret.setVisible(false);
    }

    /** Mengaktifkan ulang missile cruiser di posisi config dengan siklus Aim dari awal. */
    public spawn(): void
    {
        this.isAiming = true;
        this.aimRemainingMs = MissileCruiserConfig.weapon.aimDurationMs;
        this.burstRemainingMs = 0;
        this.salvoRemainingMs = 0;
        this.aimDirX = 0;
        this.aimDirY = 1;
        this.entityState = EnemyState.Active;

        this.resetForPool(MissileCruiserConfig.position.x, MissileCruiserConfig.position.y);
        this.syncTurret();
        this.turret.setRotation(0);
        this.turret.setActive(true);
        this.turret.setVisible(true);
    }

    /** Melepas entity dan child turret saat scene dimatikan. */
    public destroy(fromScene?: boolean): void
    {
        this.turret.destroy(fromScene);
        super.destroy(fromScene);
    }

    /** Menonaktifkan badan dan turret tanpa menghancurkannya. */
    public die(): void
    {
        super.die();
        this.turret.setActive(false);
        this.turret.setVisible(false);
    }

    /** Menjalankan siklus Aim/Burst; dipanggil otomatis dari preUpdate(). */
    protected updateEntity(_time: number, delta: number): void
    {
        if (!this.active || this.entityState !== EnemyState.Active)
        {
            return;
        }

        // Aim berjalan terus, termasuk saat Burst, supaya turret dan tembakan
        // selalu mengikuti posisi player.
        this.updateAimDirection();
        this.syncTurret();

        if (this.isAiming)
        {
            this.updateAim(delta);
            return;
        }

        this.updateBurst(delta);
    }

    /** Menempatkan turret tepat di tengah badan yang tidak bergerak. */
    private syncTurret(): void
    {
        this.turret.setPosition(this.x, this.y);
    }

    /** Menghitung sisa sesi Aim dan beralih ke Burst saat habis. */
    private updateAim(delta: number): void
    {
        this.aimRemainingMs -= delta;

        if (this.aimRemainingMs > 0)
        {
            return;
        }

        this.isAiming = false;
        this.burstRemainingMs = MissileCruiserConfig.weapon.burstDurationMs;
        this.salvoRemainingMs = 0;
    }

    /** Menghitung arah ke target dan memutar turret; arah lama dipakai bila target mati. */
    private updateAimDirection(): void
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

    /** Melepaskan salvo misil tiap interval selama sesi Burst. */
    private updateBurst(delta: number): void
    {
        this.burstRemainingMs -= delta;

        if (this.burstRemainingMs <= 0)
        {
            this.isAiming = true;
            this.aimRemainingMs = MissileCruiserConfig.weapon.aimDurationMs;
            return;
        }

        this.salvoRemainingMs -= delta;

        if (this.salvoRemainingMs > 0)
        {
            return;
        }

        this.salvoRemainingMs = MissileCruiserConfig.weapon.salvoIntervalMs;
        this.fireSalvo();
    }

    /** Melepaskan salvo misil penjejak yang menyebar mengikuti arah player. */
    private fireSalvo(): void
    {
        if (!this.target.active)
        {
            return;
        }

        const weapon = MissileCruiserConfig.weapon;
        const homing = MissileCruiserConfig.homing;
        const count = weapon.missilesPerSalvo;
        const baseAngle = Math.atan2(this.aimDirX, this.aimDirY);
        const stepRad = count > 1
            ? (weapon.spreadAngleDeg * Math.PI / 180) / (count - 1)
            : 0;

        const muzzleOffset = weapon.muzzleOffset;

        for (let i = 0; i < count; i++)
        {
            const angle = baseAngle + (i - (count - 1) / 2) * stepRad;
            const startX = this.x + Math.sin(angle) * muzzleOffset;
            const startY = this.y + Math.cos(angle) * muzzleOffset;

            this.missileSpawner.spawnMissile(
                startX,
                startY,
                Math.sin(angle) * weapon.missileSpeed,
                Math.cos(angle) * weapon.missileSpeed,
                this.target,
                homing.steerRadPerSec,
                homing.homingDurationMs
            );
        }
    }
}