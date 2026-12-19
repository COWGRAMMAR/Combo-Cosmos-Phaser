import * as Phaser from 'phaser';
import { GameEvents } from '../../config/GameEvents';
import { MissileCruiserConfig } from '../../config/MissileCruiserConfig';
import { Team } from '../../types/Team';
import type { AssetRef } from '../../types/AssetRef';
import type { IHomingMissileSpawner } from '../../types/IHomingMissileSpawner';
import type { ITargetPosition } from '../../types/ITargetPosition';
import type { AnchoringMovementRuntimeSettings } from './movement/AnchoringMovement';
import { Tier2Enemy } from './Tier2Enemy';
import type { AnchoringNodeManager } from './movement/AnchoringNodeManager';

/** Override opsional saat spawn MissileCruiser; field kosong memakai default config. */
export interface MissileCruiserSpawnParams
{
    maxHP?: number;
    aimDurationMs?: number;
    burstDurationMs?: number;
    salvoIntervalMs?: number;
    missilesPerSalvo?: number;
    spreadAngleDeg?: number;
    missileSpeed?: number;
    muzzleOffset?: number;
    homingDurationMs?: number;
    steerRadPerSec?: number;
}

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

    private activeAimDurationMs: number = MissileCruiserConfig.weapon.aimDurationMs;
    private activeBurstDurationMs: number = MissileCruiserConfig.weapon.burstDurationMs;
    private activeSalvoIntervalMs: number = MissileCruiserConfig.weapon.salvoIntervalMs;
    private activeMissilesPerSalvo: number = MissileCruiserConfig.weapon.missilesPerSalvo;
    private activeSpreadAngleDeg: number = MissileCruiserConfig.weapon.spreadAngleDeg;
    private activeMissileSpeed: number = MissileCruiserConfig.weapon.missileSpeed;
    private activeMuzzleOffset: number = MissileCruiserConfig.weapon.muzzleOffset;
    private activeHomingDurationMs: number = MissileCruiserConfig.homing.homingDurationMs;
    private activeSteerRadPerSec: number = MissileCruiserConfig.homing.steerRadPerSec;

    /** Menyiapkan missile cruiser dan turret child-nya; aktif dimulai lewat spawn(). */
    constructor(
        scene: Phaser.Scene,
        x: number,
        y: number,
        bodyAsset: AssetRef,
        turretAsset: AssetRef,
        missileSpawner: IHomingMissileSpawner,
        target: ITargetPosition,
        nodeManager: AnchoringNodeManager,
        movementSettings?: AnchoringMovementRuntimeSettings
    )
    {
        super(scene, x, y, bodyAsset, turretAsset, {
            team: Team.Enemy,
            maxHp: MissileCruiserConfig.maxHp,
            moveSpeed: 0,
            bodyRadius: MissileCruiserConfig.bodyRadius
        }, MissileCruiserConfig.tier, target, nodeManager, 'missileCruiser', movementSettings);

        this.missileSpawner = missileSpawner;
    }

    /** Memunculkan unit dengan override opsional. */
    public spawnUnit(params?: MissileCruiserSpawnParams): void
    {
        const weapon = MissileCruiserConfig.weapon;
        const homing = MissileCruiserConfig.homing;
        this.activeAimDurationMs = params?.aimDurationMs ?? weapon.aimDurationMs;
        this.activeBurstDurationMs = params?.burstDurationMs ?? weapon.burstDurationMs;
        this.activeSalvoIntervalMs = params?.salvoIntervalMs ?? weapon.salvoIntervalMs;
        this.activeMissilesPerSalvo = params?.missilesPerSalvo ?? weapon.missilesPerSalvo;
        this.activeSpreadAngleDeg = params?.spreadAngleDeg ?? weapon.spreadAngleDeg;
        this.activeMissileSpeed = params?.missileSpeed ?? weapon.missileSpeed;
        this.activeMuzzleOffset = params?.muzzleOffset ?? weapon.muzzleOffset;
        this.activeHomingDurationMs = params?.homingDurationMs ?? homing.homingDurationMs;
        this.activeSteerRadPerSec = params?.steerRadPerSec ?? homing.steerRadPerSec;
        this.setTurretFrame(this.activeMissilesPerSalvo >= 5 ? 2 : this.activeMissilesPerSalvo >= 3 ? 1 : 0);
        this.spawn(params?.maxHP ?? MissileCruiserConfig.maxHp);
    }

    /** Memulai ulang siklus Aim dari awal. */
    protected resetAttackState(): void
    {
        this.isAiming = true;
        this.aimRemainingMs = this.activeAimDurationMs;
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
        this.burstRemainingMs = this.activeBurstDurationMs;
        this.salvoRemainingMs = 0;
    }

    /** Melepaskan salvo misil tiap interval selama sesi Burst. */
    private updateBurst(delta: number): void
    {
        this.burstRemainingMs -= delta;

        if (this.burstRemainingMs <= 0)
        {
            this.isAiming = true;
            this.aimRemainingMs = this.activeAimDurationMs;
            return;
        }

        this.salvoRemainingMs -= delta;

        if (this.salvoRemainingMs > 0)
        {
            return;
        }

        this.salvoRemainingMs = this.activeSalvoIntervalMs;
        this.fireSalvo();
    }

    /** Melepaskan salvo misil penjejak yang menyebar mengikuti arah player. */
    private fireSalvo(): void
    {
        if (!this.target.active)
        {
            return;
        }

        const count = this.activeMissilesPerSalvo;
        const baseAngle = Math.atan2(this.aimDirX, this.aimDirY);
        const stepRad = count > 1
            ? (this.activeSpreadAngleDeg * Math.PI / 180) / (count - 1)
            : 0;

        for (let i = 0; i < count; i++)
        {
            const angle = baseAngle + (i - (count - 1) / 2) * stepRad;
            const startX = this.x + Math.sin(angle) * this.activeMuzzleOffset;
            const startY = this.y + Math.cos(angle) * this.activeMuzzleOffset;

            this.missileSpawner.spawnMissile(
                startX,
                startY,
                Math.sin(angle) * this.activeMissileSpeed,
                Math.cos(angle) * this.activeMissileSpeed,
                this.target,
                this.activeSteerRadPerSec,
                this.activeHomingDurationMs,
                MissileCruiserConfig.weapon.missileTint
            );
        }

        if (count > 0)
        {
            this.scene.events.emit(GameEvents.ENEMY_FIRED, 'missileCruiser');
        }
    }
}
