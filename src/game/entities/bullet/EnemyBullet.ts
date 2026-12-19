import * as Phaser from 'phaser';
import { DepthConfig } from '../../config/DepthConfig';
import { EnemyConfig } from '../../config/EnemyConfig';
import type { ITargetPosition } from '../../types/ITargetPosition';
import { Bullet } from './Bullet';

/**
 * Hook perilaku gerak peluru musuh.
 * Manager memanggilnya sekali per frame, jadi teman bisa menambah tipe peluru
 * baru (homing, melengkung, dll) tanpa mengubah manager.
 */
export type EnemyBulletMoveStep = (bullet: EnemyBullet, delta: number) => void;

/** Opsi tambahan saat memunculkan peluru musuh. */
export interface EnemyBulletSpawnOptions
{
    /** Ganti perilaku gerak untuk peluru ini saja. */
    moveStep?: EnemyBulletMoveStep;
    /** Override radius tabrakan. */
    radius?: number;
    /** Batas umur sebagai pengaman, dalam milidetik. */
    maxLifetimeMs?: number;
    /** Target homing jika peluru ini tipe homing. */
    homingTarget?: ITargetPosition;
    /** Sisa durasi homing dalam milidetik. */
    homingRemainingMs?: number;
    /** Kecepatan sudut belok homing dalam radian/detik. */
    steerRadPerSec?: number;
    /** Tint warna peluru (opsional). */
    tint?: number;
    /** Tekstur opsional (mis. misil cruiser). */
    texture?: string;
    /** Frame opsional untuk tekstur. */
    frame?: string | number;
}

/** Gerak lurus default: posisi ditambah kecepatan dikali delta. */
const defaultMoveStep: EnemyBulletMoveStep = (bullet, delta) =>
{
    const step = delta / 1000;

    bullet.x += bullet.velocityX * step;
    bullet.y += bullet.velocityY * step;
};

/** Fungsi homing: membelokkan peluru ke arah target selama durasi tertentu. */
export const homingMoveStep: EnemyBulletMoveStep = (bullet, delta) =>
{
    if (bullet.homingTarget && bullet.homingRemainingMs > 0 && bullet.homingTarget.active)
    {
        const dx = bullet.homingTarget.x - bullet.x;
        const dy = bullet.homingTarget.y - bullet.y;
        const targetAngle = Math.atan2(dy, dx);
        const currentAngle = Math.atan2(bullet.velocityY, bullet.velocityX);

        let angleDiff = targetAngle - currentAngle;
        while (angleDiff > Math.PI) angleDiff -= 2 * Math.PI;
        while (angleDiff < -Math.PI) angleDiff += 2 * Math.PI;

        const steerLimit = bullet.steerRadPerSec * (delta / 1000);
        const steer = Math.max(-steerLimit, Math.min(steerLimit, angleDiff));

        const newAngle = currentAngle + steer;
        const speed = Math.sqrt(bullet.velocityX * bullet.velocityX + bullet.velocityY * bullet.velocityY);

        bullet.velocityX = Math.cos(newAngle) * speed;
        bullet.velocityY = Math.sin(newAngle) * speed;
        // Sprite misil menghadap atas saat rotasi 0.
        bullet.setRotation(Math.atan2(bullet.velocityX, -bullet.velocityY));

        bullet.homingRemainingMs -= delta;
    }

    // Gerak maju setelah diupdate arahnya
    defaultMoveStep(bullet, delta);
};

/**
 * Peluru musuh tanpa body fisika.
 * Posisi dihitung manual oleh manager supaya ribuan peluru tetap ringan.
 */
export class EnemyBullet extends Bullet
{
    public velocityX: number = 0;
    public velocityY: number = 0;

    /**
     * True setelah peluru pernah berada di dalam layar.
     * Mencegah peluru yang sengaja spawn di luar layar langsung dihapus.
     */
    public hasEnteredScreen: boolean = false;

    /** True bila peluru ini sudah pernah memberi graze pada satu kali hidup. */
    public hasGrazed: boolean = false;

    /** Sisa umur peluru dalam milidetik. */
    public remainingLifetimeMs: number = 0;

    /** Perilaku gerak yang bisa diganti per peluru. */
    public moveStep: EnemyBulletMoveStep = defaultMoveStep;

    public homingTarget: ITargetPosition | null = null;
    public homingRemainingMs: number = 0;
    public steerRadPerSec: number = 0;

    /** Signature constructor mengikuti kebutuhan Group.classType. */
    constructor(scene: Phaser.Scene, x: number, y: number, texture: string, frame?: string | number)
    {
        super(scene, x, y, texture, EnemyConfig.bullet.radius, frame);

        this.setDepth(DepthConfig.enemyBullet);
    }

    /** Menyiapkan peluru dari pool dengan kecepatan dan opsi tertentu. */
    public launch(
        x: number,
        y: number,
        velocityX: number,
        velocityY: number,
        options?: EnemyBulletSpawnOptions
    ): void
    {
        this.activate(x, y);

        if (options?.texture)
        {
            this.setTexture(options.texture, options.frame);
        }

        this.velocityX = velocityX;
        this.velocityY = velocityY;
        this.radius = options?.radius ?? EnemyConfig.bullet.radius;
        this.remainingLifetimeMs = options?.maxLifetimeMs ?? EnemyConfig.bullet.maxLifetimeMs;
        this.hasEnteredScreen = false;
        // Reset flag pooled di sini: semua jalur mati (despawn/clearAll/reset) berakhir di launch() berikutnya.
        this.hasGrazed = false;
        this.moveStep = options?.moveStep ?? defaultMoveStep;

        this.homingTarget = options?.homingTarget ?? null;
        this.homingRemainingMs = options?.homingRemainingMs ?? 0;
        this.steerRadPerSec = options?.steerRadPerSec ?? 0;

        if (typeof options?.tint === 'number')
        {
            this.setTint(options.tint);
        }
        else
        {
            this.clearTint();
        }
    }

    /** Mengembalikan perilaku ke default agar tidak terbawa ke spawn berikutnya. */
    public override deactivate(): void
    {
        this.moveStep = defaultMoveStep;
        this.homingTarget = null;
        this.setRotation(0);
        this.clearTint();

        super.deactivate();
    }
}
