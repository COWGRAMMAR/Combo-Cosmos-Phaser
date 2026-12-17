import * as Phaser from 'phaser';
import { GameEvents } from '../../config/GameEvents';
import { MachineGunConfig } from '../../config/MachineGunConfig';
import { Team } from '../../types/Team';
import type { AssetRef } from '../../types/AssetRef';
import type { IEnemyBulletSpawner } from '../../types/IEnemyBulletSpawner';
import type { ITargetPosition } from '../../types/ITargetPosition';
import type { AnchoringMovementRuntimeSettings } from './movement/AnchoringMovement';
import { Tier2Enemy } from './Tier2Enemy';
import type { AnchoringNodeManager } from './movement/AnchoringNodeManager';

/** Override opsional saat spawn MachineGun; field kosong memakai default config. */
export interface MachineGunSpawnParams
{
    maxHP?: number;
    aimDurationMs?: number;
    burstDurationMs?: number;
    fireIntervalMs?: number;
    bulletsPerWave?: number;
    spreadAngleDeg?: number;
    bulletSpeed?: number;
    muzzleOffset?: number;
}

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

    private activeAimDurationMs: number = MachineGunConfig.weapon.aimDurationMs;
    private activeBurstDurationMs: number = MachineGunConfig.weapon.burstDurationMs;
    private activeFireIntervalMs: number = MachineGunConfig.weapon.fireIntervalMs;
    private activeBulletsPerWave: number = MachineGunConfig.weapon.bulletsPerWave;
    private activeSpreadAngleDeg: number = MachineGunConfig.weapon.spreadAngleDeg;
    private activeBulletSpeed: number = MachineGunConfig.weapon.bulletSpeed;
    private activeMuzzleOffset: number = MachineGunConfig.weapon.muzzleOffset;

    /** Menyiapkan machine gun dan turret child-nya; aktif dimulai lewat spawn(). */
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
            maxHp: MachineGunConfig.maxHp,
            moveSpeed: 0,
            bodyRadius: MachineGunConfig.bodyRadius
        }, MachineGunConfig.tier, target, nodeManager, 'machineGun', movementSettings);

        this.bulletSpawner = bulletSpawner;
    }

    /** Memunculkan unit dengan override opsional. */
    public spawnUnit(params?: MachineGunSpawnParams): void
    {
        const weapon = MachineGunConfig.weapon;
        this.activeAimDurationMs = params?.aimDurationMs ?? weapon.aimDurationMs;
        this.activeBurstDurationMs = params?.burstDurationMs ?? weapon.burstDurationMs;
        this.activeFireIntervalMs = params?.fireIntervalMs ?? weapon.fireIntervalMs;
        this.activeBulletsPerWave = params?.bulletsPerWave ?? weapon.bulletsPerWave;
        this.activeSpreadAngleDeg = params?.spreadAngleDeg ?? weapon.spreadAngleDeg;
        this.activeBulletSpeed = params?.bulletSpeed ?? weapon.bulletSpeed;
        this.activeMuzzleOffset = params?.muzzleOffset ?? weapon.muzzleOffset;
        this.setTurretFrame(this.activeBulletsPerWave >= 5 ? 2 : this.activeBulletsPerWave >= 3 ? 1 : 0);
        this.spawn(params?.maxHP ?? MachineGunConfig.maxHp);
    }

    /** Memulai ulang siklus Aim dari awal. */
    protected resetAttackState(): void
    {
        this.isAiming = true;
        this.aimRemainingMs = this.activeAimDurationMs;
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
        this.burstRemainingMs = this.activeBurstDurationMs;
        this.fireRemainingMs = 0;
    }

    /** Melepaskan gelombang peluru tiap interval selama sesi Burst. */
    private updateBurst(delta: number): void
    {
        this.burstRemainingMs -= delta;

        if (this.burstRemainingMs <= 0)
        {
            this.isAiming = true;
            this.aimRemainingMs = this.activeAimDurationMs;
            return;
        }

        this.fireRemainingMs -= delta;

        if (this.fireRemainingMs > 0)
        {
            return;
        }

        this.fireRemainingMs = this.activeFireIntervalMs;
        this.fireWave();
    }

    /** Menembakkan satu barisan peluru menyebar mengikuti arah pemain terkini. */
    private fireWave(): void
    {
        if (!this.target.active)
        {
            return;
        }

        const count = this.activeBulletsPerWave;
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
                this.x + directionX * this.activeMuzzleOffset,
                this.y + directionY * this.activeMuzzleOffset,
                directionX * this.activeBulletSpeed,
                directionY * this.activeBulletSpeed
            );
        }

        if (count > 0)
        {
            this.scene.events.emit(GameEvents.ENEMY_FIRED, 'machineGun');
        }
    }
}
