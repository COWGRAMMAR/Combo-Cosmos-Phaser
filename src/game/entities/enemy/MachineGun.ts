import * as Phaser from 'phaser';
import { MachineGunConfig } from '../../config/MachineGunConfig';
import { Team } from '../../types/Team';
import type { AssetRef } from '../../types/AssetRef';
import type { IEnemyBulletSpawner } from '../../types/IEnemyBulletSpawner';
import type { ITargetPosition } from '../../types/ITargetPosition';
import { Tier2Enemy } from './Tier2Enemy';
import type { AnchoringNodeManager } from './movement/AnchoringNodeManager';

/**
 * Musuh Tipe 2 (Machine Gun) dengan gerak anchoring.
 * Badan lingkaran memakai sprite ini; turret kotak menjadi child yang
 * mengikuti posisi badan dan berputar mengarah ke pemain.
 * Serangan bergiliran: sesi Aim (mengunci arah) lalu Burst (spread).
 */
export class MachineGun extends Tier2Enemy
{
    private readonly bulletSpawner: IEnemyBulletSpawner;

    private isAiming: boolean = true;
    private aimRemainingMs: number = 0;
    private burstRemainingMs: number = 0;
    private fireRemainingMs: number = 0;

    /** Menyiapkan machine gun dan turret child-nya; aktif dimulai lewat spawn(). */
    constructor(
        scene: Phaser.Scene,
        x: number,
        y: number,
        bodyAsset: AssetRef,
        turretAsset: AssetRef,
        bulletSpawner: IEnemyBulletSpawner,
        target: ITargetPosition,
        nodeManager: AnchoringNodeManager
    )
    {
        super(scene, x, y, bodyAsset, turretAsset, {
            team: Team.Enemy,
            maxHp: MachineGunConfig.maxHp,
            moveSpeed: 0,
            bodyRadius: MachineGunConfig.bodyRadius
        }, MachineGunConfig.tier, target, nodeManager, 'machineGun');

        this.bulletSpawner = bulletSpawner;
    }

    /** Memulai ulang siklus Aim dari awal. */
    protected resetAttackState(): void
    {
        this.isAiming = true;
        this.aimRemainingMs = MachineGunConfig.weapon.aimDurationMs;
        this.burstRemainingMs = 0;
        this.fireRemainingMs = 0;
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
        this.burstRemainingMs = MachineGunConfig.weapon.burstDurationMs;
        this.fireRemainingMs = 0;
    }

    /** Melepaskan gelombang peluru tiap interval selama sesi Burst. */
    private updateBurst(delta: number): void
    {
        this.burstRemainingMs -= delta;

        if (this.burstRemainingMs <= 0)
        {
            this.isAiming = true;
            this.aimRemainingMs = MachineGunConfig.weapon.aimDurationMs;
            return;
        }

        this.fireRemainingMs -= delta;

        if (this.fireRemainingMs > 0)
        {
            return;
        }

        this.fireRemainingMs = MachineGunConfig.weapon.fireIntervalMs;
        this.fireWave();
    }

    /** Menembakkan satu barisan peluru menyebar mengikuti arah pemain terkini. */
    private fireWave(): void
    {
        if (!this.target.active)
        {
            return;
        }

        const weapon = MachineGunConfig.weapon;
        const count = weapon.bulletsPerWave;
        const baseAngle = Math.atan2(this.aimDirX, this.aimDirY);
        const stepRad = count > 1
            ? (weapon.spreadAngleDeg * Math.PI / 180) / (count - 1)
            : 0;

        for (let i = 0; i < count; i++)
        {
            const angle = baseAngle + (i - (count - 1) / 2) * stepRad;
            const directionX = Math.sin(angle);
            const directionY = Math.cos(angle);

            this.bulletSpawner.spawn(
                this.x + directionX * weapon.muzzleOffset,
                this.y + directionY * weapon.muzzleOffset,
                directionX * weapon.bulletSpeed,
                directionY * weapon.bulletSpeed
            );
        }
    }
}
