import * as Phaser from 'phaser';
import { DepthConfig } from '../../config/DepthConfig';
import { SharpshooterConfig } from '../../config/SharpshooterConfig';
import { Team } from '../../types/Team';
import type { AssetRef } from '../../types/AssetRef';
import type { IEnemyBulletSpawner } from '../../types/IEnemyBulletSpawner';
import type { ITargetPosition } from '../../types/ITargetPosition';
import { Enemy } from './Enemy';
import { EnemyState } from './EnemyState';

/**
 * Musuh Tipe 2 (Sharpshooter) yang diam di satu titik.
 * Arah bidik terus mengikuti player, termasuk saat charge. Setelah jeda
 * persiapan, unit melepas satu voli peluru menyebar berkecepatan tinggi lalu
 * kembali ke fase charge. Selama charge, garis bidik putus-putus ditarik dari
 * muzzle ke player. Belum ada pergerakan anchoring node.
 */
export class Sharpshooter extends Enemy
{
    private readonly bulletSpawner: IEnemyBulletSpawner;
    private readonly target: ITargetPosition;
    private readonly turret: Phaser.GameObjects.Sprite;
    private readonly telegraph: Phaser.GameObjects.Graphics;

    private chargeRemainingMs: number = 0;

    /** Arah terkini ke pemain; rotasi 0 berarti menghadap ke bawah. */
    private aimDirX: number = 0;
    private aimDirY: number = 1;

    /** Menyiapkan sharpshooter dan turret child-nya; aktif dimulai lewat spawn(). */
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
            maxHp: SharpshooterConfig.maxHp,
            moveSpeed: 0,
            bodyRadius: SharpshooterConfig.bodyRadius
        }, SharpshooterConfig.tier);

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

        this.telegraph = scene.add.graphics();
        this.telegraph.setDepth(DepthConfig.enemy + 1);
        this.telegraph.setVisible(false);
    }

    /** Mengaktifkan ulang sharpshooter di posisi config dengan charge dari awal. */
    public spawn(): void
    {
        this.chargeRemainingMs = SharpshooterConfig.weapon.chargeDurationMs;
        this.aimDirX = 0;
        this.aimDirY = 1;
        this.entityState = EnemyState.Active;

        this.resetForPool(SharpshooterConfig.position.x, SharpshooterConfig.position.y);
        this.syncTurret();
        this.turret.setRotation(0);
        this.clearTelegraph();
        this.turret.setActive(true);
        this.turret.setVisible(true);
    }

    /** Melepas entity dan child turret saat scene dimatikan. */
    public destroy(fromScene?: boolean): void
    {
        this.clearTelegraph();
        this.telegraph.destroy(fromScene);
        this.turret.destroy(fromScene);
        super.destroy(fromScene);
    }

    /** Menonaktifkan badan dan turret tanpa menghancurkannya. */
    public die(): void
    {
        super.die();
        this.turret.setActive(false);
        this.turret.setVisible(false);
        this.clearTelegraph();
    }

    /** Menjalankan Charge/Voli; dipanggil otomatis dari preUpdate(). */
    protected updateEntity(_time: number, delta: number): void
    {
        if (!this.active || this.entityState !== EnemyState.Active)
        {
            return;
        }

        // Bidik terus diperbarui, termasuk saat charge, sampai voli dilepas.
        this.updateAimDirection();
        this.syncTurret();

        const duration = SharpshooterConfig.weapon.chargeDurationMs;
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

    /** Menempatkan turret tepat di tengah badan yang tidak bergerak. */
    private syncTurret(): void
    {
        this.turret.setPosition(this.x, this.y);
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
        const count = weapon.bulletsPerVolley;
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
