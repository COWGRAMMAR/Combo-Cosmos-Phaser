import * as Phaser from 'phaser';
import { DepthConfig } from '../../config/DepthConfig';
import { MachineGunConfig } from '../../config/MachineGunConfig';
import { Team } from '../../types/Team';
import type { AssetRef } from '../../types/AssetRef';
import type { IEnemyBulletSpawner } from '../../types/IEnemyBulletSpawner';
import type { ITargetPosition } from '../../types/ITargetPosition';
import { Enemy } from './Enemy';
import { EnemyState } from './EnemyState';

/**
 * Musuh Tipe 2 (Machine Gun) yang diam di satu titik.
 * Badan lingkaran memakai sprite ini; turret kotak menjadi child yang
 * mengikuti posisi badan dan berputar mengarah ke pemain.
 * Serangan bergiliran: sesi Aim (mengunci arah) lalu Burst (spread).
 */
export class MachineGun extends Enemy
{
    private readonly bulletSpawner: IEnemyBulletSpawner;
    private readonly target: ITargetPosition;
    private readonly turret: Phaser.GameObjects.Sprite;

    private isAiming: boolean = true;
    private aimRemainingMs: number = 0;
    private burstRemainingMs: number = 0;
    private fireRemainingMs: number = 0;

    /** Arah terkini ke pemain; rotasi 0 berarti menghadap ke bawah. Dipakai Aim maupun Burst. */
    private aimDirX: number = 0;
    private aimDirY: number = 1;

    /** Menyiapkan machine gun dan turret child-nya; aktif dimulai lewat spawn(). */
    constructor(
        scene: Phaser.Scene,
        x: number,
        y: number,
        bodyAsset: AssetRef,
        turretAsset: AssetRef,
        bulletSpawner: IEnemyBulletSpawner,
        target: ITargetPosition
    )
    {
        super(scene, x, y, bodyAsset, {
            team: Team.Enemy,
            maxHp: MachineGunConfig.maxHp,
            moveSpeed: 0,
            bodyRadius: MachineGunConfig.bodyRadius
        }, MachineGunConfig.tier);

        this.bulletSpawner = bulletSpawner;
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

    /** Mengaktifkan ulang machine gun di posisi config dengan siklus Aim dari awal. */
    public spawn(): void
    {
        this.isAiming = true;
        this.aimRemainingMs = MachineGunConfig.weapon.aimDurationMs;
        this.burstRemainingMs = 0;
        this.fireRemainingMs = 0;
        this.aimDirX = 0;
        this.aimDirY = 1;
        this.entityState = EnemyState.Active;

        this.resetForPool(MachineGunConfig.position.x, MachineGunConfig.position.y);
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
        this.burstRemainingMs = MachineGunConfig.weapon.burstDurationMs;
        this.fireRemainingMs = 0;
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
