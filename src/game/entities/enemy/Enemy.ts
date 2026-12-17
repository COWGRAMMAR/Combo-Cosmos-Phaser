import * as Phaser from 'phaser';
import { DepthConfig } from '../../config/DepthConfig';
import { EnemyConfig } from '../../config/EnemyConfig';
import { GameEvents } from '../../config/GameEvents';
import type { AssetRef } from '../../types/AssetRef';
import type { DamageSource, EnemyKilledPayload, EnemyTier } from '../../types/Combat';
import type { EntityConfig } from '../../types/EntityConfig';
import { BaseEntity } from '../BaseEntity';
import { EnemyState } from './EnemyState';

/**
 * Kelas dasar musuh.
 * Perilaku diam/tidak terdorong sengaja tidak dipasang di sini supaya
 * subclass seperti Grunt bisa bergerak dengan velocity.
 */
export class Enemy extends BaseEntity
{
    public entityState: EnemyState = EnemyState.Active;

    /** Tier musuh yang dipakai skor, nuke, dan aturan ram. */
    public readonly tier: EnemyTier;

    /** Sisa waktu siluet merah setelah terkena damage, dalam milidetik. */
    private hitFlashRemainingMs: number = 0;

    /**
     * Menyiapkan sprite musuh pada layer render musuh.
     * Tier opsional demi kompatibilitas subclass lama; semua musuh baru
     * sebaiknya meneruskan tier dari config masing-masing.
     */
    constructor(
        scene: Phaser.Scene,
        x: number,
        y: number,
        asset: AssetRef,
        config: EntityConfig,
        tier: EnemyTier = 'common'
    )
    {
        super(scene, x, y, asset, config);

        this.tier = tier;
        this.setDepth(DepthConfig.enemy);
    }

    /** True bila musuh sudah mati atau sudah despawn dan tidak bisa dilukai lagi. */
    public get isDead(): boolean
    {
        return !this.isAlive || this.entityState === EnemyState.Dying;
    }

    /**
     * Damage hanya diterima oleh musuh yang benar-benar aktif di lapangan.
     * Menutup celah laser/nuke yang masih menyimpan referensi pooled Grunt.
     */
    public takeDamage(amount: number, source: DamageSource): void
    {
        if (!this.active || this.entityState !== EnemyState.Active)
        {
            return;
        }

        super.takeDamage(amount, source);
    }

    /** Belum ada perilaku per-frame untuk musuh. */
    protected updateEntity(_time: number, _delta: number): void {}

    /** Menyalakan siluet merah sesaat tanpa tekstur tambahan; bentuk mengikuti aslinya. */
    protected onDamaged(): void
    {
        // Phaser 4 memisahkan warna dan mode tint; FILL membuat siluet penuh
        // berwarna merah, bukan hasil perkalian dengan warna tekstur asli.
        this.setTintMode(Phaser.TintModes.FILL);
        this.setTint(EnemyConfig.hitFlash.color);
        this.hitFlashRemainingMs = EnemyConfig.hitFlash.durationMs;
        this.scene.events.emit(GameEvents.ENEMY_DAMAGED);
    }

    /** Mematikan siluet merah saat durasinya habis. */
    public preUpdate(time: number, delta: number): void
    {
        super.preUpdate(time, delta);

        if (this.hitFlashRemainingMs <= 0)
        {
            return;
        }

        this.hitFlashRemainingMs -= delta;

        if (this.hitFlashRemainingMs > 0)
        {
            return;
        }

        this.clearHitFlash();
    }

    /** Mengaktifkan ulang musuh dari pool dengan warna dan timer yang bersih. */
    public resetForPool(x: number, y: number, maxHp?: number): void
    {
        super.resetForPool(x, y, maxHp);

        this.clearHitFlash();
    }

    /** Mematikan siluet merah dan mengembalikan mode tint normal. */
    private clearHitFlash(): void
    {
        this.hitFlashRemainingMs = 0;
        this.clearTint();
        this.setTintMode(Phaser.TintModes.MULTIPLY);
    }

    /**
     * Memancarkan event kill berpayload saat HP habis karena damage.
     * Posisi dibaca sebelum die() supaya koordinat masih valid bagi ledakan.
     */
    protected onDeath(source: DamageSource): void
    {
        const payload: EnemyKilledPayload = {
            x: this.x,
            y: this.y,
            tier: this.tier,
            source
        };

        this.scene.events.emit(GameEvents.ENEMY_KILLED, payload);
        this.die();
    }

    /**
     * Menghilangkan musuh tanpa kematian karena damage.
     * `contact` = ditabrak pemain, `exited` = keluar canvas; keduanya tidak diskor.
     */
    public despawn(reason: 'contact' | 'exited'): void
    {
        if (this.isDead || !this.active)
        {
            return;
        }

        const event = reason === 'contact'
            ? GameEvents.ENEMY_DESTROYED
            : GameEvents.ENEMY_EXITED;

        this.scene.events.emit(event, this.x, this.y);
        this.die();
    }

    /** Menonaktifkan musuh saat HP habis atau keluar layar; tidak memunculkan efek. */
    public die(): void
    {
        this.entityState = EnemyState.Dying;
        this.setActive(false);
        this.setVisible(false);

        const body = this.body as Phaser.Physics.Arcade.Body;
        body.enable = false;
    }
}
