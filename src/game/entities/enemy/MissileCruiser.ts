import * as Phaser from 'phaser';
import { MissileCruiserConfig } from '../../config/MissileCruiserConfig';
import { Team } from '../../types/Team';
import type { AssetRef } from '../../types/AssetRef';
import type { IHomingMissileSpawner } from '../../types/IHomingMissileSpawner';
import type { ITargetPosition } from '../../types/ITargetPosition';
import { Tier2Enemy } from './Tier2Enemy';
import type { AnchoringNodeManager } from './movement/AnchoringNodeManager';

/**
 * Musuh Tipe 2 (Missile Cruiser) dengan gerak anchoring.
 * Badan lingkaran memakai sprite ini; turret kotak menjadi child yang
 * mengikuti posisi badan dan berputar mengarah ke pemain.
 * Serangan bergiliran: sesi Aim (mengunci arah) lalu Burst (salvo misil homing).
 */
export class MissileCruiser extends Tier2Enemy
{
    private readonly missileSpawner: IHomingMissileSpawner;

    private isAiming: boolean = true;
    private aimRemainingMs: number = 0;
    private burstRemainingMs: number = 0;
    private salvoRemainingMs: number = 0;

    /** Menyiapkan missile cruiser dan turret child-nya; aktif dimulai lewat spawn(). */
    constructor(
        scene: Phaser.Scene,
        x: number,
        y: number,
        bodyAsset: AssetRef,
        turretAsset: AssetRef,
        missileSpawner: IHomingMissileSpawner,
        target: ITargetPosition,
        nodeManager: AnchoringNodeManager
    )
    {
        super(scene, x, y, bodyAsset, turretAsset, {
            team: Team.Enemy,
            maxHp: MissileCruiserConfig.maxHp,
            moveSpeed: 0,
            bodyRadius: MissileCruiserConfig.bodyRadius
        }, MissileCruiserConfig.tier, target, nodeManager, 'missileCruiser');

        this.missileSpawner = missileSpawner;
    }

    /** Memulai ulang siklus Aim dari awal. */
    protected resetAttackState(): void
    {
        this.isAiming = true;
        this.aimRemainingMs = MissileCruiserConfig.weapon.aimDurationMs;
        this.burstRemainingMs = 0;
        this.salvoRemainingMs = 0;
    }

    /** Menjalankan siklus Aim/Burst; aim tetap mengikuti pemain. */
    protected updateAttack(delta: number): void
    {
        if (this.isAiming)
        {
            this.updateAim(delta);
            return;
        }

        this.updateBurst(delta);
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
