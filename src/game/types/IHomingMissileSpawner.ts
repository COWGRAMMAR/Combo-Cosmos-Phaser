/**
 * Kontrak spawner misil penjejak (homing).
 * Berbeda dari IEnemyBulletSpawner karena perlu target dan parameter homing.
 */
import type { ITargetPosition } from './ITargetPosition';

export interface IHomingMissileSpawner
{
    spawnMissile(
        x: number,
        y: number,
        velocityX: number,
        velocityY: number,
        target: ITargetPosition,
        steerRadPerSec: number,
        homingMs: number,
        tint?: number
    ): unknown;
}
